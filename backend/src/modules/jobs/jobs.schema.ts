import { z } from "zod";
import { JOB_CLEANUP, STATUS } from "../../config/constants.js";
import { env } from "../../config/env.js";

const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, "Invalid object id");

export const jobQuerySchema = z.object({
  status: z.enum(Object.values(STATUS.job) as [string, ...string[]]).optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(25),
});

export const jobIdSchema = z.object({ id: objectIdSchema });

export const cleanupJobsSchema = z.object({
  statuses: z
    .array(z.enum(JOB_CLEANUP.deletableStatuses))
    .min(1)
    .transform((statuses) => [...new Set(statuses)]),
  olderThanMinutes: z.coerce
    .number()
    .int()
    .min(JOB_CLEANUP.minimumOlderThanMinutes)
    .default(env.CLEANUP_DEFAULT_OLDER_THAN_MINUTES),
  campaignId: objectIdSchema.optional(),
  dryRun: z.boolean().default(false),
});
