export const STATUS = {
  mailbox: {
    connected: "connected",
    disconnected: "disconnected",
    error: "error",
  },
  campaign: { draft: "draft", active: "active", completed: "completed" },
  prospect: {
    pending: "pending",
    inSequence: "in_sequence",
    replied: "replied",
    completed: "completed",
    failed: "failed",
  },
  job: {
    queued: "queued",
    processing: "processing",
    sent: "sent",
    failed: "failed",
    cancelled: "cancelled",
    needsReview: "needs_review",
  },
  webhook: {
    received: "received",
    processed: "processed",
    ignored: "ignored",
    failed: "failed",
  },
} as const;
export const CLASSIFICATION = {
  interested: "INTERESTED",
  notInterested: "NOT_INTERESTED",
  ooo: "OOO_AUTOMATED",
  other: "OTHER",
} as const;
export const CLASSIFIED_BY = {
  rule: "rule",
  ai: "ai",
  fallback: "fallback",
} as const;
export const PROVIDER = { nylas: "nylas" } as const;
export const ERROR_CODE = {
  validation: "VALIDATION_ERROR",
  unauthorized: "UNAUTHORIZED",
  notFound: "NOT_FOUND",
  conflict: "CONFLICT",
  internal: "INTERNAL_ERROR",
  nylas: "NYLAS_ERROR",
  rateLimit: "RATE_LIMITED",
  jobDeletionNotAllowed: "JOB_DELETION_NOT_ALLOWED",
  jobCancellationNotAllowed: "JOB_CANCELLATION_NOT_ALLOWED",
  mailboxReconnectNotAllowed: "MAILBOX_RECONNECT_NOT_ALLOWED",
} as const;
export const MAILBOX_ACTION = {
  notFoundMessage: "Mailbox not found",
  reconnectNotAllowedMessage: "Only disconnected mailboxes can be reconnected",
} as const;
export const HTTP = {
  ok: 200,
  created: 201,
  found: 302,
  badRequest: 400,
  unauthorized: 401,
  notFound: 404,
  conflict: 409,
  tooLarge: 413,
  internal: 500,
  serviceUnavailable: 503,
} as const;
export const PUBLIC_PATH = { health: "/health" } as const;
export const OAUTH_CALLBACK = {
  mailboxPath: "/mailboxes",
  statusParameter: "status",
  reasonParameter: "reason",
  connected: "connected",
  error: "error",
  invalidState: "invalid_state",
  connectionFailed: "connection_failed",
} as const;
export const CSV = { firstDataRow: 2 } as const;
export const RECONCILIATION = {
  pageSize: 50,
  maximumPages: 4,
  searchWindowMs: 300_000,
} as const;
export const NYLAS_IDEMPOTENCY_WINDOW_MS = 3_600_000;
export const TIME = {
  minuteMs: 60_000,
  secondMs: 1_000,
  dayMs: 86_400_000,
  staleLockMsDefault: 300_000,
} as const;
export const DEFAULTS = {
  page: 1,
  pageSize: 25,
  maxPageSize: 100,
  attempts: 3,
  dailyLimit: 20,
  workerPollMs: 3000,
  workerBatchSize: 5,
  uploadMaxBytes: 2_097_152,
  nylasTimeoutMs: 10_000,
  cleanupDefaultOlderThanMinutes: 0,
} as const;
export const JOB_CLEANUP = {
  deletableStatuses: [STATUS.job.failed, STATUS.job.cancelled],
  minimumOlderThanMinutes: 0,
  manualCancellationMessage: "Cancelled manually",
  deleteNotAllowedMessage:
    "Only failed or cancelled jobs can be deleted. Sent jobs are retained for reply matching and duplicate-send protection.",
  cancelNotAllowedMessage: "Only queued jobs can be cancelled.",
  notFoundMessage: "Job not found",
  campaignNotFoundMessage: "Campaign not found",
  deleteLogMessage: "Job deleted manually",
  cancelLogMessage: "Queued job cancelled manually",
  previewLogMessage: "Job cleanup preview requested",
  completeLogMessage: "Job cleanup completed",
} as const;
export const MODEL_COLLECTIONS = {
  users: "users",
  mailboxes: "mailboxes",
  campaigns: "campaigns",
  prospects: "prospects",
  jobs: "send_jobs",
  replies: "replies",
  webhookEvents: "webhook_events",
  dailyCounters: "daily_send_counters",
} as const;
export const NYLAS = {
  apiVersionPath: "/v3",
  signatureHeader: "x-nylas-signature",
  eventMessageCreated: "message.created",
  callbackPath: "/mailboxes/nylas/callback",
  jobHeader: "X-Outreach-Job-Id",
  connectAuthPath: "/connect/auth",
  connectTokenPath: "/connect/token",
  messagePath: "/messages",
  sendMessagePath: "/messages/send",
  webhookPath: "/webhooks/nylas",
} as const;
export const REPLY_PARSER = {
  snippetMaxLength: 280,
  htmlDetectionPattern:
    /<\/?[a-z][\w:-]*(?:\s+[^>]*)?\/?\s*>|<!doctype\b|<!--/i,
  htmlBlockquotePattern: /<blockquote\b[^>]*>[\s\S]*?<\/blockquote\s*>/gi,
  htmlGmailQuotePattern:
    /<(?:div|blockquote)\b[^>]*class=(?:"[^"]*\bgmail_quote(?:_container)?\b[^"]*"|'[^']*\bgmail_quote(?:_container)?\b[^']*'|[^\s>]*\bgmail_quote(?:_container)?\b[^\s>]*)[^>]*>[\s\S]*$/gi,
  htmlLineBreakPattern: /<\s*br\s*\/?\s*>/gi,
  htmlBlockElementPattern:
    /<\/?(?:address|article|div|footer|h[1-6]|header|li|ol|p|section|table|tr|ul)\b[^>]*>/gi,
  htmlTagPattern: /<[^>]+>/g,
  htmlEntityPattern: /&(?:nbsp|amp|lt|gt|quot|#39);|&#(?:x[\da-f]+|\d+);/gi,
  quotedLinePattern: /^\s*>/,
  replyIntroPatterns: [
    /^\s*On\s+.+\bwrote:\s*$/i,
    /^\s*El\s+.+\bescribi[oó]:\s*$/i,
    /^\s*Le\s+.+\ba\s+[eé]crit\s*:\s*$/i,
    /^\s*Am\s+.+\bschrieb\s+.+:\s*$/i,
    /^\s*Em\s+.+\bescreveu:\s*$/i,
    /^\s*Il\s+.+\bha\s+scritto:\s*$/i,
  ],
  replyIntroWrappedPattern: /^\s*On\s+.+\bwrote:\s*$/i,
  replyIntroLookaheadLines: 2,
  outlookHeaderPattern: /^\s*(From|Sent|To|Subject)\s*:/i,
  outlookHeaderBlockPattern:
    /^\s*From\s*:[\s\S]*?^\s*Sent\s*:[\s\S]*?^\s*To\s*:[\s\S]*?^\s*Subject\s*:/im,
  outlookHeaderRequiredFields: ["from", "sent", "to", "subject"],
  outlookHeaderLookaheadLines: 6,
  trailerPatterns: [
    /^\s*-{2,}\s*Original Message\s*-{2,}\s*$/i,
    /^\s*Begin forwarded message\s*:?\s*$/i,
    /^\s*Sent from my (?:iPhone|iPad|Android|mobile)\s*$/i,
  ],
  entityValues: {
    "&nbsp;": " ",
    "&amp;": "&",
    "&lt;": "<",
    "&gt;": ">",
    "&quot;": '"',
    "&#39;": "'",
  },
  lineEndingPattern: /\r\n?/g,
  excessBlankLinesPattern: /\n{3,}/g,
} as const;
export const WEBHOOK_CAPTURE = {
  fileExtension: ".json",
  eventIdFilenamePattern: /[^a-z\d_-]/gi,
  eventIdFilenameReplacement: "_",
  unknownEventId: "unknown-event",
  directoryIgnoreName: "webhook-captures",
  capturedLogMessage: "Nylas webhook payload captured",
} as const;
export const WEBHOOK_REPLAY = {
  fileArgument: "--file",
  urlArgument: "--url",
  timesArgument: "--times",
  tamperArgument: "--tamper",
  defaultTimes: 3,
  expectedDocumentCount: 1,
  contentType: "application/json",
  invalidSignatureCharacter: "0",
  emailPattern: /([a-z\d._%+-])[a-z\d._%+-]*(@[a-z\d.-]+\.[a-z]{2,})/gi,
  maskedEmailMiddle: "***",
} as const;
