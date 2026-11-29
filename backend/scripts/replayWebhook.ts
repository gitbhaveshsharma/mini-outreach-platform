import { createHmac } from "node:crypto";
import { readFile } from "node:fs/promises";
import mongoose from "mongoose";
import { env } from "../src/config/env.js";
import { NYLAS, STATUS, WEBHOOK_REPLAY } from "../src/config/constants.js";
import {
  Campaign,
  Mailbox,
  Prospect,
  Reply,
  SendJob,
  WebhookEvent,
} from "../src/models/index.js";
import type { NylasWebhook } from "../src/integrations/nylas/types.js";

type Arguments = { file: string; url: string; times: number; tamper: boolean };
type Counts = {
  replies: number;
  webhookEvents: number;
  queuedJobs: number;
  cancelledJobs: number;
};

const argumentValue = (
  argumentsList: string[],
  flag: string,
): string | undefined => {
  const index = argumentsList.indexOf(flag);
  return index >= 0 ? argumentsList[index + 1] : undefined;
};

const defaultUrl = () =>
  new URL(`${env.API_BASE_PATH}${NYLAS.webhookPath}`, env.APP_URL).toString();

const parseArguments = (argumentsList: string[]): Arguments => {
  const file = argumentValue(argumentsList, WEBHOOK_REPLAY.fileArgument);
  if (!file) throw new Error(`${WEBHOOK_REPLAY.fileArgument} is required`);
  const times = Number(
    argumentValue(argumentsList, WEBHOOK_REPLAY.timesArgument) ??
      WEBHOOK_REPLAY.defaultTimes,
  );
  if (!Number.isInteger(times) || times < WEBHOOK_REPLAY.expectedDocumentCount)
    throw new Error(
      `${WEBHOOK_REPLAY.timesArgument} must be a positive integer`,
    );
  return {
    file,
    url:
      argumentValue(argumentsList, WEBHOOK_REPLAY.urlArgument) ?? defaultUrl(),
    times,
    tamper: argumentsList.includes(WEBHOOK_REPLAY.tamperArgument),
  };
};

const maskEmails = (value: string) =>
  value.replace(
    WEBHOOK_REPLAY.emailPattern,
    (_match, firstCharacter: string, domain: string) =>
      `${firstCharacter}${WEBHOOK_REPLAY.maskedEmailMiddle}${domain}`,
  );

const messageReferences = (event: NylasWebhook) =>
  (event.data?.object?.headers ?? [])
    .filter((header) =>
      ["in-reply-to", "references"].includes(header.name.toLowerCase()),
    )
    .flatMap((header) => header.value.split(/\s+/));

const matchedProspectId = async (
  event: NylasWebhook,
): Promise<mongoose.Types.ObjectId | undefined> => {
  const message = event.data?.object;
  if (!message) return undefined;
  const sender = message.from?.[0]?.email.toLowerCase();
  const mailbox = message.grant_id
    ? await Mailbox.findOne({
        nylasGrantId: message.grant_id,
        status: STATUS.mailbox.connected,
      })
    : await Mailbox.findOne({
        email: message.to?.[0]?.email.toLowerCase(),
        status: STATUS.mailbox.connected,
      });
  if (!mailbox || !sender) return undefined;
  const threadJob = message.thread_id
    ? await SendJob.findOne({
        mailboxId: mailbox._id,
        providerThreadId: message.thread_id,
        status: STATUS.job.sent,
      })
    : null;
  const references = messageReferences(event);
  const referenceJob =
    !threadJob && references.length
      ? await SendJob.findOne({
          mailboxId: mailbox._id,
          providerMessageId: { $in: references },
          status: STATUS.job.sent,
        })
      : null;
  if (threadJob ?? referenceJob)
    return (threadJob ?? referenceJob)?.prospectId as mongoose.Types.ObjectId;
  const campaignIds = await Campaign.find({
    mailboxId: mailbox._id,
    status: STATUS.campaign.active,
  }).distinct("_id");
  const prospect = await Prospect.findOne({
    campaignId: { $in: campaignIds },
    email: sender,
  });
  return prospect?._id;
};

