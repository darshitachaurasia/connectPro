import assert from "node:assert/strict";
import { appendAttempt, replan } from "../services/oa/plan.js";
import { addDays, studyDays } from "../services/oa/scheduler.js";

export function checkBudget(plan, now) {
  const { today, days } = studyDays(plan, now);
  for (const task of plan.tasks.filter(task => !task.attempt)) {
    assert(task.date >= today && task.date <= plan.date);
  }
  for (const day of days) {
    const tasks = plan.tasks.filter(task => task.date === day.date);
    const pending = tasks.filter(task => !task.attempt).reduce((sum, task) => sum + task.minutes, 0);
    const logged = plan.tasks.filter(task => task.attempt && (task.attempt.date || task.date) === day.date)
      .reduce((sum, task) => sum + (task.attempt.actualMinutes ?? (task.attempt.outcome === "skipped" ? 0 : task.minutes)), 0);
    assert(pending <= day.minutes);
    assert(pending <= Math.max(0, plan.dailyMinutes - logged));
  }
}

export async function runDemo() {
  const start = new Date("2027-01-10T03:30:00Z");
  const plan = {
    date: addDays("2027-01-10", 7), startTime: "10:00", zone: "Asia/Kolkata", dailyMinutes: 90,
    jd: "Backend intern. Build REST APIs in C++. SQL and Git preferred.",
    skills: "C++", weakness: "I can write prefix sums, but don't know when to use a hash map.",
    sections: [{ section: "coding", count: 2, minutes: 60 }, { section: "aptitude", count: 15, minutes: 25 }],
    provisional: false, requestedMode: "tags", tasks: [],
  };
  Object.assign(plan, await replan(plan, start));
  checkBudget(plan, start);
  assert(plan.tasks.every(task => task.section !== "fundamentals"));
  assert(plan.tasks.some(task => task.kind === "mock"), "A timed mock should fit in the example plan");
  const task = plan.tasks.find(task => task.section === "coding" && task.date === "2027-01-10");
  assert(task, "First session needs a coding problem");
  assert.equal(appendAttempt(plan, task.id, { outcome: "hint", actualMinutes: 30 }, start), "saved");
  Object.assign(plan, await replan(plan, start));
  checkBudget(plan, start);
  const retry = plan.tasks.find(row => row.retryOf === task.id);
  assert.equal(retry.date, "2027-01-11");
  const resumed = new Date("2027-01-12T03:30:00Z");
  Object.assign(plan, await replan(plan, resumed));
  checkBudget(plan, resumed);
  const moved = plan.tasks.find(row => row.id === retry.id);
  assert.equal(moved.date, "2027-01-12");
  assert.equal(plan.tasks.find(row => row.id === task.id).attempt.outcome, "hint");
  return { assessment: plan.date, dailyMinutes: plan.dailyMinutes, originalProblem: task.resourceId,
    outcome: task.attempt.outcome, missedSession: retry.date, retryMovedTo: moved.date,
    sameRetryId: moved.id === retry.id, changes: plan.changes, budgetVerified: true };
}

if (process.argv[1]?.endsWith("oa-demo.js")) console.log(JSON.stringify(await runDemo(), null, 2));
