import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { WEBHOOK_CAPTURE } from "../../config/constants.js";
import { env } from "../../config/env.js";
import { logger } from "../../utils/logger.js";
import type { RequestHandler } from "express";

export async function captureWebhookPayload(
  rawBody: Buffer,
  eventId: string,
): Promise<void> {
  if (!env.WEBHOOK_CAPTURE_DIR) return;
  const safeEventId = eventId.replace(
    WEBHOOK_CAPTURE.eventIdFilenamePattern,
    WEBHOOK_CAPTURE.eventIdFilenameReplacement,
  );
  const filename = `${Date.now()}-${safeEventId}${WEBHOOK_CAPTURE.fileExtension}`;
  await mkdir(env.WEBHOOK_CAPTURE_DIR, { recursive: true });
  await writeFile(join(env.WEBHOOK_CAPTURE_DIR, filename), rawBody);
  logger.info({ webhookEventId: eventId }, WEBHOOK_CAPTURE.capturedLogMessage);
}

export const captureWebhookRequest: RequestHandler = (req, _res, next) => {
  const rawBody = (req as typeof req & { rawBody?: Buffer }).rawBody;
  if (!rawBody) return next();
  const eventId =
    typeof req.body?.id === "string"
      ? req.body.id
      : WEBHOOK_CAPTURE.unknownEventId;
  void captureWebhookPayload(rawBody, eventId).then(() => next(), next);
};
