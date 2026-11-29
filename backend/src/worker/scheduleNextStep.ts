import { Campaign, Mailbox, Prospect, SendJob } from "../models/index.js";
import { STATUS, TIME } from "../config/constants.js";
import { env } from "../config/env.js";
export async function scheduleNextStep(
  job: InstanceType<typeof SendJob>,
  providerMessageId: string,
): Promise<void> {
  const prospect = await Prospect.findById(job.prospectId);
  const campaign = await Campaign.findOne({
    _id: job.campaignId,
    status: STATUS.campaign.active,
  });
  const mailbox = await Mailbox.findOne({
    _id: job.mailboxId,
    status: STATUS.mailbox.connected,
  });
  if (
    !prospect ||
    prospect.status === STATUS.prospect.replied ||
    !campaign ||
    !mailbox
  )
    return;
  const steps = campaign.steps as { order: number; delayMinutes: number }[];
  const next = steps.find((step) => step.order === job.stepOrder + 1);
  if (!next) {
    await Prospect.updateOne(
      { _id: prospect._id },
      { status: STATUS.prospect.completed },
    );
    const remaining = await Prospect.countDocuments({
      campaignId: campaign._id,
      status: {
        $nin: [
          STATUS.prospect.completed,
          STATUS.prospect.replied,
          STATUS.prospect.failed,
        ],
      },
    });
    if (remaining === 0)
      await Campaign.updateOne(
        { _id: campaign._id },
        { status: STATUS.campaign.completed },
        { runValidators: true },
      );
    return;
  }
  const dueAt = new Date(Date.now() + next.delayMinutes * TIME.minuteMs);
  await SendJob.updateOne(
    { prospectId: prospect._id, stepOrder: next.order },
    {
      $setOnInsert: {
        campaignId: campaign._id,
        prospectId: prospect._id,
        mailboxId: mailbox._id,
        stepOrder: next.order,
        status: STATUS.job.queued,
        dueAt,
        attempts: 0,
        maxAttempts: env.MAX_SEND_ATTEMPTS,
        previousMessageId: providerMessageId,
      },
    },
    { upsert: true },
  );
}
