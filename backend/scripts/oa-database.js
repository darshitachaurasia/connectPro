import "dotenv/config";
import mongoose from "mongoose";
import { DB_NAME } from "../constants.js";

export async function openCatalogDatabase() {
  if (!process.env.MONGODB_URI) throw new Error("Set MONGODB_URI in backend/.env.");
  await mongoose.connect(process.env.MONGODB_URI, { dbName: DB_NAME, serverSelectionTimeoutMS: 5000 });
}

export function databaseFailure(error) {
  return error.name === "MongooseServerSelectionError" || error.name?.startsWith("Mongo") ||
    /querySrv|ENOTFOUND|EAI_AGAIN|ECONNREFUSED/.test(error.message)
    ? `MongoDB connection or operation failed (${error.code || error.name}). Check MONGODB_URI and network access.`
    : error.message;
}
