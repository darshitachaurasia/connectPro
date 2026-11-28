import Resource from "../../models/oaResource.model.js";
import { catalog } from "./catalog.js";
import { embed, embeddingVersion } from "./embedding.js";

export const indexName = () => process.env.OA_VECTOR_INDEX || "oa_resources_vector";

export function redactProfile(text, user) {
  const identifiers = [user.email, String(user._id), ...(user.fullname?.split(/\s+/) || [])];
  return identifiers.filter(value => value?.length >= 2).reduce((result, value) => {
    const escaped = value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return result.replace(new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])`, "giu"), " ");
  }, text);
}

export function topicMatches(text, tags) {
  const words = input => input.toLowerCase().match(/[a-z0-9+]+/g)?.join(" ") || "";
  const normalized = ` ${words(text)} `;
  return tags.filter(tag => normalized.includes(` ${words(tag)} `)).length;
}

async function atlasSearch(query, filter, signal) {
  const queryVector = await embed(query, "query", signal);
  const results = await Resource.aggregate([
    { $vectorSearch: {
      index: indexName(), path: "embedding", queryVector, exact: true,
      limit: catalog.length, filter: { ...filter, embeddingVersion },
    } },
    { $project: { _id: 1, score: { $meta: "vectorSearchScore" } } },
    { $sort: { score: -1, _id: 1 } },
  ]).option({ maxTimeMS: 5000, ...(signal && { signal }) });
  return results.map(row => row._id);
}

export async function retrieve({
  section, topics = [], weakness = "", maxMinutes, difficulties, mode, signal,
}, vectorSearch = atlasSearch) {
  const eligible = catalog.filter(resource => resource.section === section &&
    difficulties.includes(resource.difficulty) && resource.minutes <= maxMinutes);
  const ranked = eligible.map(resource => ({
    resource, score: topicMatches(`${topics.join(" ")} ${weakness}`, resource.tags),
  })).sort((a, b) => b.score - a.score || a.resource.id.localeCompare(b.resource.id));
  const tags = ranked.map(row => row.resource);
  if (mode !== "hybrid" || !tags.length) return { resources: tags, mode: "tags" };

  try {
    const clean = weakness.replace(/[^\s]+@[^\s]+|https?:\/\/\S+|\+?\d[\d ().-]{6,}\d|\b[\da-f]{24}\b/gi, " ").slice(0, 750);
    const ids = await vectorSearch([`Practice ${section}`, ...topics, clean].filter(Boolean).join(". "), {
      _id: { $in: eligible.map(resource => resource.id) },
      section, difficulty: { $in: difficulties }, minutes: { $lte: maxMinutes },
    }, signal);
    const expected = new Set(eligible.map(resource => resource.id));
    const semantic = [...new Set(ids.filter(id => expected.has(id)))];
    if (semantic.length !== eligible.length) throw new Error("OA vector index returned incomplete coverage. Check index readiness and embedding backfill.");
    const scores = new Map(semantic.map((id, i) => [id, 1 / (10 + i + 1)]));
    ranked.filter(row => row.score > 0).forEach(({ resource }, i) => {
      scores.set(resource.id, (scores.get(resource.id) || 0) + 1 / (10 + i + 1));
    });
    return { resources: [...tags].sort((a,b) => scores.get(b.id) - scores.get(a.id) || a.id.localeCompare(b.id)), mode: "hybrid" };
  } catch (error) {
    signal?.throwIfAborted();
    const reason = error.message.startsWith("OA ") ? error.message : "OA Atlas search failed. Check connection, permissions and index definition.";
    if (process.env.NODE_ENV !== "production") console.warn(reason);
    return { resources: tags, mode: "tags", fallback: reason };
  }
}
