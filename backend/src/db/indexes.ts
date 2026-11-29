import {
  Campaign,
  DailySendCounter,
  Prospect,
  Reply,
  SendJob,
  WebhookEvent,
} from "../models/index.js";
export async function ensureIndexes(): Promise<void> {
  await Promise.all([
    Campaign.createIndexes(),
    Prospect.createIndexes(),
    SendJob.createIndexes(),
    Reply.createIndexes(),
    WebhookEvent.createIndexes(),
    DailySendCounter.createIndexes(),
  ]);
}
