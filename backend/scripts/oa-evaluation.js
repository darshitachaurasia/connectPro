import mongoose from "mongoose";
import { retrieve } from "../services/oa/retrieval.js";
import { embeddingKey } from "../services/oa/embedding.js";
import { databaseFailure, openCatalogDatabase } from "./oa-database.js";

const cases = [
  ["prefix-hash", "coding", ["prefix sums"], "I can write prefix sums, but I don't know when to use a hash map with them.", ["subarray-sum"]],
  ["brackets", "coding", [], "I get confused when brackets nest and close in the wrong order.", ["valid-parentheses"]],
  ["halves", "coding", ["binary search"], "", ["binary-search", "rotated-search"], 20],
  ["grid", "coding", [], "How do I count disconnected regions of land on a grid?", ["number-islands"]],
  ["window", "coding", ["sliding window"], "", ["longest-substring"]],
  ["rates", "aptitude", [], "If two pumps fill the tank together, how long does it take?", ["time-work"]],
  ["percentage", "aptitude", ["percentages"], "", ["percentage", "profit-loss"], 15, ["easy"]],
  ["trips", "aptitude", [], "I struggle to convert miles per hour and find when two trains meet.", ["speed-distance"]],
  ["dice", "aptitude", ["probability"], "", ["probability"]],
  ["join", "fundamentals", [], "I need to combine customer records with orders using their shared key.", ["sql-joins"]],
  ["groups", "fundamentals", ["aggregation"], "", ["sql-aggregates"]],
  ["processes", "fundamentals", [], "I confuse virtual memory, process states, and how the CPU chooses the next job.", ["os"], 15, ["easy"]],
];

const tagsOnly = process.argv.includes("--tags-only");
let unavailable;
if (!tagsOnly) {
  try {
    if (!embeddingKey()) throw new Error("OA embedding credentials missing.");
    await openCatalogDatabase();
  } catch (error) {
    unavailable = databaseFailure(error);
  }
}

function metrics(rows) {
  if (!rows.length) return null;
  const latencies = rows.map(row => row.ms).sort((a, b) => a - b);
  const midpoint = Math.floor(rows.length / 2);
  const median = rows.length % 2 ? latencies[midpoint] : (latencies[midpoint - 1] + latencies[midpoint]) / 2;
  return {
    samples: rows.length,
    hitAt3: rows.filter(row => row.rank > 0).length / rows.length,
    mrrAt3: rows.reduce((sum, row) => sum + (row.rank ? 1 / row.rank : 0), 0) / rows.length,
    medianMs: Number(median.toFixed(3)),
  };
}

async function measure(input, relevant, mode) {
  const start = performance.now();
  const vector = unavailable ? async () => { throw new Error("OA Atlas unavailable for evaluation."); } : undefined;
  const result = await retrieve({ ...input, mode }, vector);
  const ids = result.resources.slice(0, 3).map(item => item.id);
  return { ids, mode: result.mode, fallback: result.fallback, rank: ids.findIndex(id => relevant.includes(id)) + 1,
    ms: performance.now() - start };
}

try {
  const results = [];
  for (const [name, section, topics, weakness, relevant, maxMinutes = 30, difficulties = ["easy", "medium"]] of cases) {
    const input = { section, topics, weakness, maxMinutes, difficulties };
    const tags = await measure(input, relevant, "tags");
    const hybrid = tagsOnly ? null : await measure(input, relevant, "hybrid");
    results.push({ name, relevant, tags, hybrid });
  }
  const fallbackCount = results.filter(row => row.hybrid?.mode === "tags").length;
  console.log(JSON.stringify({
    sampleSize: cases.length,
    tags: metrics(results.map(row => row.tags)),
    hybrid: tagsOnly || fallbackCount ? null : metrics(results.map(row => row.hybrid)),
    hybridStatus: tagsOnly ? "not requested" : fallbackCount ? "incomplete: fallback excluded" : "complete",
    fallbackCount, unavailable, results,
  }, null, 2));
  if (fallbackCount) process.exitCode = 2;
} finally {
  await mongoose.disconnect();
}
