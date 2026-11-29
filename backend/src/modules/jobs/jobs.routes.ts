import { Router } from "express";
import { validate } from "../../middleware/validate.js";
import { asyncHandler } from "../../utils/asyncHandler.js";
import {
  cleanupJobsSchema,
  jobIdSchema,
  jobQuerySchema,
} from "./jobs.schema.js";
import {
  cancelJobController,
  cleanupJobsController,
  deleteJobController,
  listJobs,
} from "./jobs.controller.js";
export const jobsRoutes = Router();
jobsRoutes.get("/", validate("query", jobQuerySchema), asyncHandler(listJobs));
jobsRoutes.delete(
  "/:id",
  validate("params", jobIdSchema),
  asyncHandler(deleteJobController),
);
jobsRoutes.post(
  "/:id/cancel",
  validate("params", jobIdSchema),
  asyncHandler(cancelJobController),
);
jobsRoutes.post(
  "/cleanup",
  validate("body", cleanupJobsSchema),
  asyncHandler(cleanupJobsController),
);
