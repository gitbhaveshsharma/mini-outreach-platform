import { app } from "./app.js";
import { connectDatabase } from "./db/connect.js";
import { ensureIndexes } from "./db/indexes.js";
import { env } from "./config/env.js";
import { logger } from "./utils/logger.js";
await connectDatabase();
await ensureIndexes();
const server = app.listen(env.PORT, () =>
  logger.info({ port: env.PORT }, "API listening"),
);
const shutdown = () => {
  server.close(() => {
    void (async () => {
      await (await import("mongoose")).default.disconnect();
      process.exit(0);
    })();
  });
};
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
