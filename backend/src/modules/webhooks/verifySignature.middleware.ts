import type { RequestHandler } from "express";
import { env } from "../../config/env.js";
import { ERROR_CODE, HTTP } from "../../config/constants.js";
import { verifyWebhookSignature } from "../../integrations/nylas/webhookSignature.js";
import { AppError } from "../../utils/AppError.js";
import { logger } from "../../utils/logger.js";
export const verifyWebhookRequest: RequestHandler = (req, _res, next) => {
  const raw = (req as typeof req & { rawBody?: Buffer }).rawBody;
  if (
    !raw ||
    !verifyWebhookSignature(
      raw,
      req.header("x-nylas-signature"),
      env.NYLAS_WEBHOOK_SECRET,
    )
  ) {
    logger.warn(
      {
        hasRawBody: Boolean(raw),
        hasSignature: Boolean(req.header("x-nylas-signature")),
        webhookSecretConfigured: Boolean(env.NYLAS_WEBHOOK_SECRET),
      },
      "Nylas webhook rejected: invalid signature",
    );
    return next(
      new AppError(
        HTTP.unauthorized,
        ERROR_CODE.unauthorized,
        "Invalid webhook signature",
      ),
    );
  }
  next();
};
