import assert from "node:assert/strict";
import { test } from "node:test";
import express from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/user.model.js";
import { createOaPrepRouter } from "../routes/oaPrep.route.js";
import { askAboutPrep, planProgress } from "../services/oa/assistant.js";
import { resourcesById } from "../services/oa/catalog.js";
import { retrieve } from "../services/oa/retrieval.js";

const progress = "get_plan_progress";
const search = "search_practice_resources";
const now = new Date("2027-01-12T09:00:00Z");
const plan = {
  zone: "UTC", date: "2027-01-20", dailyMinutes: 15, requestedMode: "tags", sections: [{ section: "coding" }],
  jd: "private job description", weakness: "private note",
  tasks: [{
    date: "2027-01-11", section: "coding", kind: "practice", minutes: 30, resourceId: "subarray-sum",
    attempt: { date: "2027-01-11", at: new Date("2027-01-11T10:00Z"), outcome: "hint" },
    reason: "private reason",
  }],
};
const call = (name, args, id = name) => ({ tool_calls: [{ name, args, id, type: "tool_call" }] });
const final = (status, resourceId) => ({ content: JSON.stringify({ status, resourceId }) });
const toolResult = messages => JSON.parse(messages.at(-1).content);

function simulate(...steps) {
  return schemas => {
    assert.deepEqual(schemas.map(schema => schema.function.name), [progress, search]);
    assert(schemas.every(schema => schema.function.parameters.additionalProperties === false));
    let turn = 0;
    return async messages => {
      const step = steps[turn++];
      assert(step, "unexpected model invocation");
      return typeof step === "function" ? step(messages) : step;
    };
  };
}

test("simulated model calls progress, reads the result, then chooses a search using weak topics and time", async () => {
  const before = structuredClone(plan);
  const trace = [];
  const result = await askAboutPrep({ plan, now, question: "What should I practise today?" }, {
    createInvoker: simulate(call(progress, {}), messages => {
      const observed = toolResult(messages);
      assert.equal(messages.at(-1).tool_call_id, progress);
      assert.equal(observed.attempts[0].outcome, "hint");
      assert(!JSON.stringify(observed).includes("private"));
      return call(search, { query: observed.weakTopics[0], topic: "prefix sums", maxMinutes: observed.availableMinutes });
    }, messages => {
      const observed = toolResult(messages);
      assert.deepEqual(observed.resources.map(resource => resource.id), ["pivot"]);
      return final("recommend", "pivot");
    }),
    onTool: row => trace.push(row.name),
  });
  assert.deepEqual(trace, [progress, search]);
  assert.equal(result.resource.url, resourcesById.get("pivot").url);
  assert.match(result.answer, /prefix sums within your available study time/);
  assert.deepEqual(plan, before);
});

test("progress uses the logged date, orders outcomes and never treats skipped-only as difficulty", async () => {
  const skipped = { ...plan.tasks[0], attempt: { outcome: "skipped", actualMinutes: 3, at: now, date: "2027-01-12" } };
  const snapshot = { ...plan, tasks: [skipped, plan.tasks[0]] };
  const data = planProgress(snapshot, now);
  assert.deepEqual(data.attempts.map(row => row.outcome), ["hint", "skipped"]);
  assert.equal(data.availableMinutes, 12);
  assert.deepEqual(data.weakTopics, []);
  const result = await askAboutPrep({ plan: { ...plan, tasks: [skipped] }, now, question: "What did I struggle with last time?" },
    { createInvoker: simulate(call(progress, {}), final("history")) });
  assert.match(result.answer, /Skipped.*no evidence of difficulty/);
});

test("strict tool arguments reject identity, extra keys and wrong types without accessing a tool", async () => {
  const calls = [];
  await askAboutPrep({ plan, now, question: "Find practice" }, {
    search: () => assert.fail("invalid call executed"),
    onTool: item => calls.push(item),
    createInvoker: simulate(call(progress, { userId: "other" }), messages => {
      assert.match(toolResult(messages).error, /Invalid/);
      return call(search, { query: "SQL", maxMinutes: "15", userId: "other" });
    }, messages => {
      assert.match(toolResult(messages).error, /Invalid/);
      return final("unsupported");
    }),
  });
  assert.deepEqual(calls.map(item => item.valid), [false, false]);
});

