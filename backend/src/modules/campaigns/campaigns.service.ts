import { Campaign, Mailbox, Prospect, SendJob } from "../../models/index.js";
import { STATUS } from "../../config/constants.js";
import { AppError } from "../../utils/AppError.js";
import { ERROR_CODE, HTTP } from "../../config/constants.js";
import { env } from "../../config/env.js";
export async function createCampaign(
  userId: string,
  input: { name: string; mailboxId: string; steps: unknown[] },
) {
  const mailbox = await Mailbox.findOne({ _id: input.mailboxId, userId });
  if (!mailbox)
    throw new AppError(
      HTTP.notFound,
      ERROR_CODE.notFound,
      "Connected mailbox not found",
    );
  return Campaign.create({ ...input, userId, steps: input.steps });
}
export async function activateCampaign(userId: string, campaignId: string) {
  const campaign = await Campaign.findOne({ _id: campaignId, userId });
  if (!campaign)
    throw new AppError(
      HTTP.notFound,
      ERROR_CODE.notFound,
      "Campaign not found",
    );
  if (campaign.status !== STATUS.campaign.draft || campaign.steps.length < 2)
    throw new AppError(
      HTTP.badRequest,
      ERROR_CODE.validation,
      "A draft campaign with at least two steps is required",
    );
  const mailbox = await Mailbox.findOne({
    _id: campaign.mailboxId,
    userId,
    status: STATUS.mailbox.connected,
  });
  if (!mailbox)
    throw new AppError(
      HTTP.badRequest,
      ERROR_CODE.validation,
      "Campaign mailbox is not connected",
    );
  const prospects = await Prospect.find({
    campaignId,
    status: STATUS.prospect.pending,
  });
  if (!prospects.length)
    throw new AppError(
      HTTP.badRequest,
      ERROR_CODE.validation,
      "Import at least one prospect before activation",
    );
  campaign.status = STATUS.campaign.active;
  await campaign.save();
  const dueAt = new Date();
  await SendJob.bulkWrite(
    prospects.map((prospect) => ({
      updateOne: {
        filter: { prospectId: prospect._id, stepOrder: 1 },
        update: {
          $setOnInsert: {
            campaignId,
            prospectId: prospect._id,
            mailboxId: mailbox._id,
            stepOrder: 1,
            status: STATUS.job.queued,
            dueAt,
            attempts: 0,
            maxAttempts: env.MAX_SEND_ATTEMPTS,
          },
        },
        upsert: true,
      },
    })),
    { ordered: false },
  );
  await Prospect.updateMany(
    { _id: { $in: prospects.map((prospect) => prospect._id) } },
    { status: STATUS.prospect.inSequence },
  );
  return campaign;
}
