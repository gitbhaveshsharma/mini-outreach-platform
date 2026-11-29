import { DailySendCounter } from "../models/index.js";
import { env } from "../config/env.js";
export function localDateKey(date: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: env.DAY_BOUNDARY_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(date);
}
export async function reserveQuota(
  mailboxId: unknown,
  now = new Date(),
): Promise<boolean> {
  const dateKey = localDateKey(now);
  try {
    await DailySendCounter.updateOne(
      { mailboxId, dateKey },
      { $setOnInsert: { count: 0 } },
      { upsert: true },
    );
  } catch (error) {
    if ((error as { code?: number }).code !== 11000) throw error;
  }
  const counter = await DailySendCounter.findOneAndUpdate(
    { mailboxId, dateKey, count: { $lt: env.DAILY_SEND_LIMIT } },
    { $inc: { count: 1 } },
    { new: true },
  );
  return Boolean(counter);
}
