import { SendJob, Mailbox, Prospect, Campaign } from "../models/index.js";
import { findMessageByJob } from "../integrations/nylas/messages.js";
import { NYLAS_IDEMPOTENCY_WINDOW_MS, STATUS } from "../config/constants.js";
import { scheduleNextStep } from "./scheduleNextStep.js";
import { renderTemplate } from "../services/templating/renderTemplate.js";
export async function reconcileStaleJobs(): Promise<void> {
  const pending = await SendJob.find({ status: STATUS.job.needsReview });
  for (const job of pending) {
    const [mailbox, prospect, campaign] = await Promise.all([
      Mailbox.findById(job.mailboxId),
      Prospect.findById(job.prospectId),
      Campaign.findById(job.campaignId),
    ]);
    if (!mailbox || !prospect || !campaign) continue;
    try {
      const step = (
        campaign.steps as { order: number; subject: string }[]
      ).find((item) => item.order === job.stepOrder);
      if (!step) continue;
      const found = await findMessageByJob({
        grantId: mailbox.nylasGrantId as string,
        jobId: String(job._id),
        recipient: prospect.email as string,
        subject: renderTemplate(step.subject, prospect.toObject()),
        createdAt: job.createdAt as Date,
      });
      if (found) {
        job.status = STATUS.job.sent;
        job.providerMessageId = found.id;
        job.providerThreadId = found.thread_id;
        job.sentAt = found.date ? new Date(found.date * 1000) : new Date();
        job.lockedAt = undefined;
        job.lockedBy = undefined;
        await job.save();
        await scheduleNextStep(job, found.id);
      } else {
        const createdAt = job.createdAt as Date;
        if (Date.now() - createdAt.getTime() <= NYLAS_IDEMPOTENCY_WINDOW_MS) {
          job.status = STATUS.job.queued;
          job.dueAt = new Date();
          job.lockedAt = undefined;
          job.lockedBy = undefined;
          job.lastError =
            "Not found during reconciliation; retry uses the same idempotency key";
        } else {
          job.lastError =
            "Not found after the provider idempotency window; manual review required";
        }
        await job.save();
      }
    } catch {
      job.lastError = "Unable to determine provider send state";
      await job.save();
    }
  }
}
