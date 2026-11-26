import mongoose from "mongoose";

const options = { _id: false };
const section = new mongoose.Schema({
  section: String, count: Number, minutes: Number, evidence: String,
}, options);
const attempt = new mongoose.Schema({
  outcome: { type: String, enum: ["solved", "hint", "unsolved", "skipped"], required: true },
  actualMinutes: Number,
  at: Date,
  date: String,
}, options);
const task = new mongoose.Schema({
  id: { type: String, required: true },
  date: String, kind: String, section: String,
  resourceId: String, resourceIds: [String], retryOf: String, minutes: Number,
  reason: String, explanation: String, attempt,
}, options);

const schema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: "User", index: true },
  jd: String, date: String, startTime: String, zone: String, dailyMinutes: Number,
  skills: String, weakness: String, sections: [section], provisional: Boolean,
  requestedMode: String, retrievalMode: String, fallback: String,
  tasks: [task], nextSerial: Number, changes: String, scheduledFor: String, scheduledBudget: Number,
}, { timestamps: true, optimisticConcurrency: true });
schema.index({ userId: 1, createdAt: -1 });
export default mongoose.model("OaPlan", schema);
