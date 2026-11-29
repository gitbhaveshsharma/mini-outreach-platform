import pino from "pino";
import { env } from "../config/env.js";
import { NYLAS } from "../config/constants.js";
export const logger = pino({
  level: env.NODE_ENV === "development" ? "debug" : "info",
  redact: {
    paths: [
      "req.headers.authorization",
      "req.headers.cookie",
      `req.headers.${NYLAS.signatureHeader}`,
      "password",
      "token",
      "apiKey",
      "NYLAS_API_KEY",
    ],
    censor: "[REDACTED]",
  },
});
