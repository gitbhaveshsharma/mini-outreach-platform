import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import request from "supertest";
import jwt from "jsonwebtoken";
import { createHmac } from "node:crypto";

describe("database-backed worker and webhook behavior", () => {
  let database: MongoMemoryServer;
  let models: typeof import("../../src/models/index.js");
  let claimJob: typeof import("../../src/worker/claimJob.js").claimJob;
  let processWebhook: typeof import("../../src/modules/webhooks/webhooks.service.js").processWebhook;
  let processJob: typeof import("../../src/worker/processJob.js").processJob;
  let reserveQuota: typeof import("../../src/worker/quota.js").reserveQuota;
  let importCsv: typeof import("../../src/modules/prospects/prospects.service.js").importCsv;
  let listCampaigns: typeof import("../../src/modules/campaigns/campaigns.controller.js").listController;
  let app: typeof import("../../src/app.js").app;
  let dailyLimit: number;
  let cookieName: string;
  let jwtSecret: string;
  let webhookSecret: string;

  beforeAll(async () => {
    database = await MongoMemoryServer.create();
    await mongoose.connect(database.getUri());
    models = await import("../../src/models/index.js");
    ({ claimJob } = await import("../../src/worker/claimJob.js"));
    ({ processWebhook } =
      await import("../../src/modules/webhooks/webhooks.service.js"));
    ({ processJob } = await import("../../src/worker/processJob.js"));
    ({ reserveQuota } = await import("../../src/worker/quota.js"));
    ({ importCsv } =
      await import("../../src/modules/prospects/prospects.service.js"));
    ({ listController: listCampaigns } =
      await import("../../src/modules/campaigns/campaigns.controller.js"));
    ({ app } = await import("../../src/app.js"));
    ({
      env: {
        DAILY_SEND_LIMIT: dailyLimit,
        COOKIE_NAME: cookieName,
        JWT_SECRET: jwtSecret,
        NYLAS_WEBHOOK_SECRET: webhookSecret,
      },
    } = await import("../../src/config/env.js"));
    await Promise.all([
      models.Campaign.createIndexes(),
      models.Mailbox.createIndexes(),
      models.Prospect.createIndexes(),
      models.SendJob.createIndexes(),
      models.Reply.createIndexes(),
      models.WebhookEvent.createIndexes(),
    ]);
  });

  beforeEach(async () => {
    await Promise.all(
      Object.values(models).map((model) => model.deleteMany({})),
    );
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await database.stop();
  });

  const authenticatedCookie = (userId: mongoose.Types.ObjectId) =>
    `${cookieName}=${jwt.sign({ sub: String(userId) }, jwtSecret)}`;

  const createJobFixture = async (status: string) => {
    const ownerId = new mongoose.Types.ObjectId();
    const mailbox = await models.Mailbox.create({
      userId: ownerId,
      email: `${String(ownerId)}@example.com`,
      nylasGrantId: `grant-${String(ownerId)}`,
      provider: "google",
      status: "connected",
    });
    const campaign = await models.Campaign.create({
      userId: ownerId,
      name: "Job cleanup",
      mailboxId: mailbox._id,
      status: "active",
      steps: [{ order: 1, subject: "Hi", body: "Hello", delayMinutes: 0 }],
    });
    const prospect = await models.Prospect.create({
      campaignId: campaign._id,
      firstName: "Ada",
      lastName: "Lovelace",
      email: `${String(ownerId)}@prospect.example.com`,
      company: "Engine",
      title: "Analyst",
      status: "in_sequence",
    });
    const job = await models.SendJob.create({
      campaignId: campaign._id,
      prospectId: prospect._id,
      mailboxId: mailbox._id,
      stepOrder: 1,
      status,
      dueAt: new Date(),
      maxAttempts: 3,
    });
    return { ownerId, mailbox, campaign, prospect, job };
  };

  it("allows exactly one concurrent worker to claim a queued job", async () => {
    const ownerId = new mongoose.Types.ObjectId();
    const mailbox = await models.Mailbox.create({
      userId: ownerId,
      email: "owner@example.com",
      nylasGrantId: "grant-one",
      provider: "google",
      status: "connected",
    });
    const campaign = await models.Campaign.create({
      userId: ownerId,
      name: "Test",
      mailboxId: mailbox._id,
      status: "active",
      steps: [{ order: 1, subject: "Hi", body: "Hello", delayMinutes: 0 }],
    });
    const prospect = await models.Prospect.create({
      campaignId: campaign._id,
      firstName: "Ada",
      lastName: "Lovelace",
      email: "ada@example.com",
      company: "Engine",
      title: "Analyst",
      status: "in_sequence",
    });
    await models.SendJob.create({
      campaignId: campaign._id,
      prospectId: prospect._id,
      mailboxId: mailbox._id,
      stepOrder: 1,
      status: "queued",
      dueAt: new Date(Date.now() - 1_000),
      maxAttempts: 3,
    });
    const claimed = await Promise.all(
      Array.from({ length: 10 }, () => claimJob()),
    );
    expect(claimed.filter(Boolean)).toHaveLength(1);
  });

  it("deletes a disconnected mailbox and only prepares reconnect for a disconnected mailbox", async () => {
    const ownerId = new mongoose.Types.ObjectId();
    const disconnected = await models.Mailbox.create({
      userId: ownerId,
      email: "disconnected@example.com",
      nylasGrantId: "grant-disconnected",
      provider: "google",
      status: "disconnected",
    });
    const connected = await models.Mailbox.create({
      userId: ownerId,
      email: "connected@example.com",
      nylasGrantId: "grant-connected",
      provider: "google",
      status: "connected",
    });
    const cookie = authenticatedCookie(ownerId);

    const reconnect = await request(app)
      .get(`/api/mailboxes/connect?mailboxId=${disconnected._id}`)
      .set("Cookie", cookie);
    expect(reconnect.status).toBe(200);
    expect(reconnect.body.data.url).toContain("state=");

    const deniedReconnect = await request(app)
      .get(`/api/mailboxes/connect?mailboxId=${connected._id}`)
      .set("Cookie", cookie);
    expect(deniedReconnect.status).toBe(409);
    expect(deniedReconnect.body.error.code).toBe(
      "MAILBOX_RECONNECT_NOT_ALLOWED",
    );

    const deletion = await request(app)
      .delete(`/api/mailboxes/${disconnected._id}`)
      .set("Cookie", cookie);
    expect(deletion.status).toBe(200);
    expect(deletion.body.data).toEqual({ deleted: true });
    expect(await models.Mailbox.exists({ _id: disconnected._id })).toBeNull();
  });

  it("serves the database health check at both public paths", async () => {
    const [publicHealth, apiHealth] = await Promise.all([
      request(app).get("/health"),
      request(app).get("/api/health"),
    ]);
    expect(publicHealth.status).toBe(200);
    expect(publicHealth.body).toEqual({
      success: true,
      data: { database: "connected" },
    });
    expect(apiHealth.body).toEqual(publicHealth.body);
  });

  it("stores one reply and cancels queued follow-ups for duplicate webhooks", async () => {
    const ownerId = new mongoose.Types.ObjectId();
    const mailbox = await models.Mailbox.create({
      userId: ownerId,
      email: "owner@example.com",
      nylasGrantId: "grant-two",
      provider: "google",
      status: "connected",
    });
    const campaign = await models.Campaign.create({
      userId: ownerId,
      name: "Test",
      mailboxId: mailbox._id,
      status: "active",
      steps: [
        { order: 1, subject: "Hi", body: "Hello", delayMinutes: 0 },
        { order: 2, subject: "Follow-up", body: "Again", delayMinutes: 5 },
      ],
    });
    const prospect = await models.Prospect.create({
      campaignId: campaign._id,
      firstName: "Ada",
      lastName: "Lovelace",
      email: "ada@example.com",
      company: "Engine",
      title: "Analyst",
      status: "in_sequence",
    });
    await models.SendJob.create([
      {
        campaignId: campaign._id,
        prospectId: prospect._id,
        mailboxId: mailbox._id,
        stepOrder: 1,
        status: "sent",
        dueAt: new Date(),
        maxAttempts: 3,
        providerMessageId: "outbound-1",
        providerThreadId: "thread-one",
      },
      {
        campaignId: campaign._id,
        prospectId: prospect._id,
        mailboxId: mailbox._id,
        stepOrder: 2,
        status: "queued",
        dueAt: new Date(Date.now() + 60_000),
        maxAttempts: 3,
      },
    ]);
    const event = {
      id: "event-one",
      type: "message.created",
      data: {
        object: {
          id: "inbound-one",
          thread_id: "thread-one",
          grant_id: "grant-two",
          subject: "Re: Hi",
          from: [{ email: "ada@example.com" }],
          to: [{ email: "owner@example.com" }],
          body: "Sounds good, let us talk this week.",
        },
      },
    };
    await processWebhook(event);
    await processWebhook(event);
    expect(
      await models.Reply.countDocuments({ providerMessageId: "inbound-one" }),
    ).toBe(1);
    expect((await models.Prospect.findById(prospect._id))?.status).toBe(
      "replied",
    );
    expect(
      (await models.SendJob.findOne({ prospectId: prospect._id, stepOrder: 2 }))
        ?.status,
    ).toBe("cancelled");
  });

  it("stores stripped reply text and is idempotent for repeated signed deliveries", async () => {
    const ownerId = new mongoose.Types.ObjectId();
    const mailbox = await models.Mailbox.create({
      userId: ownerId,
      email: "owner@example.com",
      nylasGrantId: "grant-signed-replay",
      provider: "google",
      status: "connected",
    });
    const campaign = await models.Campaign.create({
      userId: ownerId,
      name: "Signed replay",
      mailboxId: mailbox._id,
      status: "active",
      steps: [
        { order: 1, subject: "Hi", body: "Hello", delayMinutes: 0 },
        { order: 2, subject: "Follow-up", body: "Again", delayMinutes: 5 },
      ],
    });
    const prospect = await models.Prospect.create({
      campaignId: campaign._id,
      firstName: "Ada",
      lastName: "Lovelace",
      email: "ada@example.com",
      company: "Engine",
      title: "Analyst",
      status: "in_sequence",
    });
    await models.SendJob.create([
      {
        campaignId: campaign._id,
        prospectId: prospect._id,
        mailboxId: mailbox._id,
        stepOrder: 1,
        status: "sent",
        dueAt: new Date(),
        maxAttempts: 3,
        providerMessageId: "outbound-signed",
        providerThreadId: "thread-signed",
      },
      {
        campaignId: campaign._id,
        prospectId: prospect._id,
        mailboxId: mailbox._id,
        stepOrder: 2,
        status: "queued",
        dueAt: new Date(),
        maxAttempts: 3,
      },
    ]);
    const payload = JSON.stringify({
      id: "event-signed-replay",
      type: "message.created",
      data: {
        object: {
          id: "inbound-signed-replay",
          thread_id: "thread-signed",
          grant_id: "grant-signed-replay",
          from: [{ email: "ada@example.com" }],
          to: [{ email: "owner@example.com" }],
          body: "Thanks for the update.\n\nOn Sun, 29 Nov 2026, Mentor wrote:\nAre you interested? Reply unsubscribe to stop.",
        },
      },
    });
    const signature = createHmac("sha256", webhookSecret)
      .update(payload)
      .digest("hex");
    const deliver = () =>
      request(app)
        .post("/api/webhooks/nylas")
        .set("Content-Type", "application/json")
        .set("x-nylas-signature", signature)
        .send(payload);

    const first = await deliver();
    expect(first.status).toBe(200);
    const afterFirst = {
      replies: await models.Reply.countDocuments({
        providerMessageId: "inbound-signed-replay",
      }),
      events: await models.WebhookEvent.countDocuments({
        providerEventId: "event-signed-replay",
      }),
      queued: await models.SendJob.countDocuments({
        prospectId: prospect._id,
        status: "queued",
      }),
      cancelled: await models.SendJob.countDocuments({
        prospectId: prospect._id,
        status: "cancelled",
      }),
    };
    const reply = await models.Reply.findOne({
      providerMessageId: "inbound-signed-replay",
    });
    expect(reply?.strippedBody).toBe("Thanks for the update.");
    expect(reply?.snippet).toBe("Thanks for the update.");
    expect(reply?.classification).toBe("OTHER");

    const repeated = await Promise.all([deliver(), deliver()]);
    expect(repeated.map((response) => response.status)).toEqual([200, 200]);
    const afterRepeated = {
      replies: await models.Reply.countDocuments({
        providerMessageId: "inbound-signed-replay",
      }),
      events: await models.WebhookEvent.countDocuments({
        providerEventId: "event-signed-replay",
      }),
      queued: await models.SendJob.countDocuments({
        prospectId: prospect._id,
        status: "queued",
      }),
      cancelled: await models.SendJob.countDocuments({
        prospectId: prospect._id,
        status: "cancelled",
      }),
    };
    expect(afterFirst).toEqual({
      replies: 1,
      events: 1,
      queued: 0,
      cancelled: 1,
    });
    expect(afterRepeated).toEqual(afterFirst);
  });

  it("deletes a failed job for its owner", async () => {
    const { ownerId, job } = await createJobFixture("failed");
    const response = await request(app)
      .delete(`/api/jobs/${job._id}`)
      .set("Cookie", authenticatedCookie(ownerId));
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({ deleted: true });
    expect(await models.SendJob.exists({ _id: job._id })).toBeNull();
  });

  it("refuses deletion of sent, queued, and processing jobs", async () => {
    for (const status of ["sent", "queued", "processing"]) {
      const { ownerId, job } = await createJobFixture(status);
      const response = await request(app)
        .delete(`/api/jobs/${job._id}`)
        .set("Cookie", authenticatedCookie(ownerId));
      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe("JOB_DELETION_NOT_ALLOWED");
      expect(await models.SendJob.exists({ _id: job._id })).not.toBeNull();
    }
  });

  it("cancels a queued job atomically", async () => {
    const { ownerId, job } = await createJobFixture("queued");
    const response = await request(app)
      .post(`/api/jobs/${job._id}/cancel`)
      .set("Cookie", authenticatedCookie(ownerId));
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({ cancelled: true });
    const cancelled = await models.SendJob.findById(job._id);
    expect(cancelled?.status).toBe("cancelled");
    expect(cancelled?.lastError).toBe("Cancelled manually");
  });

  it("refuses cancellation of processing and sent jobs", async () => {
    for (const status of ["processing", "sent"]) {
      const { ownerId, job } = await createJobFixture(status);
      const response = await request(app)
        .post(`/api/jobs/${job._id}/cancel`)
        .set("Cookie", authenticatedCookie(ownerId));
      expect(response.status).toBe(409);
      expect(response.body.error.code).toBe("JOB_CANCELLATION_NOT_ALLOWED");
      expect((await models.SendJob.findById(job._id))?.status).toBe(status);
    }
  });

  it("previews cleanup without deleting jobs", async () => {
    const { ownerId, job } = await createJobFixture("failed");
    const response = await request(app)
      .post("/api/jobs/cleanup")
      .set("Cookie", authenticatedCookie(ownerId))
      .send({ statuses: ["failed"], olderThanMinutes: 0, dryRun: true });
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({ matched: 1 });
    expect(await models.SendJob.exists({ _id: job._id })).not.toBeNull();
  });

  it("cleans up only the requested failed and cancelled jobs", async () => {
    const {
      ownerId,
      campaign,
      mailbox,
      job: failedJob,
    } = await createJobFixture("failed");
    const createJob = async (status: string, stepOrder: number) => {
      const prospect = await models.Prospect.create({
        campaignId: campaign._id,
        firstName: `Prospect${stepOrder}`,
        lastName: "Test",
        email: `prospect${stepOrder}@example.com`,
        company: "Engine",
        title: "Analyst",
        status: "in_sequence",
      });
      return models.SendJob.create({
        campaignId: campaign._id,
        prospectId: prospect._id,
        mailboxId: mailbox._id,
        stepOrder,
        status,
        dueAt: new Date(),
        maxAttempts: 3,
      });
    };
    const cancelledJob = await createJob("cancelled", 2);
    const queuedJob = await createJob("queued", 3);
    const recentFailedJob = await createJob("failed", 4);
    const oldDate = new Date(Date.now() - 120 * 60_000);
    await models.SendJob.collection.updateMany(
      { _id: { $in: [failedJob._id, cancelledJob._id, queuedJob._id] } },
      { $set: { createdAt: oldDate } },
    );

    const response = await request(app)
      .post("/api/jobs/cleanup")
      .set("Cookie", authenticatedCookie(ownerId))
      .send({
        statuses: ["failed", "cancelled"],
        olderThanMinutes: 60,
        campaignId: String(campaign._id),
      });
    expect(response.status).toBe(200);
    expect(response.body.data).toEqual({ deleted: 2 });
    expect(await models.SendJob.exists({ _id: failedJob._id })).toBeNull();
    expect(await models.SendJob.exists({ _id: cancelledJob._id })).toBeNull();
    expect(await models.SendJob.exists({ _id: queuedJob._id })).not.toBeNull();
    expect(
      await models.SendJob.exists({ _id: recentFailedJob._id }),
    ).not.toBeNull();
  });

  it("rejects unauthenticated job cleanup actions", async () => {
    const { job } = await createJobFixture("failed");
    const [deletion, cancellation, cleanup] = await Promise.all([
      request(app).delete(`/api/jobs/${job._id}`),
      request(app).post(`/api/jobs/${job._id}/cancel`),
      request(app)
        .post("/api/jobs/cleanup")
        .send({ statuses: ["failed"] }),
    ]);
    expect([deletion.status, cancellation.status, cleanup.status]).toEqual([
      401, 401, 401,
    ]);
  });

  it("stores a referenced reply for a completed campaign without changing other prospects", async () => {
    const ownerId = new mongoose.Types.ObjectId();
    const mailbox = await models.Mailbox.create({
      userId: ownerId,
      email: "owner@example.com",
      nylasGrantId: "grant-completed",
      provider: "google",
      status: "connected",
    });
    const campaign = await models.Campaign.create({
      userId: ownerId,
      name: "Completed campaign",
      mailboxId: mailbox._id,
      status: "completed",
      steps: [{ order: 1, subject: "Hi", body: "Hello", delayMinutes: 0 }],
    });
    const [replyingProspect, otherProspect] = await models.Prospect.create([
      {
        campaignId: campaign._id,
        firstName: "Ada",
        lastName: "Lovelace",
        email: "ada@example.com",
        company: "Engine",
        title: "Analyst",
        status: "completed",
      },
      {
        campaignId: campaign._id,
        firstName: "Grace",
        lastName: "Hopper",
        email: "grace@example.com",
        company: "Compiler",
        title: "Engineer",
        status: "completed",
      },
    ]);
    await models.SendJob.create({
      campaignId: campaign._id,
      prospectId: replyingProspect._id,
      mailboxId: mailbox._id,
      stepOrder: 1,
      status: "sent",
      dueAt: new Date(),
      maxAttempts: 3,
      providerMessageId: "outbound-completed",
      providerThreadId: "completed-thread",
    });

    await processWebhook({
      id: "event-completed-reference",
      type: "message.created",
      data: {
        object: {
          id: "inbound-completed",
          grant_id: "grant-completed",
          from: [{ email: "ada@example.com" }],
          to: [{ email: "owner@example.com" }],
          subject: "Re: Hi",
          body: "Yes, I am interested. Let's talk.",
          headers: [{ name: "In-Reply-To", value: "outbound-completed" }],
        },
      },
    });

    const reply = await models.Reply.findOne({
      providerMessageId: "inbound-completed",
    });
    expect(reply?.prospectId).toEqual(replyingProspect._id);
    expect(reply?.classification).toBe("INTERESTED");
    expect((await models.Prospect.findById(replyingProspect._id))?.status).toBe(
      "replied",
    );
    expect((await models.Prospect.findById(otherProspect._id))?.status).toBe(
      "completed",
    );
  });

  it("ignores sender-only mail that is not tied to an active campaign", async () => {
    const ownerId = new mongoose.Types.ObjectId();
    const mailbox = await models.Mailbox.create({
      userId: ownerId,
      email: "owner@example.com",
      nylasGrantId: "grant-unrelated",
      provider: "google",
      status: "connected",
    });
    const campaign = await models.Campaign.create({
      userId: ownerId,
      name: "Completed campaign",
      mailboxId: mailbox._id,
      status: "completed",
      steps: [{ order: 1, subject: "Hi", body: "Hello", delayMinutes: 0 }],
    });
    const prospect = await models.Prospect.create({
      campaignId: campaign._id,
      firstName: "Ada",
      lastName: "Lovelace",
      email: "ada@example.com",
      company: "Engine",
      title: "Analyst",
      status: "completed",
    });

    await processWebhook({
      id: "event-unrelated",
      type: "message.created",
      data: {
        object: {
          id: "inbound-unrelated",
          grant_id: "grant-unrelated",
          from: [{ email: "ada@example.com" }],
          to: [{ email: "owner@example.com" }],
          subject: "Hello",
          body: "This message is not a reply to an outreach email.",
        },
      },
    });

    expect(await models.Reply.countDocuments()).toBe(0);
    expect((await models.Prospect.findById(prospect._id))?.status).toBe(
      "completed",
    );
    expect(
      (
        await models.WebhookEvent.findOne({
          providerEventId: "event-unrelated",
        })
      )?.status,
    ).toBe("ignored");
  });

  it("makes simulated sends without contacting Nylas", async () => {
    const ownerId = new mongoose.Types.ObjectId();
    const mailbox = await models.Mailbox.create({
      userId: ownerId,
      email: "owner@example.com",
      nylasGrantId: "grant-three",
      provider: "google",
      status: "connected",
    });
    const campaign = await models.Campaign.create({
      userId: ownerId,
      name: "Test",
      mailboxId: mailbox._id,
      status: "active",
      steps: [
        {
          order: 1,
          subject: "Hi {{firstName}}",
          body: "Hello",
          delayMinutes: 0,
        },
      ],
    });
    const prospect = await models.Prospect.create({
      campaignId: campaign._id,
      firstName: "Ada",
      lastName: "Lovelace",
      email: "ada@example.com",
      company: "Engine",
      title: "Analyst",
      status: "in_sequence",
    });
    const job = await models.SendJob.create({
      campaignId: campaign._id,
      prospectId: prospect._id,
      mailboxId: mailbox._id,
      stepOrder: 1,
      status: "processing",
      dueAt: new Date(),
      maxAttempts: 3,
    });
    await processJob(job);
    const completed = await models.SendJob.findById(job._id);
    expect(completed?.status).toBe("sent");
    expect(completed?.isSimulated).toBe(true);
    expect(completed?.providerMessageId).toMatch(/^dry-run-/);
  });

  it("enforces mailbox quota across concurrent reservations", async () => {
    const ownerId = new mongoose.Types.ObjectId();
    const mailbox = await models.Mailbox.create({
      userId: ownerId,
      email: "owner@example.com",
      nylasGrantId: "grant-four",
      provider: "google",
      status: "connected",
    });
    const reservations = await Promise.all(
      Array.from({ length: dailyLimit + 5 }, () => reserveQuota(mailbox._id)),
    );
    expect(reservations.filter(Boolean)).toHaveLength(dailyLimit);
    expect(
      (await models.DailySendCounter.findOne({ mailboxId: mailbox._id }))
        ?.count,
    ).toBe(dailyLimit);
  });

  it("counts repeated CSV rows and database duplicates safely", async () => {
    const ownerId = new mongoose.Types.ObjectId();
    const mailbox = await models.Mailbox.create({
      userId: ownerId,
      email: "owner@example.com",
      nylasGrantId: "grant-five",
      provider: "google",
      status: "connected",
    });
    const campaign = await models.Campaign.create({
      userId: ownerId,
      name: "Test",
      mailboxId: mailbox._id,
      status: "draft",
      steps: [{ order: 1, subject: "Hi", body: "Hello", delayMinutes: 0 }],
    });
    const csv = Buffer.from(
      "firstName,lastName,email,company,title\nAda,Lovelace,ADA@example.com,Engine,Analyst\nAda,Lovelace,broken,Engine,Analyst\n",
    );
    const result = await importCsv(String(ownerId), String(campaign._id), csv);
    expect(result.imported).toBe(1);
    expect(result.invalidRows).toHaveLength(1);
    expect(
      (await importCsv(String(ownerId), String(campaign._id), csv)).duplicates,
    ).toBe(1);
  });

  it("includes the prospect count on each campaign list item", async () => {
    const ownerId = new mongoose.Types.ObjectId();
    const mailbox = await models.Mailbox.create({
      userId: ownerId,
      email: "owner@example.com",
      nylasGrantId: "grant-six",
      provider: "google",
      status: "connected",
    });
    const campaign = await models.Campaign.create({
      userId: ownerId,
      name: "Count prospects",
      mailboxId: mailbox._id,
      status: "draft",
      steps: [{ order: 1, subject: "Hi", body: "Hello", delayMinutes: 0 }],
    });
    await models.Prospect.create([
      {
        campaignId: campaign._id,
        firstName: "Ada",
        lastName: "Lovelace",
        email: "ada@example.com",
        company: "Engine",
        title: "Analyst",
      },
      {
        campaignId: campaign._id,
        firstName: "Grace",
        lastName: "Hopper",
        email: "grace@example.com",
        company: "Compiler",
        title: "Engineer",
      },
    ]);
    let payload: unknown;
    await listCampaigns(
      { userId: String(ownerId) } as never,
      {
        json: (value: unknown) => {
          payload = value;
        },
      } as never,
    );
    const data = payload as {
      success: boolean;
      data: Array<{ _id: mongoose.Types.ObjectId; prospectCount: number }>;
    };
    expect(data.success).toBe(true);
    expect(data.data).toHaveLength(1);
    expect(data.data[0].prospectCount).toBe(2);
  });
});
