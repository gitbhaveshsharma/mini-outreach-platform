import { api } from '@/lib/apiClient';
import { API_PATHS } from '@/config/routes';
import type { Paginated, Reply } from '@/types/api';
export type ReplyParams = {
  page: number;
  limit: number;
  campaignId?: string;
  classification?: string;
};
export const getReplies = (params: ReplyParams) =>
  api<Paginated<Reply>>(API_PATHS.replies, {}, params);
