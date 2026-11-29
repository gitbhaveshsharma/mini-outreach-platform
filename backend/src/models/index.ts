import mongoose, { Schema } from "mongoose";
import {
  CLASSIFICATION,
  CLASSIFIED_BY,
  MODEL_COLLECTIONS,
  STATUS,
} from "../config/constants.js";
const opts = (collection: string) => ({ timestamps: true, collection });
const userSchema = new Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true },
    passwordHash: { type: String, required: true },
  },
  opts(MODEL_COLLECTIONS.users),
);
const mailboxSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, required: true, index: true },
    email: { type: String, required: true, lowercase: true },
    nylasGrantId: { type: String, required: true },
    provider: { type: String, required: true },
    status: {
      type: String,
      enum: Object.values(STATUS.mailbox),
      default: STATUS.mailbox.connected,
    },
    connectedAt: Date,
  },
  opts(MODEL_COLLECTIONS.mailboxes),
);
const stepSchema = new Schema(
  {
    order: { type: Number, required: true },
    subject: { type: String, required: true },
    body: { type: String, required: true },
    delayMinutes: { type: Number, required: true, min: 0 },
  },
  { _id: false },
);
const campaignSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, required: true, index: true },
    name: { type: String, required: true },
    mailboxId: { type: Schema.Types.ObjectId, ref: "Mailbox", required: true },
    status: {
      type: String,
      enum: Object.values(STATUS.campaign),
      default: STATUS.campaign.draft,
    },
    steps: { type: [stepSchema], required: true },
  },
  opts(MODEL_COLLECTIONS.campaigns),
);
const prospectSchema = new Schema(
  {
    campaignId: {
      type: Schema.Types.ObjectId,
      ref: "Campaign",
      required: true,
    },
    firstName: { type: String, required: true },
    lastName: { type: String, required: true },
    email: { type: String, required: true, lowercase: true },
    company: { type: String, required: true },
    title: { type: String, required: true },
    status: {
      type: String,
      enum: Object.values(STATUS.prospect),
      default: STATUS.prospect.pending,
    },
    currentStep: { type: Number, default: 0 },
    lastSentAt: Date,
    repliedAt: Date,
  },
  opts(MODEL_COLLECTIONS.prospects),
);
prospectSchema.index({ campaignId: 1, email: 1 }, { unique: true });
const jobSchema = new Schema(
  {
    campaignId: {
      type: Schema.Types.ObjectId,
      ref: "Campaign",
      required: true,
    },
    prospectId: {
      type: Schema.Types.ObjectId,
      ref: "Prospect",
      required: true,
    },
    mailboxId: { type: Schema.Types.ObjectId, ref: "Mailbox", required: true },
    stepOrder: { type: Number, required: true },
    status: {
      type: String,
      enum: Object.values(STATUS.job),
      default: STATUS.job.queued,
    },
    dueAt: { type: Date, required: true },
    attempts: { type: Number, default: 0 },
    maxAttempts: { type: Number, required: true },
    lockedAt: Date,
    lockedBy: String,
    lastError: String,
    providerMessageId: String,
    providerThreadId: String,
    isSimulated: { type: Boolean, default: false },
    sentAt: Date,
    previousMessageId: String,
  },
  opts(MODEL_COLLECTIONS.jobs),
);
jobSchema.index({ prospectId: 1, stepOrder: 1 }, { unique: true });
jobSchema.index({ status: 1, dueAt: 1 });
jobSchema.index({ providerMessageId: 1 });
jobSchema.index({ providerThreadId: 1 });
const replySchema = new Schema(
  {
    campaignId: { type: Schema.Types.ObjectId, required: true },
    prospectId: { type: Schema.Types.ObjectId, required: true },
    mailboxId: { type: Schema.Types.ObjectId, required: true },
    providerMessageId: { type: String, unique: true, required: true },
    providerThreadId: String,
    from: String,
    subject: String,
    body: String,
    strippedBody: String,
    snippet: String,
    receivedAt: Date,
    classification: {
      type: String,
      enum: Object.values(CLASSIFICATION),
      required: true,
    },
    classifiedBy: {
      type: String,
      enum: Object.values(CLASSIFIED_BY),
      required: true,
    },
  },
  opts(MODEL_COLLECTIONS.replies),
);
const webhookSchema = new Schema(
  {
    providerEventId: { type: String, unique: true, required: true },
    type: { type: String, required: true },
    receivedAt: { type: Date, default: Date.now },
    processedAt: Date,
    status: { type: String, default: STATUS.webhook.received },
  },
  opts(MODEL_COLLECTIONS.webhookEvents),
);
const counterSchema = new Schema(
  {
    mailboxId: { type: Schema.Types.ObjectId, required: true },
    dateKey: { type: String, required: true },
    count: { type: Number, default: 0 },
  },
  opts(MODEL_COLLECTIONS.dailyCounters),
);
counterSchema.index({ mailboxId: 1, dateKey: 1 }, { unique: true });
export const User = mongoose.models.User ?? mongoose.model("User", userSchema);
export const Mailbox =
  mongoose.models.Mailbox ?? mongoose.model("Mailbox", mailboxSchema);
export const Campaign =
  mongoose.models.Campaign ?? mongoose.model("Campaign", campaignSchema);
export const Prospect =
  mongoose.models.Prospect ?? mongoose.model("Prospect", prospectSchema);
export const SendJob =
  mongoose.models.SendJob ?? mongoose.model("SendJob", jobSchema);
export const Reply =
  mongoose.models.Reply ?? mongoose.model("Reply", replySchema);
export const WebhookEvent =
  mongoose.models.WebhookEvent ?? mongoose.model("WebhookEvent", webhookSchema);
export const DailySendCounter =
  mongoose.models.DailySendCounter ??
  mongoose.model("DailySendCounter", counterSchema);
