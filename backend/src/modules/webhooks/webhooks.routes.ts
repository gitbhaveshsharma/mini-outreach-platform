import { Router } from "express";
import { asyncHandler } from "../../utils/asyncHandler.js";
import { validate } from "../../middleware/validate.js";
import { challengeQuery, webhookBody } from "./webhooks.schema.js";
import {
  challengeController,
  webhookController,
} from "./webhooks.controller.js";
import { verifyWebhookRequest } from "./verifySignature.middleware.js";
import { captureWebhookRequest } from "./webhookCapture.js";
export const webhooksRoutes = Router();
webhooksRoutes.get(
  "/nylas",
  validate("query", challengeQuery),
  challengeController,
);
webhooksRoutes.post(
  "/nylas",
  verifyWebhookRequest,
  captureWebhookRequest,
  validate("body", webhookBody),
  asyncHandler(webhookController),
);
