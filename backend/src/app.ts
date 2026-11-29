import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import { pinoHttp } from "pino-http";
import { env } from "./config/env.js";
import { AppError } from "./utils/AppError.js";
import { ERROR_CODE, HTTP, PUBLIC_PATH } from "./config/constants.js";
import { logger } from "./utils/logger.js";
import { errorHandler } from "./middleware/errorHandler.js";
import { captureRawBody } from "./middleware/rawBody.js";
import { requireAuth } from "./middleware/auth.js";
import { loginRateLimit } from "./middleware/rateLimit.js";
import { authRoutes } from "./modules/auth/auth.routes.js";
import { campaignsRoutes } from "./modules/campaigns/campaigns.routes.js";
import { prospectsRoutes } from "./modules/prospects/prospects.routes.js";
import { mailboxesRoutes } from "./modules/mailboxes/mailboxes.routes.js";
import { oauthCallback } from "./modules/mailboxes/mailboxes.controller.js";
import { oauthQuerySchema } from "./modules/mailboxes/mailboxes.schema.js";
import { validate } from "./middleware/validate.js";
import { repliesRoutes } from "./modules/replies/replies.routes.js";
import { dashboardRoutes } from "./modules/dashboard/dashboard.routes.js";
import { jobsRoutes } from "./modules/jobs/jobs.routes.js";
import { webhooksRoutes } from "./modules/webhooks/webhooks.routes.js";
import { healthRoutes } from "./modules/health/health.routes.js";
export const app = express();
app.use(pinoHttp({ logger }));
app.use(cors({ origin: env.ALLOWED_ORIGIN, credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: env.UPLOAD_MAX_BYTES, verify: captureRawBody }));
const base = env.API_BASE_PATH;
app.use(PUBLIC_PATH.health, healthRoutes);
app.use(`${base}${PUBLIC_PATH.health}`, healthRoutes);
app.use(`${base}/webhooks`, webhooksRoutes);
app.use(`${base}/auth/login`, loginRateLimit);
app.use(`${base}/auth`, authRoutes);
app.get(
  `${base}/mailboxes/nylas/callback`,
  validate("query", oauthQuerySchema),
  oauthCallback,
);
app.use(`${base}/campaigns`, requireAuth, campaignsRoutes);
app.use(`${base}/prospects`, requireAuth, prospectsRoutes);
app.use(`${base}/mailboxes`, requireAuth, mailboxesRoutes);
app.use(`${base}/replies`, requireAuth, repliesRoutes);
app.use(`${base}/dashboard`, requireAuth, dashboardRoutes);
app.use(`${base}/jobs`, requireAuth, jobsRoutes);
app.use((_req, _res, next) =>
  next(new AppError(HTTP.notFound, ERROR_CODE.notFound, "Route not found")),
);
app.use(errorHandler);
