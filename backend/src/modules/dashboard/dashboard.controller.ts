import type { Request, Response } from "express";
import { Campaign, Prospect, Reply, SendJob } from "../../models/index.js";
import { STATUS, CLASSIFICATION } from "../../config/constants.js";
export async function stats(req: Request, res: Response): Promise<void> {
  const campaignIds = await Campaign.find({ userId: req.userId }).distinct(
    "_id",
  );
  const [
    totalProspects,
    sentEmails,
    simulatedEmails,
    replies,
    interestedReplies,
    failedSends,
    activeCampaigns,
  ] = await Promise.all([
    Prospect.countDocuments({ campaignId: { $in: campaignIds } }),
    SendJob.countDocuments({
      campaignId: { $in: campaignIds },
      status: STATUS.job.sent,
      isSimulated: false,
    }),
    SendJob.countDocuments({
      campaignId: { $in: campaignIds },
      status: STATUS.job.sent,
      isSimulated: true,
    }),
    Reply.countDocuments({ campaignId: { $in: campaignIds } }),
    Reply.countDocuments({
      campaignId: { $in: campaignIds },
      classification: CLASSIFICATION.interested,
    }),
    SendJob.countDocuments({
      campaignId: { $in: campaignIds },
      status: STATUS.job.failed,
    }),
    Campaign.countDocuments({
      _id: { $in: campaignIds },
      status: STATUS.campaign.active,
    }),
  ]);
  res.json({
    success: true,
    data: {
      totalProspects,
      sentEmails,
      simulatedEmails,
      replies,
      interestedReplies,
      failedSends,
      activeCampaigns,
    },
  });
}
