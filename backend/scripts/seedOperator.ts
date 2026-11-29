import bcrypt from "bcryptjs";
import { connectDatabase } from "../src/db/connect.js";
import { User } from "../src/models/index.js";
const email = process.env.OPERATOR_EMAIL;
const password = process.env.OPERATOR_PASSWORD;
if (!email || !password)
  throw new Error("Set OPERATOR_EMAIL and OPERATOR_PASSWORD before seeding");
await connectDatabase();
await User.findOneAndUpdate(
  { email: email.toLowerCase() },
  { email: email.toLowerCase(), passwordHash: await bcrypt.hash(password, 12) },
  { upsert: true },
);
await (await import("mongoose")).default.disconnect();
