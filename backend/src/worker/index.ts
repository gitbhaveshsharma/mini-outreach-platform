import { connectDatabase } from "../db/connect.js";
import { ensureIndexes } from "../db/indexes.js";
import { claimJob, recoverStaleLocks } from "./claimJob.js";
import { processJob } from "./processJob.js";
import { reconcileStaleJobs } from "./reconcile.js";
import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";
await connectDatabase();
await ensureIndexes();
let running = true;
process.on("SIGTERM", () => {
  running = false;
});
process.on("SIGINT", () => {
  running = false;
});
while (running) {
  try {
    await recoverStaleLocks(); // check for locked job and release if time is exceeded
    await reconcileStaleJobs(); // check for job in pending state and retry it if time is exceeded
    for (let index = 0; index < env.WORKER_BATCH_SIZE; index += 1) {
      const job = await claimJob(); // get a job from the queue
      if (!job) break;
      await processJob(job); // process the job
    }
  } catch (error) {
    logger.error({ error }, "Worker iteration failed");
  }
  await new Promise((resolve) => setTimeout(resolve, env.WORKER_POLL_MS));
}
await (await import("mongoose")).default.disconnect();
logger.info("Worker stopped");
