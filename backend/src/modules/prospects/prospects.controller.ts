import type { Request, Response } from "express";
import { Campaign, Prospect } from "../../models/index.js";
import { importCsv } from "./prospects.service.js";
export async function importController(
  req: Request,
  res: Response,
): Promise<void> {
  if (!req.file)
    return void res.status(400).json({
      success: false,
      error: { code: "FILE_REQUIRED", message: "CSV file is required" },
    });
  const result = await importCsv(
    req.userId as string,
    req.query.campaignId as string,
    req.file.buffer,
  );
  res.status(201).json({ success: true, data: result });
}
export async function listController(
  req: Request,
  res: Response,
): Promise<void> {
  const query = req.query as unknown as {
    page: number;
    limit: number;
    campaignId?: string;
    status?: string;
    search?: string;
  };
  const ownedCampaignIds = query.campaignId
    ? await Campaign.find({
        _id: query.campaignId,
        userId: req.userId,
      }).distinct("_id")
    : await Campaign.find({ userId: req.userId }).distinct("_id");
  const filter: Record<string, unknown> = {
    campaignId: { $in: ownedCampaignIds },
    ...(query.status ? { status: query.status } : {}),
    ...(query.search
      ? {
          $or: [
            { firstName: new RegExp(query.search, "i") },
            { lastName: new RegExp(query.search, "i") },
            { email: new RegExp(query.search, "i") },
            { company: new RegExp(query.search, "i") },
          ],
        }
      : {}),
  };
  const [items, total] = await Promise.all([
    Prospect.find(filter)
      .sort({ createdAt: -1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit),
    Prospect.countDocuments(filter),
  ]);
  res.json({
    success: true,
    data: { items, page: query.page, limit: query.limit, total },
  });
}
