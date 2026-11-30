import { SendJob } from "../models/index.js";
import { STATUS } from "../config/constants.js";
import { env } from "../config/env.js";
export async function recoverStaleLocks(): Promise<void> {
  const staleAt = new Date(Date.now() - env.WORKER_LOCK_TIMEOUT_MS);
  await SendJob.updateMany(
    { status: STATUS.job.processing, lockedAt: { $lt: staleAt } },
    {
      status: STATUS.job.needsReview,
      lastError: "Worker stopped during send; reconcile before retry",
      lockedAt: null,
      lockedBy: null,
    },
  );
}
export async function claimJob(): Promise<InstanceType<typeof SendJob> | null> {
  return SendJob.findOneAndUpdate(
    { status: STATUS.job.queued, dueAt: { $lte: new Date() } },
    {
      $set: {
        status: STATUS.job.processing,
        lockedAt: new Date(),
        lockedBy: env.WORKER_ID,
      },
      $inc: { attempts: 1 },
    },
    { sort: { dueAt: 1 }, new: true }, // get the oldest job first (if dueAt is same for multiple) return new updated job
  );
}
