import {
  CLASSIFICATION,
  CLASSIFIED_BY,
  NYLAS,
  STATUS,
  REPLY_PARSER,
} from "../../config/constants.js";
import {
  Mailbox,
  Prospect,
  Reply,
  SendJob,
  WebhookEvent,
  Campaign,
} from "../../models/index.js";
import { ruleClassify } from "../../services/classifier/index.js";
import type { NylasWebhook } from "../../integrations/nylas/types.js";
import { logger } from "../../utils/logger.js";
import { stripQuotedText } from "../../services/replyParser/index.js";
export async function processWebhook(event: NylasWebhook): Promise<void> {
  let idempotent;
  try {
    idempotent = await WebhookEvent.create({
      providerEventId: event.id,
      type: event.type,
    });
  } catch (error) {
    if ((error as { code?: number }).code === 11000) {
      logger.info(
        { webhookEventId: event.id },
        "Nylas webhook ignored: duplicate event",
      );
      return;
    }
    throw error;
  }
  try {
    if (event.type !== NYLAS.eventMessageCreated || !event.data?.object) {
      await WebhookEvent.updateOne(
        { _id: idempotent._id },
        { status: STATUS.webhook.ignored, processedAt: new Date() },
      );
      logger.info(
        { webhookEventId: event.id, webhookType: event.type },
        "Nylas webhook ignored: unsupported event",
      );
      return;
    }
    const message = event.data.object;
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
    if (!mailbox || !sender || sender === String(mailbox.email).toLowerCase()) {
      await WebhookEvent.updateOne(
        { _id: idempotent._id },
        { status: STATUS.webhook.ignored, processedAt: new Date() },
      );
      logger.info(
        {
          webhookEventId: event.id,
          hasMailbox: Boolean(mailbox),
          hasSender: Boolean(sender),
          isMailboxSender: Boolean(
            mailbox && sender === String(mailbox.email).toLowerCase(),
          ),
        },
        "Nylas webhook ignored: mailbox or sender did not match",
      );
      return;
    }
    const threadJob = message.thread_id
      ? await SendJob.findOne({
          mailboxId: mailbox._id,
          providerThreadId: message.thread_id,
          status: STATUS.job.sent,
        })
      : null;
    const references = (message.headers ?? [])
      .filter((header) =>
        ["in-reply-to", "references"].includes(header.name.toLowerCase()),
      )
      .flatMap((header) => header.value.split(/\s+/));
    const referenceJob =
      !threadJob && references.length
        ? await SendJob.findOne({
            mailboxId: mailbox._id,
            providerMessageId: { $in: references },
            status: STATUS.job.sent,
          })
        : null;
    const matchingJob = threadJob ?? referenceJob;
    const prospect = matchingJob
      ? await Prospect.findById(matchingJob.prospectId)
      : await Prospect.findOne({
          campaignId: {
            $in: await Campaign.find({
              mailboxId: mailbox._id,
              status: STATUS.campaign.active,
            }).distinct("_id"),
          },
          email: sender,
        });
    if (!prospect) {
      await WebhookEvent.updateOne(
        { _id: idempotent._id },
        { status: STATUS.webhook.ignored, processedAt: new Date() },
      );
      logger.info(
        { webhookEventId: event.id },
        "Nylas webhook ignored: no matching prospect",
      );
      return;
    }
    const campaignId = prospect.campaignId;
    const fullBody = message.body ?? message.snippet ?? "";
    const strippedBody = stripQuotedText(fullBody);
    let classification: string = CLASSIFICATION.other;
    let classifiedBy: string = CLASSIFIED_BY.fallback;
    try {
      ({ classification, classifiedBy } = ruleClassify({
        body: strippedBody,
        subject: message.subject,
        headers: Object.fromEntries(
          (message.headers ?? []).map((header) => [header.name, header.value]),
        ),
      }));
    } catch {
      /* Sequence stop is independent from classification. */
    }
    await Reply.updateOne(
      { providerMessageId: message.id },
      {
        $setOnInsert: {
          campaignId,
          prospectId: prospect._id,
          mailboxId: mailbox._id,
          providerMessageId: message.id,
          providerThreadId: message.thread_id,
          from: sender,
          subject: message.subject,
          body: fullBody,
          strippedBody,
          snippet: strippedBody.slice(0, REPLY_PARSER.snippetMaxLength),
          receivedAt: message.date ? new Date(message.date * 1000) : new Date(),
          classification,
          classifiedBy,
        },
      },
      { upsert: true },
    );
    await Prospect.updateOne(
      { _id: prospect._id, status: { $ne: STATUS.prospect.replied } },
      { status: STATUS.prospect.replied, repliedAt: new Date() },
    );
    await SendJob.updateMany(
      { prospectId: prospect._id, status: STATUS.job.queued },
      { status: STATUS.job.cancelled, lastError: "Prospect replied" },
    );
    const unfinished = await Prospect.countDocuments({
      campaignId,
      status: {
        $nin: [
          STATUS.prospect.completed,
          STATUS.prospect.replied,
          STATUS.prospect.failed,
        ],
      },
    });
    if (unfinished === 0)
      await Campaign.updateOne(
        { _id: campaignId, status: STATUS.campaign.active },
        { status: STATUS.campaign.completed },
      );
    await WebhookEvent.updateOne(
      { _id: idempotent._id },
      { status: STATUS.webhook.processed, processedAt: new Date() },
    );
    logger.info(
      { webhookEventId: event.id, classification },
      "Nylas webhook processed: reply stored",
    );
  } catch (error) {
    await WebhookEvent.updateOne(
      { _id: idempotent._id },
      { status: STATUS.webhook.failed, processedAt: new Date() },
    );
    logger.error(
      { err: error, webhookEventId: event.id },
      "Nylas webhook processing failed",
    );
    throw error;
  }
}
