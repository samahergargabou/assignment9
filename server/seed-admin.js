import bcrypt from "bcrypt";
import mongoose from "mongoose";
import User from "./models/User.js";

const mongoUri =
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/readinglist";
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;

try {
  if (!password) {
    throw new Error("Set ADMIN_PASSWORD before running npm run seed-admin.");
  }

  if ([...password].length < 8 || Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("ADMIN_PASSWORD must have at least 8 characters and at most 72 UTF-8 bytes.");
  }

  if (!email) {
    throw new Error("Set ADMIN_EMAIL before running npm run seed-admin.");
  }

  const passwordHash = await bcrypt.hash(password, 12);

  await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
  await User.init();

  await User.findOneAndUpdate(
    { email },
    { $set: { email, passwordHash, role: "admin" } },
    { upsert: true, runValidators: true }
  );

  console.log(`Administrator saved: ${email}`);
} catch (error) {
  console.error("Admin seeding failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
