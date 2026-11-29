import rateLimit from "express-rate-limit";
import { env } from "../config/env.js";
export const loginRateLimit = rateLimit({
  windowMs: env.LOGIN_RATE_WINDOW_MS,
  limit: env.LOGIN_RATE_LIMIT,
  standardHeaders: true,
  legacyHeaders: false,
});
