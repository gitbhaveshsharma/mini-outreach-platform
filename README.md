# Mini Bulk Outreach Platform — Backend

Full-stack implementation for the LeadGPT take-home. It provides a Next.js dashboard, Express API, MongoDB persistence, and an independent polling worker.

## Architecture

```mermaid
flowchart LR
  Operator --> API[Express API]
  API --> Mongo[(MongoDB)]
  Worker[Send worker] --> Mongo
  Worker --> Nylas[Nylas v3]
  Nylas --> Hook[Webhook endpoint]
  Hook --> Mongo
```

Routes validate inputs and hand off to controllers/services and Mongoose models. Worker uses atomic job claims. Nylas HTTP calls live in `backend/src/integrations/nylas`.

## Local setup

1. For local API commands, copy `backend/.env.example` to `backend/.env`; for the dashboard, copy `frontend/.env.example` to `frontend/.env.local`. For Docker Compose, copy the root `.env.example` to `.env`. Set a random `JWT_SECRET` of at least 32 characters and leave `DRY_RUN=true` initially.
2. Start MongoDB, then install and build backend dependencies: `cd backend; npm install; npm run build`.
3. Start API and worker in separate terminals with `npm run dev` and `npm run dev:worker` from `backend`.
4. Set `OPERATOR_EMAIL` and `OPERATOR_PASSWORD`, then run `npm run seed` from `backend`.
5. API listens on `PORT` (default 4000). Health check: `GET /health`. The `/api/health` alias remains available.

Docker: with `.env` present, run `docker compose up --build`. Compose starts MongoDB, API, worker, and frontend. Open `http://localhost:3000`.

## Frontend

The frontend lives in `frontend/` and uses Next.js App Router, Tailwind, TanStack Query, react-hook-form, Zod, and react-hot-toast. It calls the API through one typed fetch wrapper that includes the backend's httpOnly cookie, so no tokens are stored in browser storage.

Run it locally with `cd frontend`, `npm install`, and `npm run dev`. Set `NEXT_PUBLIC_API_URL` to `http://localhost:4000/api`, start the API with `ALLOWED_ORIGIN=http://localhost:3000`, and open `http://localhost:3000`.

Screens cover sign-in, dashboard statistics, Nylas mailbox connection, campaign creation and activation, CSV prospect import, global prospect search, matched reply inbox, and send-job monitoring. The app has loading, empty, and retry states for data views and toast feedback for mutations.

## Environment

See root `.env.example` and `backend/.env.example`. Startup parses environment values with Zod and fails fast for missing required configuration. Set the Nylas API key, client ID/secret, redirect URI and webhook secret to use live Nylas. `DAY_BOUNDARY_TIMEZONE` is an IANA zone (UTC by default). Quota resets at midnight in that zone; jobs above the daily quota are deferred to the next local day.

## Nylas setup

Create an app in the Nylas dashboard, configure the redirect URL to match `NYLAS_REDIRECT_URI`, set `FRONTEND_URL` to the dashboard origin, and subscribe to `message.created` at `${APP_URL}${API_BASE_PATH}/webhooks/nylas`. After OAuth, the API redirects to the frontend mailbox page with a connection status. The webhook URL must be reachable from the public internet over HTTPS. Complete the GET challenge handshake; copy the generated webhook secret to `NYLAS_WEBHOOK_SECRET`. Nylas v3 sends an `X-Nylas-Signature` HMAC-SHA256 of the raw POST body. The API captures raw request bytes and compares signatures before processing events.

OAuth state currently lives in API process memory for a compact local demo, so use one API instance and keep callback flow within that process. Replace this with a short-lived shared store for multi-instance deployments.

Disconnected mailboxes can either be removed from the dashboard or connected again. Reconnecting creates a new OAuth state tied to that mailbox record, then updates it with the refreshed Nylas grant after authorization. Deleting is available only after a mailbox is disconnected; connected mailboxes must be disconnected first.

## Reply parsing

