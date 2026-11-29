import type { Request, Response } from "express";
import { Campaign, SendJob } from "../../models/index.js";
import { cancelJob, cleanupJobs, deleteJob } from "./jobs.service.js";
export async function listJobs(req: Request, res: Response): Promise<void> {
  const query = req.query as unknown as {
    status?: string;
    page: number;
    limit: number;
  };
  const campaignIds = await Campaign.find({ userId: req.userId }).distinct(
    "_id",
  );
  const filter = {
    campaignId: { $in: campaignIds },
    ...(query.status ? { status: query.status } : {}),
  };
  const [items, total] = await Promise.all([
    SendJob.find(filter)
      .sort({ dueAt: 1 })
      .skip((query.page - 1) * query.limit)
      .limit(query.limit),
    SendJob.countDocuments(filter),
  ]);
  res.json({
    success: true,
    data: { items, page: query.page, limit: query.limit, total },
  });
}

export async function deleteJobController(
  req: Request,
  res: Response,
): Promise<void> {
  const data = await deleteJob(req.userId as string, String(req.params.id));
  res.json({ success: true, data });
}

export async function cancelJobController(
  req: Request,
  res: Response,
): Promise<void> {
  const data = await cancelJob(req.userId as string, String(req.params.id));
  res.json({ success: true, data });
}

export async function cleanupJobsController(
  req: Request,
  res: Response,
): Promise<void> {
  const data = await cleanupJobs(req.userId as string, req.body);
  res.json({ success: true, data });
}
