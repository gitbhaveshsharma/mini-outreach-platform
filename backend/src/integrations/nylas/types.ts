export interface NylasMessage {
  id: string;
  thread_id?: string;
  grant_id?: string;
  subject?: string;
  body?: string;
  snippet?: string;
  date?: number;
  from?: { email: string; name?: string }[];
  to?: { email: string; name?: string }[];
  headers?: { name: string; value: string }[];
}
export interface NylasMessageListResponse {
  data: NylasMessage[];
  next_cursor?: string;
}
export interface NylasWebhook {
  id: string;
  type: string;
  data?: { object?: NylasMessage };
}
export interface NylasSendResponse {
  data: { id: string; thread_id?: string };
}