The API keeps each provider body in full for audit and optional detail viewing, but removes quoted prior-message content before classification and Inbox snippets are generated. Gmail quote containers and blockquotes, common reply-introduction lines, Outlook header blocks, forwarded-message dividers, and mobile signature trailers are removed. This prevents words such as `interested` or `unsubscribe` in the original outreach message from changing reply classification. The Inbox shows the stripped reply first; the full provider body is available on demand.

## Demonstrating idempotency

Webhook capture is a development aid and is disabled by default. Set `WEBHOOK_CAPTURE_DIR=webhook-captures` in `backend/.env`, restart the API, and reply to a campaign email. The API will save each signature-valid raw webhook payload under that directory. **Captured payloads contain real email addresses and must never be committed or shared.** The default `webhook-captures/` directory is ignored by Git.

Find a captured file, then run this from `backend`:

```powershell
npm run webhook:replay -- --file .\webhook-captures\<captured-file>.json
```

The replay utility sends the exact captured bytes three times by default, using a locally computed signature. It prints the response from each request and counts before/after delivery. `PASS` means every valid replay returned 2xx, exactly one Reply and one WebhookEvent exist for the event, and queued/cancelled job counts did not change after the first delivery. Add `--tamper` to also show that an invalid signature receives 401. You can override the target with `--url <webhook-url>` and repetitions with `--times <number>`.

## Sending and debugging

`DRY_RUN=true` is the safe default. It creates jobs marked `isSimulated`, uses a `dry-run-` provider ID, logs the recipient and job ID, and never calls Nylas send. Set it to `false` only after configuring a mailbox and replacing the demo placeholder email addresses with addresses you control.

Follow-up messages use Nylas `reply_to_message_id` with the prior sent message ID to keep the email thread. Each send also has a stable Nylas idempotency key and `X-Outreach-Job-Id` custom header for retry/reconciliation.

## Job cleanup

Operators can cancel only queued jobs, which is an atomic transition that cannot race a worker claim. Only failed and cancelled jobs may be deleted individually or through the cleanup preview endpoint. Sent jobs are never deleted because their provider message and thread IDs are required to match later replies, and their `(prospectId, stepOrder)` record prevents duplicate sends. Cleanup can be limited by campaign and age and should be previewed with `dryRun:true` before deletion. Deleting a failed job does not change its prospect status automatically; operators can inspect and resolve that prospect separately.

## Tests and checks

From `backend`: `npm run typecheck`, `npm run lint`, and `npm test`. Mongo-backed integration tests can use the included `mongodb-memory-server` dependency. Seed credentials via `OPERATOR_EMAIL` and `OPERATOR_PASSWORD`; never commit real credentials or prospect data.

## Trade-offs and known limitations

- External email delivery and MongoDB persistence cannot share one atomic transaction. Nylas idempotency keys reduce duplicate sends during their one-hour retention window. After a worker crash, jobs move to `needs_review`; reconciliation searches the mailbox for the job header. A complete search with no match requeues only within that one-hour window, using the same idempotency key; after the window or when search is incomplete, it retains the review status. Provider indexing can still make a just-accepted message temporarily invisible. Do not interpret this as exactly-once delivery.
- A reply can arrive after the final pre-send eligibility check but before Nylas accepts the send. The webhook still marks the prospect replied and cancels queued jobs.
- A reply that matches a sent job by Nylas thread ID or `In-Reply-To`/`References` is recorded even when its campaign is completed. Sender-email-only matching is limited to active campaigns. Any matched inbound reply, including automated replies, stops follow-ups; unmatched messages are ignored.
- Webhook payload capture is only for local diagnostics. It writes signature-valid payloads containing personal email data when explicitly enabled; keep the capture directory out of source control.
- Daily quotas count a reservation before the external send. A crash before sending can consume one slot for that local day; quota deferrals themselves do not count as failed attempts.
- Follow-ups are threaded replies. Providers may differ in their threading behavior, and mailboxes should be tested end to end.
- OAuth state and webhook processing are intentionally kept small for a local single-instance take-home. Production deployments should use a durable shared OAuth state store and a queue for webhook work.

See [docs/API.md](docs/API.md) for route contracts.
