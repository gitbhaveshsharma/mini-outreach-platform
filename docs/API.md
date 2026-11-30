# API reference

All paths below are prefixed with `API_BASE_PATH` (default `/api`), except the public health check at `/health`. The API-base alias `/api/health` is also available. JSON success responses use `{ "success": true, "data": ... }`; errors use `{ "success": false, "error": { "code": "...", "message": "..." } }`.

## Health and authentication

| Method | Path | Auth | Request | Response |
|---|---|---|---|---|
| GET | `/health` | No | None | `{success:true,data:{database:"connected"}}` |
| POST | `/auth/login` | No | `{ "email":"operator@example.com", "password":"..." }` | User object; sets the httpOnly session cookie. Invalid credentials return 401. |
| POST | `/auth/logout` | Yes | None | `{loggedOut:true}`; clears cookie. |
| GET | `/auth/me` | Yes | None | `{user:{id,email}}` |

## Mailboxes

| Method | Path | Auth | Request | Response |
|---|---|---|---|---|
| GET | `/mailboxes` | Yes | None | Connected mailbox list; grant IDs are omitted. |
| GET | `/mailboxes/connect` | Yes | Optional `mailboxId` query for a disconnected mailbox | `{url}` Nylas OAuth URL. When `mailboxId` is provided, the OAuth callback updates that disconnected mailbox record. |
| GET | `/mailboxes/nylas/callback` | OAuth state | Nylas `code` and `state` query | Redirects to `${FRONTEND_URL}/mailboxes?status=connected` on success, or `?status=error&reason=invalid_state\|connection_failed` on failure. |
| DELETE | `/mailboxes/:id` | Yes | Object ID path | Connected mailbox: revokes the grant and returns `{disconnected:true}`. Disconnected mailbox: removes the record and returns `{deleted:true}`. |

## Campaigns and prospects

| Method | Path | Auth | Request | Response |
|---|---|---|---|---|
| POST | `/campaigns` | Yes | `{name,mailboxId,steps:[{order,subject,body,delayMinutes}]}` (`stepNumber` from the supplied sequence fixture is also accepted) | Created draft campaign. |
| GET | `/campaigns` | Yes | None | Campaign array; every item includes `prospectCount`. |
| GET | `/campaigns/:id` | Yes | ID path | `{campaign,counts:{prospects,jobs}}` |
| PATCH | `/campaigns/:id` | Yes | Draft fields from create body | Updated draft. |
| POST | `/campaigns/:id/activate` | Yes | ID path | Active campaign; schedules first step for each pending prospect. Requires 2+ steps and at least 1 prospect. |
| POST | `/prospects/import?campaignId=:id` | Yes | Multipart form field `file` (CSV) | `{imported,duplicates,invalidRows:[{row,reason}]}` |
| GET | `/prospects` | Yes | `page`, `limit`, `campaignId`, `status`, `search` query | `{items,page,limit,total}` |

CSV headers: `firstName,lastName,email,company,title`.

## Inbox, dashboard, and worker monitoring

| Method | Path | Auth | Request | Response |
|---|---|---|---|---|
| GET | `/replies` | Yes | `page`, `limit`, `campaignId`, `classification` query | `{items,page,limit,total}`. Each reply includes the original provider `body`, parsed `strippedBody`, and a `snippet` generated from `strippedBody`. |
| GET | `/dashboard/stats` | Yes | None | Prospect, real/simulated send, reply, interested, failed, and active-campaign counts. |
| GET | `/jobs` | Yes | `status`, `page`, `limit` query | `{items,page,limit,total}`; includes last failure reason. |
| DELETE | `/jobs/:id` | Yes | Job Object ID path | `{deleted:true}` for failed or cancelled jobs only. Queued, processing, sent, and needs-review jobs return 409. Sent jobs are retained for reply matching and duplicate-send protection. |
| POST | `/jobs/:id/cancel` | Yes | Job Object ID path | `{cancelled:true}` only when the job is still queued; sets the detail to `Cancelled manually`. Processing and terminal jobs return 409. |
| POST | `/jobs/cleanup` | Yes | `{statuses:["failed"\|"cancelled"],olderThanMinutes?,campaignId?,dryRun?}` | With `dryRun:true`, `{matched:n}` without deleting. Otherwise `{deleted:n}`; only failed/cancelled jobs in the caller's campaigns can be removed. |

## Nylas webhook

| Method | Path | Auth | Request | Response |
|---|---|---|---|---|
| GET | `/webhooks/nylas` | Nylas challenge | `challenge` query | Exact challenge text. |
| POST | `/webhooks/nylas` | Nylas HMAC signature | Nylas v3 event JSON and `X-Nylas-Signature` header | `{received:true}`; invalid signatures return 401. Duplicate event IDs are acknowledged without repeat processing. |

Webhook reply matching first checks a sent job in the same mailbox by Nylas thread ID or the message IDs in `In-Reply-To`/`References`; those replies are stored and classified even after a campaign is completed. If there is no sent-job match, sender-email matching is limited to prospects in active campaigns. Unrelated inbound mail is ignored.

Before classification, the API removes quoted original-message text from plain-text or HTML bodies. The full provider body remains in `body`; `strippedBody` and `snippet` contain only the new sender text. Header-based auto-reply detection still uses the complete provider headers.

Set `WEBHOOK_CAPTURE_DIR` only for local diagnosis to save each signature-valid raw webhook request byte-for-byte. Captured JSON contains real email addresses and must not be committed. The `webhook:replay` script signs a captured file without reserializing it and verifies repeated delivery idempotency.

Example validation error: `{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "Request validation failed", "details": {} } }`.
