import { api } from '@/lib/apiClient';
import { API_PATHS } from '@/config/routes';
import type { JobCleanupInput, Paginated, SendJob } from '@/types/api';
export type JobParams = { page: number; limit: number; status?: string };
export const getJobs = (params: JobParams) => api<Paginated<SendJob>>(API_PATHS.jobs, {}, params);
export const deleteJob = (id: string) =>
  api<{ deleted: true }>(API_PATHS.job(id), { method: 'DELETE' });
export const cancelJob = (id: string) =>
  api<{ cancelled: true }>(API_PATHS.jobCancel(id), { method: 'POST' });
export const cleanupJobs = (input: JobCleanupInput) =>
  api<{ matched: number } | { deleted: number }>(API_PATHS.jobsCleanup, {
    method: 'POST',
    body: JSON.stringify(input),
  });
