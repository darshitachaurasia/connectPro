import { Router } from "express";
import mongoose from "mongoose";
import OaPlan from "../models/oaPlan.model.js";
import verifyJWT from "../middlewares/auth.js";
import asyncHandler from "../utils/http/asyncHandler.js";
import ApiError from "../utils/http/ApiError.js";
import Joi from "joi";
import { appendAttempt, publicPlan, replan } from "../services/oa/plan.js";
import { redactProfile } from "../services/oa/retrieval.js";
import { studyDays } from "../services/oa/scheduler.js";
import { askAboutPrep, assistantTimeoutMs } from "../services/oa/assistant.js";
import { attemptSchema, explainToday, inviteSchema, planInput, previewInvite, validated } from "../services/oa/format.js";

const askSchema = Joi.object({ question: Joi.string().trim().min(1).max(350).required() }).required();

export function createOaPrepRouter({
  Plan = OaPlan, auth = verifyJWT, clock = () => new Date(), explain = explainToday, preview = previewInvite,
  ask = askAboutPrep,
} = {}) {
  const router = Router();
  router.use(auth);

  router.get("/plans", asyncHandler(async (req, res) => {
    const plans = await Plan.find({ userId: req.user._id }).sort({ createdAt: -1 })
      .select("date startTime zone provisional").lean();
    res.json({ plans });
  }));

  router.post("/preview", asyncHandler(async (req, res) => {
    const { invite } = validated(inviteSchema, req.body);
    res.json(await preview(invite));
  }));

  async function updateSchedule(plan, now) {
    plan.set(await replan(plan, now));
    await explain(plan, publicPlan(plan, now));
  }

  router.post("/plans", asyncHandler(async (req, res) => {
    const now = clock();
    const input = planInput(req.body, now);
    input.weakness = redactProfile(input.weakness, req.user);
    const plan = new Plan({ ...input, userId: req.user._id });
    await updateSchedule(plan, now);
    await plan.save();
    res.status(201).json({ plan: publicPlan(plan, now) });
  }));

  function ownershipFilter(req) {
    if (!mongoose.isObjectIdOrHexString(req.params.planId)) throw new ApiError(404, "Prep plan not found.");
    return { _id: req.params.planId, userId: req.user._id };
  }

  router.post("/plans/:planId/ask", asyncHandler(async (req, res) => {
    const { question } = validated(askSchema, req.body);
    const signal = AbortSignal.timeout(assistantTimeoutMs);
    const plan = await Plan.findOne(ownershipFilter(req))
      .select("date startTime zone dailyMinutes sections.section requestedMode tasks.id tasks.date tasks.kind tasks.section tasks.minutes tasks.resourceId tasks.resourceIds tasks.attempt")
      .setOptions({ maxTimeMS: 4000, signal }).lean();
    if (!plan) throw new ApiError(404, "Prep plan not found.");
    const cleaned = redactProfile(question, req.user).trim();
    if (!cleaned) throw new ApiError(400, "Enter a question about your OA prep.");
    res.json(await ask({ plan, question: cleaned, now: clock(), signal }));
  }));

  async function ownedPlan(req, mutate) {
    const filter = ownershipFilter(req);
    for (let retry = 0; retry < 4; retry++) {
      const plan = await Plan.findOne(filter);
      if (!plan) throw new ApiError(404, "Prep plan not found.");
      const now = clock();
      const changed = await mutate(plan, now);
      if (!changed) return publicPlan(plan, now);
      try {
        await plan.save();
        return publicPlan(plan, now);
      } catch (error) {
        if (!(error instanceof mongoose.Error.VersionError)) throw error;
      }
    }
    throw new ApiError(409, "The plan changed while saving. Please try again.");
  }

  function needsRefresh(plan, now) {
    const { today, days } = studyDays(plan, now);
    return plan.scheduledFor !== today || plan.scheduledBudget !== (days[0]?.minutes ?? 0);
  }

  router.get("/plans/:planId", asyncHandler(async (req, res) => {
    const plan = await ownedPlan(req, async (current, now) => {
      if (!needsRefresh(current, now)) return false;
      await updateSchedule(current, now);
      return true;
    });
    res.json({ plan });
  }));

  router.put("/plans/:planId/tasks/:taskId/attempt", asyncHandler(async (req, res) => {
    const values = validated(attemptSchema, req.body);
    const plan = await ownedPlan(req, async (current, now) => {
      const status = appendAttempt(current, req.params.taskId, values, now);
      if (status === "missing") throw new ApiError(404, "Prep task not found.");
      if (status === "closed") throw new ApiError(409, "This task is outside the current practice window.");
      if (status === "existing" && !needsRefresh(current, now)) return false;
      await updateSchedule(current, now);
      return true;
    });
    res.json({ plan });
  }));

  return router;
}

export default createOaPrepRouter();