const countsFor = async (event: NylasWebhook): Promise<Counts> => {
  const prospectId = await matchedProspectId(event);
  const [replies, webhookEvents, queuedJobs, cancelledJobs] = await Promise.all(
    [
      Reply.countDocuments({ providerMessageId: event.data?.object?.id }),
      WebhookEvent.countDocuments({ providerEventId: event.id }),
      prospectId
        ? SendJob.countDocuments({ prospectId, status: STATUS.job.queued })
        : Promise.resolve(0),
      prospectId
        ? SendJob.countDocuments({ prospectId, status: STATUS.job.cancelled })
        : Promise.resolve(0),
    ],
  );
  return { replies, webhookEvents, queuedJobs, cancelledJobs };
};

const printCounts = (label: string, counts: Counts) => {
  console.log(label, JSON.stringify(counts));
};

const send = async (
  url: string,
  payload: Buffer,
  signature: string,
  label: string,
) => {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "content-type": WEBHOOK_REPLAY.contentType,
      [NYLAS.signatureHeader]: signature,
    },
    body: new Uint8Array(payload),
  });
  const body = await response.text();
  console.log(`${label}: ${response.status} ${maskEmails(body)}`);
  return response.status;
};

const sameJobCounts = (left: Counts, right: Counts) =>
  left.queuedJobs === right.queuedJobs &&
  left.cancelledJobs === right.cancelledJobs;

const run = async () => {
  const input = parseArguments(process.argv.slice(2));
  if (!env.NYLAS_WEBHOOK_SECRET)
    throw new Error("NYLAS_WEBHOOK_SECRET is required to replay a webhook");
  const payload = await readFile(input.file);
  const event = JSON.parse(payload.toString("utf8")) as NylasWebhook;
  if (!event.id || !event.data?.object?.id)
    throw new Error(
      "Captured payload does not contain a webhook event id and message id",
    );
  const signature = createHmac("sha256", env.NYLAS_WEBHOOK_SECRET)
    .update(payload)
    .digest("hex");

  await mongoose.connect(env.MONGODB_URI);
  try {
    const before = await countsFor(event);
    printCounts("Before", before);
    const statuses: number[] = [];
    let afterFirst: Counts | undefined;
    for (let attempt = 1; attempt <= input.times; attempt += 1) {
      statuses.push(
        await send(input.url, payload, signature, `Replay ${attempt}`),
      );
      if (attempt === WEBHOOK_REPLAY.expectedDocumentCount)
        afterFirst = await countsFor(event);
    }
    const afterLast = await countsFor(event);
    printCounts("After", afterLast);
    let tamperPassed = true;
    if (input.tamper) {
      const invalidSignature = WEBHOOK_REPLAY.invalidSignatureCharacter.repeat(
        signature.length,
      );
      const tamperStatus = await send(
        input.url,
        payload,
        invalidSignature,
        "Tampered replay",
      );
      tamperPassed = tamperStatus === 401;
    }
    const passed =
      statuses.every((status) => status >= 200 && status < 300) &&
      afterLast.replies === WEBHOOK_REPLAY.expectedDocumentCount &&
      afterLast.webhookEvents === WEBHOOK_REPLAY.expectedDocumentCount &&
      afterFirst?.replies === afterLast.replies &&
      Boolean(afterFirst && sameJobCounts(afterFirst, afterLast)) &&
      tamperPassed;
    console.log(passed ? "PASS" : "FAIL");
    process.exitCode = passed ? 0 : 1;
  } finally {
    await mongoose.disconnect();
  }
};

void run().catch((error: unknown) => {
  const message =
    error instanceof Error ? error.message : "Webhook replay failed";
  console.error(maskEmails(message));
  process.exitCode = 1;
});
