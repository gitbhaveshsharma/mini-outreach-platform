process.env.NODE_ENV = "test";
process.env.DRY_RUN = "true";
process.env.WEBHOOK_CAPTURE_DIR = "";
process.env.MONGODB_URI ??= "mongodb://127.0.0.1:27017/outreach_test";
process.env.JWT_SECRET ??=
  "test-secret-value-with-more-than-thirty-two-characters";
process.env.ALLOWED_ORIGIN ??= "http://localhost:3000";
process.env.APP_URL ??= "http://localhost:4000";
process.env.FRONTEND_URL ??= "http://localhost:3000";
process.env.NYLAS_REDIRECT_URI ??=
  "http://localhost:4000/api/mailboxes/nylas/callback";
process.env.NYLAS_WEBHOOK_SECRET ??= "test-webhook-secret";
