import assert from "node:assert/strict";
import { test } from "node:test";
import express from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/user.model.js";
import OaPlan from "../models/oaPlan.model.js";
import { createOaPrepRouter } from "../routes/oaPrep.route.js";
import { deadlineInstant, studyDays } from "../services/oa/scheduler.js";
import { replan } from "../services/oa/plan.js";
import { planInput, previewInvite } from "../services/oa/format.js";
import { redactProfile, retrieve } from "../services/oa/retrieval.js";
import { checkBudget, runDemo } from "../scripts/oa-demo.js";

const now = new Date("2027-01-12T03:35:35Z");
const codingPlan = {
  date: "2027-01-12", zone: "Asia/Kolkata", startTime: "09:20", dailyMinutes: 90,
  sections: [{ section: "coding" }], jd: "Backend role with SQL", weakness: "", skills: "",
  requestedMode: "tags", tasks: [],
};
const eligible = { section: "coding", topics: ["arrays"], maxMinutes: 15, difficulties: ["easy"] };

test("same-day remaining time is floored and past deadlines produce no pending tasks", async () => {
  const current = studyDays(codingPlan, now);
  assert.deepEqual(current.days, [{ date: codingPlan.date, minutes: 14 }]);
  const result = await replan(codingPlan, now);
  assert.deepEqual(result.tasks.map(task => [task.kind, task.minutes]), [["review", 14]]);
  checkBudget({ ...codingPlan, ...result }, now);
  const passed = new Date("2027-01-12T03:50:00Z");
  assert.equal(studyDays(codingPlan, passed).passed, true);
  assert.equal((await replan(codingPlan, passed)).tasks.length, 0);
  assert.equal((await replan(codingPlan, new Date("2027-01-13T00:00:00Z"))).tasks.length, 0);
});

test("time zone arithmetic handles DST gaps and repeated local times", () => {
  assert.equal(deadlineInstant("2027-03-14", "02:30", "America/New_York"), null);
  assert.equal(deadlineInstant("2027-11-07", "01:30", "America/New_York"), Date.parse("2027-11-07T05:30Z"));
  const midnightGap = studyDays({
    date: "2018-11-04", startTime: "01:10", zone: "America/Sao_Paulo", dailyMinutes: 90,
  }, new Date("2018-11-03T12:00Z"));
  assert.deepEqual(midnightGap.days.at(-1), { date: "2018-11-04", minutes: 10 });
});

test("a missed session moves the timed retry and preserves completed work", runDemo);

test("vector fallback keeps the tag ranking and eligibility, and successful hybrid uses the same set", async () => {
  const tags = await retrieve({ ...eligible, mode: "tags" });
  const failed = await retrieve({ ...eligible, mode: "hybrid" }, async () => []);
  assert(failed.fallback);
  assert.equal(failed.mode, "tags");
  assert.deepEqual(failed.resources, tags.resources);
  const hybrid = await retrieve({ ...eligible, weakness: "Check arrays test@example.com +91 98765 43210", mode: "hybrid" }, async (query, filter) => {
    assert(!query.includes("example.com") && !query.includes("43210"));
    assert.deepEqual(filter.difficulty, { $in: ["easy"] });
    assert.deepEqual(filter.minutes, { $lte: 15 });
    return [...filter._id.$in].reverse().concat("subarray-sum", "percentage");
  });
  assert.equal(hybrid.mode, "hybrid");
  assert.deepEqual(new Set(hybrid.resources.map(row => row.id)), new Set(tags.resources.map(row => row.id)));
  const redacted = redactProfile("Sam Lee struggles with arrays", { fullname: "Sam Lee" });
  assert.equal(redacted.trim(), "struggles with arrays");
});

test("invite preview rejects invented evidence and a provisional plan requires confirmation", async () => {
  const invite = "Coding: 2 problems in 60 minutes. Aptitude: 15 questions in 25 minutes.";
  const preview = await previewInvite(invite, async () =>
    JSON.stringify([{ section: "fundamentals", evidence: "invented text" }]));
  assert.equal(preview.mode, "local");
  assert.deepEqual(preview.sections.map(({ section, count, minutes }) => [section, count, minutes]),
    [["coding", 2, 60], ["aptitude", 15, 25]]);
  const { tasks, ...input } = codingPlan;
  assert.throws(() => planInput({ ...input, provisional: true, sections: [], confirmed: false }, now), /confirmed/);
  assert.deepEqual(planInput({ ...input, provisional: true, sections: [], confirmed: true }, now).sections,
    [{ section: "coding" }, { section: "aptitude" }]);
});

test("JWT ownership applies to plan listing, reading and attempts, with one saved attempt per task", async t => {
  const owner = new mongoose.Types.ObjectId();
  const other = new mongoose.Types.ObjectId();
  const secret = "synthetic-test-key";
  process.env.ACCESS_TOKEN_SECRET = secret;
  t.mock.method(User, "findById", id => ({ select: async () => ({ _id: id }) }));
  const rows = new Map();
  class Plan extends OaPlan {
    static find({ userId }) {
      return { sort: () => ({ select: () => ({
        lean: async () => [...rows.values()].filter(row => String(row.userId) === userId),
      }) }) };
    }

    static async findOne({ _id, userId }) {
      const row = rows.get(_id);
      return row && String(row.userId) === userId ? Plan.hydrate(row) : null;
    }

    async save() {
      const current = rows.get(String(this._id));
      if (current && current.__v !== this.__v) throw new mongoose.Error.VersionError(this, this.__v, []);
      this.__v = (this.__v ?? -1) + 1;
      rows.set(String(this._id), this.toObject());
      return this;
    }
  }
  const app = express();
  app.use(express.json());
  app.use("/oa", createOaPrepRouter({ Plan, clock: () => now, explain: async () => {} }));
  app.use((error, req, res, next) => res.status(error.statusCode || 500).json({ message: error.message }));
  const server = await new Promise((resolve, reject) => {
    const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
    listener.on("error", reject);
  });
  t.after(() => new Promise(resolve => server.close(resolve)));
  const request = (path, user, method = "GET", body) => fetch(`http://127.0.0.1:${server.address().port}/oa${path}`, {
    method,
    headers: { "Content-Type": "application/json", ...(user && { Authorization: "Bearer " + jwt.sign({ _id: user }, secret) }) },
    body: JSON.stringify(body),
  });

  assert.equal((await request("/plans")).status, 401);
  const { tasks, ...input } = codingPlan;
  const response = await request("/plans", owner, "POST", { ...input, startTime: "", confirmed: true, provisional: false });
  assert.equal(response.status, 201);
  const { plan } = await response.json();
  assert.equal((await (await request("/plans", other)).json()).plans.length, 0);
  const path = `/plans/${plan.id}`;
  assert.equal((await request(path, other)).status, 404);
  const attemptPath = `${path}/tasks/${plan.tasks[0].id}/attempt`;
  assert.equal((await request(attemptPath, other, "PUT", { outcome: "solved" })).status, 404);
  const duplicate = () => request(attemptPath, owner, "PUT", { outcome: "hint", actualMinutes: 12 });
  const replies = await Promise.all([duplicate(), duplicate()]);
  assert.deepEqual(replies.map(reply => reply.status), [200, 200]);
  const refreshed = (await (await request(path, owner)).json()).plan;
  const saved = refreshed.tasks.filter(task => task.attempt);
  assert.equal(saved.length, 1);
  assert.equal(saved[0].attempt.outcome, "hint");
  assert.equal(saved[0].attempt.actualMinutes, 12);
});
