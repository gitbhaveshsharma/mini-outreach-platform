import type { Request, Response } from "express";
import { Reply, Campaign } from "../../models/index.js";
export async function listReplies(req: Request, res: Response): Promise<void> {
  const query = req.query as unknown as {
    page: number;
    limit: number;
    campaignId?: string;
    classification?: string;
  };
  const campaignIds = await Campaign.find({
    userId: req.userId,
    ...(query.campaignId ? { _id: query.campaignId } : {}),
  }).distinct("_id");
  const filter = {
    campaignId: { $in: campaignIds },
    ...(query.classification ? { classification: query.classification } : {}),
  };
  const [items, total] = await Promise.all([
    Reply.find(filter)
      .sort({ receivedAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit),
    Reply.countDocuments(filter),
  ]);
  res.json({
    success: true,
    data: { items, page: query.page, limit: query.limit, total },
  });
}
