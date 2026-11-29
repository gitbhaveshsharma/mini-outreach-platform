import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { validate } from "../../middleware/validate.js";
import {
  createCampaignSchema,
  updateCampaignSchema,
  campaignIdSchema,
} from "./campaigns.schema.js";
import {
  createController,
  listController,
  getController,
  updateController,
  activateController,
} from "./campaigns.controller.js";
export const campaignsRoutes = Router();
campaignsRoutes.post(
  "/",
  validate("body", createCampaignSchema),
  asyncHandler(createController),
);
campaignsRoutes.get("/", asyncHandler(listController));
campaignsRoutes.get(
  "/:id",
  validate("params", campaignIdSchema),
  asyncHandler(getController),
);
campaignsRoutes.patch(
  "/:id",
  validate("params", campaignIdSchema),
  validate("body", updateCampaignSchema),
  asyncHandler(updateController),
);
campaignsRoutes.post(
  "/:id/activate",
  validate("params", campaignIdSchema),
  asyncHandler(activateController),
);
