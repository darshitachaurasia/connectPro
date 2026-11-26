import { createHash } from "node:crypto";
import mongoose from "mongoose";
import Resource from "../models/oaResource.model.js";
import { catalog } from "../services/oa/catalog.js";
import { dimensions, embed, embeddingKey, embeddingVersion } from "../services/oa/embedding.js";
import { databaseFailure, openCatalogDatabase } from "./oa-database.js";

const action = process.argv[2];
const embeddingText = resource =>
  [resource.title, resource.section, resource.tags.join(", "), resource.summary].join(". ");
const hash = resource => createHash("sha256").update(embeddingText(resource)).digest("hex");

try {
  if (!["seed", "backfill"].includes(action)) throw new Error("Choose seed or backfill.");
  await openCatalogDatabase();
  if (action === "seed") {
    for (const { id, ...resource } of catalog) {
      await Resource.collection.updateOne({ _id: id }, [{ $set: {
        ...Object.fromEntries(Object.entries(resource).map(([key, value]) => [key, { $literal: value }])),
        embeddingVersion: { $cond: [{ $eq: ["$embeddingHash", hash(resource)] }, "$embeddingVersion", "$$REMOVE"] },
      } }], { upsert: true });
    }
    console.log(`Seeded ${catalog.length} OA resources.`);
  } else {
    if (!embeddingKey()) throw new Error("Set OA_EMBEDDING_API_KEY, NVIDIA_API_KEY or LLM_API_KEY for backfill.");
    const existing = await Resource.find({ _id: { $in: catalog.map(resource => resource.id) } }).lean();
    if (existing.length !== catalog.length) throw new Error("Run npm run oa:seed before backfill.");
    let generated = 0;
    for (const resource of existing) {
      const embeddingHash = hash(resource);
      if (resource.embeddingHash === embeddingHash && resource.embeddingVersion === embeddingVersion &&
        resource.embedding?.length === dimensions) continue;
      const embedding = await embed(embeddingText(resource), "passage");
      const result = await Resource.updateOne({
        _id: resource._id, title: resource.title, section: resource.section, tags: resource.tags, summary: resource.summary,
      }, { $set: { embedding, embeddingHash, embeddingVersion } });
      if (!result.matchedCount) throw new Error("Catalog changed during backfill. Rerun backfill.");
      generated++;
    }
    console.log(`Generated ${generated} embeddings. Skipped ${existing.length - generated} unchanged resources.`);
  }
} catch (error) {
  console.error(databaseFailure(error));
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
