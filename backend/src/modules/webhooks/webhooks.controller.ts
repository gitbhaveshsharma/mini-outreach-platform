import type { Request, Response } from "express";
import { HTTP } from "../../config/constants.js";
import { processWebhook } from "./webhooks.service.js";
import { logger } from "../../utils/logger.js";
export function challengeController(req: Request, res: Response): void {
  res.status(HTTP.ok).type("text/plain").send(req.query.challenge);
}
export async function webhookController(
  req: Request,
  res: Response,
): Promise<void> {
  logger.info(
    { webhookEventId: req.body.id, webhookType: req.body.type },
    "Nylas webhook received",
  );
  await processWebhook(req.body);
  logger.info(
    { webhookEventId: req.body.id, webhookType: req.body.type },
    "Nylas webhook handled",
  );
  res.status(HTTP.ok).json({ success: true, data: { received: true } });
}
