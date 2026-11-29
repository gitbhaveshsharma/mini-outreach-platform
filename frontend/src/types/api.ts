export interface ApiErrorBody {
  code: string;
  message: string;
  details?: unknown;
}
export interface ApiSuccess<T> {
  success: true;
  data: T;
}
export interface ApiFailure {
  success: false;
  error: ApiErrorBody;
}
export type ApiResponse<T> = ApiSuccess<T> | ApiFailure;

export interface User {
  id: string;
  email: string;
}
export interface Mailbox {
  _id: string;
  email: string;
  provider: string;
  status: string;
  connectedAt?: string;
}
export interface CampaignStep {
  order: number;
  subject: string;
  body: string;
  delayMinutes: number;
}
export interface Campaign {
  _id: string;
  name: string;
  mailboxId: string;
  status: string;
  steps: CampaignStep[];
  createdAt: string;
  updatedAt: string;
}
export interface Prospect {
  _id: string;
  campaignId: string;
  firstName: string;
  lastName: string;
  email: string;
  company: string;
  title: string;
  status: string;
  currentStep: number;
  lastSentAt?: string;
  repliedAt?: string;
}
export interface SendJob {
  _id: string;
  createdAt: string;
  campaignId: string;
  prospectId: string;
  mailboxId: string;
  stepOrder: number;
  status: string;
  dueAt: string;
  attempts: number;
  maxAttempts: number;
  lastError?: string;
  isSimulated: boolean;
  sentAt?: string;
}
export type JobCleanupStatus = 'failed' | 'cancelled';
export interface JobCleanupInput {
  statuses: JobCleanupStatus[];
  olderThanMinutes?: number;
  campaignId?: string;
  dryRun?: boolean;
}
export interface Reply {
  _id: string;
  campaignId: string;
  prospectId: string;
  from: string;
  subject?: string;
  body?: string;
  strippedBody?: string;
  snippet?: string;
  receivedAt?: string;
  classification: string;
  classifiedBy: string;
}
export interface Paginated<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
}
export interface DashboardStats {
  totalProspects: number;
  sentEmails: number;
  simulatedEmails: number;
  replies: number;
  interestedReplies: number;
  failedSends: number;
  activeCampaigns: number;
}
export interface ImportReport {
  imported: number;
  duplicates: number;
  invalidRows: Array<{ row: number; reason: string }>;
}