test("direct catalog search needs no history and keeps its filters during vector fallback", async () => {
  const snapshot = { ...plan, tasks: [], requestedMode: "hybrid" };
  const args = { query: "SQL joins", topic: "joins" };
  const trace = [];
  const options = {
    search: input => retrieve(input, async () => { throw new Error("Atlas unavailable"); }),
    onTool: entry => trace.push(entry),
  };
  const result = await askAboutPrep({ plan: snapshot, now, question: "Find a SQL joins exercise" }, {
    ...options, createInvoker: simulate(call(search, { ...args, maxMinutes: 20 }), final("recommend", "sql-joins")),
  });
  assert.equal(result.resource.url, resourcesById.get("sql-joins").url);
  assert.equal(trace[0].fallback, true);
  assert.deepEqual(trace[0].modes, ["tags"]);
  const noMatch = await askAboutPrep({ plan: snapshot, now, question: "Find a 15-minute SQL joins exercise" }, {
    ...options, createInvoker: simulate(call(search, { ...args, maxMinutes: 15 }), final("no_match")),
  });
  assert.match(noMatch.answer, /no eligible joins exercise within 15 minutes/);
  assert.equal(noMatch.resource, undefined);
});

test("the loop rejects ungrounded links, parallel calls, excess calls and times out", async () => {
  const ask = createInvoker => askAboutPrep({ plan, now, question: "Find practice" }, { createInvoker });
  await assert.rejects(ask(simulate(final("recommend", "sql-joins"))), { statusCode: 502 });
  await assert.rejects(ask(simulate(call(search, { query: "joins", topic: "joins", maxMinutes: 15 }),
    final("recommend", "sql-joins"))), { statusCode: 502 });
  await assert.rejects(ask(simulate({ tool_calls: [...call(progress, {}).tool_calls, ...call(search, {}).tool_calls] })), { statusCode: 502 });
  await assert.rejects(ask(simulate(...[1, 2, 3, 4].map(id => call(progress, {}, String(id))))), /tool-call limit/);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 20);
  try {
    await assert.rejects(askAboutPrep({ plan, now, question: "Find practice", signal: controller.signal },
      { createInvoker: () => () => new Promise(() => {}) }), { statusCode: 504 });
  } finally {
    clearTimeout(timer);
  }
});

test("transient NVIDIA failures retry once and credentials errors omit provider details", async () => {
  const params = { plan, now, question: "What did I struggle with last time?" };
  const failure = status => () => { throw Object.assign(new Error("private provider details"), { status }); };
  const recovered = await askAboutPrep(params, {
    createInvoker: simulate(failure(503), call(progress, {}), final("history")),
  });
  assert.match(recovered.answer, /Needed a Hint/);
  await assert.rejects(askAboutPrep(params, { createInvoker: simulate(failure(403)) }), error =>
    error.statusCode === 503 && /HTTP 403/.test(error.message) && !error.message.includes("private"));
  await assert.rejects(askAboutPrep(params, { createInvoker: simulate(failure(429), failure(429)) }),
    { statusCode: 503, message: /rate limiting/ });
});

test("the question endpoint checks JWT ownership and reads the snapshot without saving or replanning", async t => {
  const owner = new mongoose.Types.ObjectId();
  const other = new mongoose.Types.ObjectId();
  const planId = new mongoose.Types.ObjectId().toString();
  const secret = "synthetic-assistant-test-key";
  process.env.ACCESS_TOKEN_SECRET = secret;
  t.mock.method(User, "findById", id => ({ select: async () => ({ _id: id }) }));
  const before = structuredClone(plan);
  let reads = 0;
  let asks = 0;
  const Plan = {
    findOne(filter) {
      reads++;
      assert.deepEqual(Object.keys(filter).sort(), ["_id", "userId"]);
      const query = {
        select(fields) {
          assert(!fields.includes("weakness") && !fields.includes("jd"));
          return query;
        },
        setOptions: () => query,
        lean: async () => filter._id === planId && filter.userId === String(owner) ? plan : null,
      };
      return query;
    },
  };
  const app = express();
  app.use(express.json());
  app.use(createOaPrepRouter({
    Plan, clock: () => now,
    ask: params => {
      asks++;
      return askAboutPrep(params, { createInvoker: simulate(call(progress, {}), final("history")) });
    },
  }));
  app.use((error, req, res, next) => res.status(error.statusCode || 500).json({ message: error.message }));
  const server = await new Promise((resolve, reject) => {
    const listener = app.listen(0, "127.0.0.1", () => resolve(listener));
    listener.on("error", reject);
  });
  t.after(() => new Promise(resolve => server.close(resolve)));
  const request = (user, overrides) => fetch(`http://127.0.0.1:${server.address().port}/plans/${planId}/ask`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(user && { Authorization: "Bearer " + jwt.sign({ _id: user }, secret) }) },
    body: JSON.stringify({ question: "What did I struggle with last time?", ...overrides }),
  });
  assert.equal((await request()).status, 401);
  assert.equal((await request(other)).status, 404);
  assert.equal((await request(owner, { userId: String(other) })).status, 400);
  const response = await request(owner);
  assert.equal(response.status, 200);
  assert.match((await response.json()).answer, /Subarray Sum Equals K.*Needed a Hint/);
  assert.equal(reads, 2);
  assert.equal(asks, 1);
  assert.deepEqual(plan, before);
});
