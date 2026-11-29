import { Campaign, Mailbox, Prospect, SendJob } from "../models/index.js";
import { STATUS, TIME } from "../config/constants.js";
import { env } from "../config/env.js";
import { sendMessage } from "../integrations/nylas/send.js";
import { renderTemplate } from "../services/templating/renderTemplate.js";
import { reserveQuota } from "./quota.js";
import { nextDayStart } from "../utils/dates.js";
import { retryDelayMs } from "./backoff.js";
import { scheduleNextStep } from "./scheduleNextStep.js";
import { logger } from "../utils/logger.js";
export async function processJob(
  job: InstanceType<typeof SendJob>,
): Promise<void> {
  const [prospect, campaign, mailbox] = await Promise.all([
    Prospect.findById(job.prospectId),
    Campaign.findById(job.campaignId),
    Mailbox.findById(job.mailboxId),
  ]);
  if (
    !prospect ||
    prospect.status === STATUS.prospect.replied ||
    !campaign ||
    campaign.status !== STATUS.campaign.active ||
    !mailbox ||
    mailbox.status !== STATUS.mailbox.connected
  ) {
    await SendJob.updateOne(
      { _id: job._id },
      {
        status: STATUS.job.cancelled,
        lastError: "Prospect, campaign, or mailbox is no longer eligible",
      },
    );
    return;
  }
  if (!(await reserveQuota(job.mailboxId))) {
    await SendJob.updateOne(
      { _id: job._id },
      {
        status: STATUS.job.queued,
        dueAt: nextDayStart(new Date(), env.DAY_BOUNDARY_TIMEZONE),
        $inc: { attempts: -1 },
        lockedAt: null,
        lockedBy: null,
        lastError: "Deferred until daily quota resets",
      },
    );
    return;
  }
  const steps = campaign.steps as {
    order: number;
    subject: string;
    body: string;
    delayMinutes: number;
  }[];
  const step = steps.find((item) => item.order === job.stepOrder);
  if (!step) {
    await SendJob.updateOne(
      { _id: job._id },
      { status: STATUS.job.failed, lastError: "Campaign step is missing" },
    );
    return;
  }
  try {
    const stillEligible = await Prospect.findOne({
      _id: prospect._id,
      status: { $ne: STATUS.prospect.replied },
    });
    if (!stillEligible) {
      await SendJob.updateOne(
        { _id: job._id },
        {
          status: STATUS.job.cancelled,
          lastError: "Prospect replied before send",
        },
      );
      return;
    }
    let providerMessageId: string;
    let providerThreadId: string | undefined;
    const simulated = env.DRY_RUN;
    if (env.DRY_RUN) {
      providerMessageId = `dry-run-${String(job._id)}`;
      providerThreadId = job.providerThreadId as string | undefined;
      logger.info(
        { jobId: String(job._id), to: prospect.email, simulated: true },
        "Simulated outreach send",
      );
    } else {
      const sent = await sendMessage({
        grantId: mailbox.nylasGrantId as string,
        to: prospect.email as string,
        subject: renderTemplate(step.subject as string, prospect.toObject()),
        body: renderTemplate(step.body as string, prospect.toObject()),
        previousMessageId: job.previousMessageId as string | undefined,
        jobId: String(job._id),
      });
      providerMessageId = sent.id;
      providerThreadId = sent.thread_id;
    }
    await SendJob.updateOne(
      { _id: job._id, status: STATUS.job.processing },
      {
        status: STATUS.job.sent,
        providerMessageId,
        providerThreadId,
        isSimulated: simulated,
        sentAt: new Date(),
        lockedAt: null,
        lockedBy: null,
        lastError: null,
      },
    );
    await Prospect.updateOne(
      { _id: prospect._id },
      {
        status: STATUS.prospect.inSequence,
        currentStep: job.stepOrder,
        lastSentAt: new Date(),
      },
    );
    await scheduleNextStep(job, providerMessageId);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Send failed";
    const statusCode =
      typeof error === "object" && error !== null && "statusCode" in error
        ? Number((error as { statusCode: unknown }).statusCode)
        : 0;
    const transient =
      statusCode === 0 ||
      statusCode === 408 ||
      statusCode === 429 ||
      statusCode >= 500;
    if (transient && job.attempts < job.maxAttempts) {
      const wait = retryDelayMs(job.attempts, TIME.minuteMs);
      await SendJob.updateOne(
        { _id: job._id },
        {
          status: STATUS.job.queued,
          dueAt: new Date(Date.now() + wait),
          lockedAt: null,
          lockedBy: null,
          lastError: message,
        },
      );
    } else
      await SendJob.updateOne(
        { _id: job._id },
        {
          status: STATUS.job.failed,
          lockedAt: null,
          lockedBy: null,
          lastError: message,
        },
      );
    if (!(transient && job.attempts < job.maxAttempts)) {
      await Prospect.updateOne(
        { _id: prospect._id },
        { status: STATUS.prospect.failed },
      );
      const unfinished = await Prospect.countDocuments({
        campaignId: campaign._id,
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
          { _id: campaign._id, status: STATUS.campaign.active },
          { status: STATUS.campaign.completed },
        );
    }
  }
}
