import { Campaign, SendJob } from "../../models/index.js";
import {
  ERROR_CODE,
  HTTP,
  JOB_CLEANUP,
  STATUS,
  TIME,
} from "../../config/constants.js";
import { AppError } from "../../utils/AppError.js";
import { logger } from "../../utils/logger.js";

type CleanupInput = {
  statuses: Array<(typeof JOB_CLEANUP.deletableStatuses)[number]>;
  olderThanMinutes: number;
  campaignId?: string;
  dryRun: boolean;
};

const ownedCampaignIds = async (userId: string, campaignId?: string) => {
  const filter = { userId, ...(campaignId ? { _id: campaignId } : {}) };
  const campaignIds = await Campaign.find(filter).distinct("_id");
  if (campaignId && campaignIds.length === 0)
    throw new AppError(
      HTTP.notFound,
      ERROR_CODE.notFound,
      JOB_CLEANUP.campaignNotFoundMessage,
    );
  return campaignIds;
};

const ownedJob = async (userId: string, jobId: string) => {
  const campaignIds = await ownedCampaignIds(userId);
  const job = await SendJob.findOne({
    _id: jobId,
    campaignId: { $in: campaignIds },
  });
  if (!job)
    throw new AppError(
      HTTP.notFound,
      ERROR_CODE.notFound,
      JOB_CLEANUP.notFoundMessage,
    );
  return { job, campaignIds };
};

export async function deleteJob(userId: string, jobId: string) {
  const { job, campaignIds } = await ownedJob(userId, jobId);
  if (!JOB_CLEANUP.deletableStatuses.includes(job.status as never))
    throw new AppError(
      HTTP.conflict,
      ERROR_CODE.jobDeletionNotAllowed,
      JOB_CLEANUP.deleteNotAllowedMessage,
    );
  await SendJob.deleteOne({
    _id: job._id,
    campaignId: { $in: campaignIds },
    status: { $in: JOB_CLEANUP.deletableStatuses },
  });
  logger.info(
    { userId, jobId, status: job.status },
    JOB_CLEANUP.deleteLogMessage,
  );
  return { deleted: true };
}

export async function cancelJob(userId: string, jobId: string) {
  const campaignIds = await ownedCampaignIds(userId);
  const job = await SendJob.findOneAndUpdate(
    {
      _id: jobId,
      campaignId: { $in: campaignIds },
      status: STATUS.job.queued,
    },
    {
      status: STATUS.job.cancelled,
      lastError: JOB_CLEANUP.manualCancellationMessage,
    },
    { new: true },
  );
  if (job) {
    logger.info({ userId, jobId }, JOB_CLEANUP.cancelLogMessage);
    return { cancelled: true };
  }
  const existing = await SendJob.findOne({
    _id: jobId,
    campaignId: { $in: campaignIds },
  });
  if (!existing)
    throw new AppError(
      HTTP.notFound,
      ERROR_CODE.notFound,
      JOB_CLEANUP.notFoundMessage,
    );
  throw new AppError(
    HTTP.conflict,
    ERROR_CODE.jobCancellationNotAllowed,
    JOB_CLEANUP.cancelNotAllowedMessage,
  );
}

export async function cleanupJobs(userId: string, input: CleanupInput) {
  const campaignIds = await ownedCampaignIds(userId, input.campaignId);
  const filter = {
    campaignId: { $in: campaignIds },
    status: { $in: input.statuses },
    createdAt: {
      $lt: new Date(Date.now() - input.olderThanMinutes * TIME.minuteMs),
    },
  };
  const matched = await SendJob.countDocuments(filter);
  if (input.dryRun) {
    logger.info(
      { userId, matched, filters: input },
      JOB_CLEANUP.previewLogMessage,
    );
    return { matched };
  }
  const result = await SendJob.deleteMany(filter);
  logger.info(
    { userId, deleted: result.deletedCount, filters: input },
    JOB_CLEANUP.completeLogMessage,
  );
  return { deleted: result.deletedCount };
}
