import "dotenv/config";
import { z } from "zod";
import { DEFAULTS, JOB_CLEANUP } from "./constants.js";

const booleanValue = (defaultValue: "true" | "false") =>
  z
    .enum(["true", "false"])
    .default(defaultValue)
    .transform((value) => value === "true");
const schema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  API_BASE_PATH: z.string().default("/api"),
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  JWT_EXPIRES_IN: z.string().default("8h"),
  COOKIE_NAME: z.string().default("outreach_session"),
  COOKIE_MAX_AGE_MS: z.coerce.number().int().positive().default(28_800_000),
  COOKIE_SECURE: booleanValue("false"),
  COOKIE_SAME_SITE: z.enum(["lax", "strict", "none"]).default("lax"),
  ALLOWED_ORIGIN: z.string().url(),
  APP_URL: z.string().url(),
  FRONTEND_URL: z.string().url(),
  OPERATOR_EMAIL: z.string().email().optional(),
  OPERATOR_PASSWORD: z.string().min(1).optional(),
  NYLAS_API_KEY: z.string().default(""),
  NYLAS_CLIENT_ID: z.string().default(""),
  NYLAS_CLIENT_SECRET: z.string().default(""),
  NYLAS_API_URI: z.string().url().default("https://api.us.nylas.com"),
  NYLAS_REGION: z.string().default("us"),
  NYLAS_REDIRECT_URI: z.string().url(),
  NYLAS_WEBHOOK_SECRET: z.string().default(""),
  WEBHOOK_CAPTURE_DIR: z.string().default(""),
  NYLAS_TIMEOUT_MS: z.coerce.number().int().positive().default(10_000),
  UPLOAD_MAX_BYTES: z.coerce.number().int().positive().default(2_097_152),
  LOGIN_RATE_LIMIT: z.coerce.number().int().positive().default(10),
  LOGIN_RATE_WINDOW_MS: z.coerce.number().int().positive().default(900_000),
  WORKER_POLL_MS: z.coerce.number().int().positive().default(3000),
  WORKER_BATCH_SIZE: z.coerce.number().int().positive().default(5),
  WORKER_LOCK_TIMEOUT_MS: z.coerce.number().int().positive().default(300_000),
  WORKER_ID: z.string().default("worker-1"),
  MAX_SEND_ATTEMPTS: z.coerce.number().int().positive().default(3),
  DAILY_SEND_LIMIT: z.coerce.number().int().positive().default(20),
  CLEANUP_DEFAULT_OLDER_THAN_MINUTES: z.coerce
    .number()
    .int()
    .min(JOB_CLEANUP.minimumOlderThanMinutes)
    .default(DEFAULTS.cleanupDefaultOlderThanMinutes),
  DAY_BOUNDARY_TIMEZONE: z
    .string()
    .refine((timezone) => {
      try {
        new Intl.DateTimeFormat("en-US", { timeZone: timezone });
        return true;
      } catch {
        return false;
      }
    }, "Must be a valid IANA timezone")
    .default("UTC"),
  DRY_RUN: booleanValue("true"),
  OPENAI_API_KEY: z.string().default(""),
  OPENAI_MODEL: z.string().default("gpt-4o-mini"),
});
export const env = schema.parse(process.env);
