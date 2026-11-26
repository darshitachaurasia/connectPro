import mongoose from "mongoose";

const schema = new mongoose.Schema({
  _id: String,
  title: String,
  url: String,
  section: String,
  difficulty: String,
  minutes: Number,
  tags: [String],
  summary: String,
  embedding: [Number],
  embeddingVersion: String,
  embeddingHash: String,
}, { collection: "oa_resources" });

export default mongoose.model("OaResource", schema);
