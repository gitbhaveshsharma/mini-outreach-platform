export const COOKIE_NAME = 'outreach_session';
export const UI = {
  appName: 'Outreach Console',
  csvMimeType: 'text/csv',
  maximumUploadBytes: 2_097_152,
  minimumCampaignSteps: 2,
  firstStepOrder: 1,
  minimumDelayMinutes: 0,
  defaultDelayMinutes: 5,
  defaultStepSubject: 'A quick note for {{company}}',
  defaultStepBody: 'Hi {{firstName}},\n\n',
} as const;
export const DEFAULTS = {
  jobsPageSize: 20,
  cleanupDefaultOlderThanMinutes: 0,
} as const;

export const STATUS = {
  mailbox: ['connected', 'disconnected', 'error'],
  campaign: ['draft', 'active', 'completed'],
  prospect: ['pending', 'in_sequence', 'replied', 'completed', 'failed'],
  job: ['queued', 'processing', 'sent', 'failed', 'cancelled', 'needs_review'],
  classification: ['INTERESTED', 'NOT_INTERESTED', 'OOO_AUTOMATED', 'OTHER'],
} as const;

export const BADGE_STYLES: Record<string, string> = {
  connected: 'bg-emerald-100 text-emerald-800',
  active: 'bg-emerald-100 text-emerald-800',
  completed: 'bg-slate-200 text-slate-700',
  draft: 'bg-amber-100 text-amber-800',
  pending: 'bg-slate-100 text-slate-700',
  in_sequence: 'bg-blue-100 text-blue-800',
  replied: 'bg-violet-100 text-violet-800',
  failed: 'bg-rose-100 text-rose-800',
  error: 'bg-rose-100 text-rose-800',
  disconnected: 'bg-slate-100 text-slate-700',
  queued: 'bg-slate-100 text-slate-700',
  processing: 'bg-blue-100 text-blue-800',
  sent: 'bg-emerald-100 text-emerald-800',
  cancelled: 'bg-slate-200 text-slate-700',
  needs_review: 'bg-amber-100 text-amber-800',
  INTERESTED: 'bg-emerald-100 text-emerald-800',
  NOT_INTERESTED: 'bg-rose-100 text-rose-800',
  OOO_AUTOMATED: 'bg-amber-100 text-amber-800',
  OTHER: 'bg-slate-100 text-slate-700',
};

export const TEMPLATE_VARIABLES = ['firstName', 'lastName', 'email', 'company', 'title'] as const;
export const JOB_STATUS = {
  queued: 'queued',
  processing: 'processing',
  sent: 'sent',
  failed: 'failed',
  cancelled: 'cancelled',
  needsReview: 'needs_review',
} as const;
export const JOB_MODE = {
  pending: 'Pending',
  live: 'Live',
  simulated: 'Simulated',
} as const;
export const JOB_CLEANUP = {
  statuses: [JOB_STATUS.failed, JOB_STATUS.cancelled],
  minimumOlderThanMinutes: 0,
  quotaDeferralMessage: 'Deferred until daily quota resets',
  deferredLabel: 'Deferred',
  cleanUpLabel: 'Clean up',
  cleanUpTitle: 'Clean up jobs',
  cleanUpPreviewLabel: 'Preview cleanup',
  cleanUpConfirmLabel: 'Delete matching jobs',
  actionsColumnLabel: 'Actions',
  detailsColumnLabel: 'Details',
  emptyDetailLabel: '—',
  statusLegend: 'Statuses',
  failedLabel: 'Failed',
  cancelledLabel: 'Cancelled',
  olderThanLabel: 'Older than (minutes)',
  campaignLabel: 'Campaign (optional)',
  allCampaignsLabel: 'All campaigns',
  cancelLabel: 'Cancel',
  selectAtLeastOneMessage: 'Select at least one job status.',
  nothingToCleanUpMessage: 'Nothing to clean up.',
  previewMessage: (count: number) => `${count} job${count === 1 ? '' : 's'} will be deleted.`,
  deleteTitle: 'Delete job',
  deleteMessage: 'Delete this terminal job? This cannot be undone.',
  deleteConfirmLabel: 'Delete job',
  cancelTitle: 'Cancel queued job',
  cancelMessage: 'Cancel this queued job? It will not be sent.',
  cancelConfirmLabel: 'Cancel job',
  deleteLoadingMessage: 'Deleting job…',
  deleteSuccessMessage: 'Job deleted.',
  cancelLoadingMessage: 'Cancelling job…',
  cancelSuccessMessage: 'Job cancelled.',
  cleanupLoadingMessage: 'Cleaning up jobs…',
  cleanupSuccessMessage: (count: number) => `${count} job${count === 1 ? '' : 's'} deleted.`,
} as const;
export const JOB_ACTION = { delete: 'delete', cancel: 'cancel' } as const;
export const AUTO_REFRESH = {
  defaultIntervalMs: 30_000,
  options: [
    { intervalMs: 1_000, label: 'Every 1 second' },
    { intervalMs: 30_000, label: 'Every 30 seconds' },
    { intervalMs: 300_000, label: 'Every 5 minutes' },
  ],
} as const;
export const INBOX_DETAIL = {
  fullOriginalLabel: 'View full original',
  hideFullOriginalLabel: 'Hide full original',
  fullOriginalHeading: 'Full original message',
  missingContentMessage: 'No message content was received.',
} as const;
export const MAILBOX_ACTION = {
  connected: 'connected',
  disconnected: 'disconnected',
  connect: 'Connect mailbox',
  reconnect: 'Connect again',
  disconnect: 'Disconnect',
  delete: 'Delete',
  disconnectTitle: 'Disconnect mailbox?',
  disconnectMessage: (email: string) => `This disconnects ${email} from the outreach platform.`,
  deleteTitle: 'Delete disconnected mailbox?',
  deleteMessage: (email: string) =>
    `Delete the disconnected mailbox ${email} from the outreach platform?`,
  disconnectLoading: 'Disconnecting mailbox…',
  disconnectSuccess: 'Mailbox disconnected',
  deleteLoading: 'Deleting mailbox…',
  deleteSuccess: 'Disconnected mailbox deleted',
  reconnectLoading: 'Preparing reconnection…',
  reconnectSuccess: 'Opening Nylas…',
  connectLoading: 'Preparing secure connection…',
} as const;
