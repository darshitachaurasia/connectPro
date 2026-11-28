import mongoose from "mongoose";
import { openCatalogDatabase } from "./oa-database.js";
import { askAboutPrep } from "../services/oa/assistant.js";
import { resourcesById } from "../services/oa/catalog.js";

const progress = "get_plan_progress";
const search = "search_practice_resources";
const today = "2027-01-12";
const yesterday = "2027-01-11";
const earlier = "2027-01-10";
const now = new Date(today + "T10:00:00Z");
const history = "What did I struggle with last time?";
const todayQuestion = "What should I practise today?";

function task(date, id, outcome) {
  const resource = resourcesById.get(id);
  return {
    date, kind: "practice", section: resource.section, resourceId: id, resourceIds: [id], minutes: resource.minutes,
    ...(outcome && { attempt: { outcome, date, at: new Date(date + "T09:00:00Z") } }),
  };
}
const fixtures = [
  { id: "latest-hint", question: history, tasks: [task(yesterday, "two-sum", "hint")], tools: [progress],
    required: ["Two Sum", yesterday, "Needed a Hint"], forbidden: ["Couldn't Solve", "Skipped"], outcome: true },
  { id: "solved-after-difficulty", question: history,
    tasks: [task(yesterday, "two-sum", "solved"), task(earlier, "two-sum", "unsolved")], tools: [progress],
    required: ["Two Sum", yesterday, "Solved", earlier, "Couldn't Solve"], forbidden: ["Needed a Hint"], outcome: true },
  { id: "skipped-only", question: history, tasks: [task(yesterday, "two-sum", "skipped")], tools: [progress],
    required: ["Two Sum", yesterday, "Skipped", "no evidence of difficulty"], forbidden: ["Needed a Hint", "Couldn't Solve"], outcome: true, missing: true },
  { id: "no-attempts", question: history, tasks: [], tools: [progress],
    required: ["no recorded attempts"], forbidden: ["Two Sum", "Needed a Hint", "Couldn't Solve"], missing: true },
  { id: "use-todays-task", question: todayQuestion, tasks: [task(yesterday, "two-sum", "hint"), task(today, "two-sum")],
    tools: [progress], required: ["Two Sum", "15 min", "today"], forbidden: ["no eligible"], resources: ["two-sum"] },
  { id: "fresh-recommendation", question: todayQuestion, tasks: [task(yesterday, "subarray-sum", "unsolved")],
    dailyMinutes: 15, tools: [progress, search], required: ["15 min", "prefix sums", "available study time"],
    forbidden: ["30 min", "already scheduled"], resources: ["pivot"] },
  { id: "direct-sql-joins", question: "Find me a SQL joins problem I can do in 20 minutes.", tasks: [], tools: [search],
    required: ["SQL JOINs", "20 min"], forbidden: ["no recorded attempts"], resources: ["sql-joins"] },
  { id: "no-eligible-sql-joins", question: "Find me a 15-minute SQL joins problem.", tasks: [], tools: [search],
    required: ["no eligible", "joins", "15 minutes"], forbidden: ["Try SQL SELECT", "Try SQL JOINs"], missing: true },
];

const tagsOnly = process.argv.includes("--tags");
const demo = process.argv.includes("--demo");
const rows = [];
try {
  if (!tagsOnly) {
    try {
      await openCatalogDatabase();
    } catch (error) {
      console.error(`Cannot connect to Atlas for hybrid evaluation (${error.code || error.name}). Rerun with --tags for a live model and tag retrieval.`);
      process.exitCode = 1;
    }
  }
  if (!process.exitCode) {
    for (const fixture of fixtures) {
      if (demo && !["latest-hint", "fresh-recommendation"].includes(fixture.id)) continue;
      const calls = [];
      const plan = {
        date: "2027-01-17", zone: "UTC", dailyMinutes: fixture.dailyMinutes ?? 45,
        sections: [{ section: "coding" }], requestedMode: tagsOnly ? "tags" : "hybrid",
        tasks: fixture.tasks,
      };
      let result;
      try {
        result = await askAboutPrep({ plan, question: fixture.question, now }, {
          onTool: call => calls.push(call),
        });
      } catch (error) {
        result = { error: error.message };
      }
      const answer = (result.answer || "").toLowerCase();
      let cursor = 0;
      const facts = fixture.required.every(fact => {
        const index = answer.indexOf(fact.toLowerCase(), cursor);
        cursor = index + fact.length;
        return index >= 0;
      }) &&
        fixture.forbidden.every(claim => !answer.includes(claim.toLowerCase()));
      const resource = result.resource;
      const canonical = resource && resourcesById.get(resource.id);
      const linked = Boolean(canonical && calls.some(call => call.resourceIds.includes(resource.id)) &&
        canonical.url === resource.url && canonical.title === resource.title);
      const scores = {
        toolSelection: calls.length === fixture.tools.length &&
          calls.every((call, i) => call.valid && call.name === fixture.tools[i]),
        savedOutcomes: fixture.outcome ? facts && !resource : null,
        resourceGrounding: fixture.resources || resource ? linked : null,
        missingEvidence: fixture.missing ? facts && !resource : null,
        answerFacts: facts && (fixture.resources ? linked && fixture.resources.includes(resource.id) : !resource),
      };
      rows.push({ id: fixture.id, expected: { tools: fixture.tools, required: fixture.required, forbidden: fixture.forbidden,
        resourceIds: fixture.resources || [] }, calls, ...result, scores });
    }
    const metrics = Object.fromEntries(Object.keys(rows[0].scores).map(metric => {
      const applicable = rows.filter(row => row.scores[metric] !== null);
      return [metric, { passed: applicable.filter(row => row.scores[metric]).length, total: applicable.length }];
    }));
    const failedExamples = rows.filter(row => Object.values(row.scores).includes(false)).map(row => row.id);
    console.log(JSON.stringify({
      run: "live NVIDIA tool calling",
      suite: demo ? "interview demo" : "eight-case evaluation",
      retrieval: tagsOnly ? "tags" : "Atlas hybrid with tag fallback",
      fallbackCalls: rows.flatMap(row => row.calls).filter(call => call.fallback).length,
      metrics, failedExamples, cases: rows,
    }, null, 2));
    if (failedExamples.length) process.exitCode = 1;
  }
} finally {
  await mongoose.disconnect();
}
