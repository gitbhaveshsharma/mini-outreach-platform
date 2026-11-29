import type { Request, Response } from "express";
import { Campaign, Prospect, SendJob } from "../../models/index.js";
import { STATUS } from "../../config/constants.js";
import { createCampaign, activateCampaign } from "./campaigns.service.js";
export async function createController(
  req: Request,
  res: Response,
): Promise<void> {
  const data = await createCampaign(req.userId as string, req.body);
  res.status(201).json({ success: true, data });
}
export async function listController(
  req: Request,
  res: Response,
): Promise<void> {
  const campaigns = await Campaign.find({ userId: req.userId }).sort({
    createdAt: -1,
  });
  const prospectCounts = await Prospect.aggregate<{
    _id: string;
    prospectCount: number;
  }>([
    {
      $match: {
        campaignId: { $in: campaigns.map((campaign) => campaign._id) },
      },
    },
    { $group: { _id: "$campaignId", prospectCount: { $sum: 1 } } },
  ]);
  const countByCampaignId = new Map(
    prospectCounts.map((item) => [String(item._id), item.prospectCount]),
  );
  const data = campaigns.map((campaign) => ({
    ...campaign.toObject(),
    prospectCount: countByCampaignId.get(String(campaign._id)) ?? 0,
  }));
  res.json({ success: true, data });
}
export async function getController(
  req: Request,
  res: Response,
): Promise<void> {
  const campaign = await Campaign.findOne({
    _id: req.params.id,
    userId: req.userId,
  });
  if (!campaign)
    return void res.status(404).json({
      success: false,
      error: { code: "NOT_FOUND", message: "Campaign not found" },
    });
  const [prospects, jobs] = await Promise.all([
    Prospect.countDocuments({ campaignId: campaign._id }),
    SendJob.countDocuments({ campaignId: campaign._id }),
  ]);
  res.json({ success: true, data: { campaign, counts: { prospects, jobs } } });
}
export async function updateController(
  req: Request,
  res: Response,
): Promise<void> {
  const data = await Campaign.findOneAndUpdate(
    { _id: req.params.id, userId: req.userId, status: STATUS.campaign.draft },
    { $set: req.body },
    { new: true, runValidators: true },
  );
  if (!data)
    return void res.status(404).json({
      success: false,
      error: {
        code: "NOT_FOUND_OR_NOT_DRAFT",
        message: "Draft campaign not found",
      },
    });
  res.json({ success: true, data });
}
export async function activateController(
  req: Request,
  res: Response,
): Promise<void> {
  const data = await activateCampaign(
    req.userId as string,
    req.params.id as string,
  );
  res.json({ success: true, data });
}
