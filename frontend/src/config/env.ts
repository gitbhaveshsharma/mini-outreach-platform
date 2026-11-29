import { DEFAULTS } from './constants';

export const env = {
  apiUrl: (process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '')) || '/api',
  refreshIntervalMs: Number(process.env.NEXT_PUBLIC_REFRESH_INTERVAL_MS ?? 30000),
  pageSize: Number(process.env.NEXT_PUBLIC_PAGE_SIZE ?? 25),
  cleanupDefaultOlderThanMinutes: Number(
    process.env.NEXT_PUBLIC_CLEANUP_DEFAULT_OLDER_THAN_MINUTES ??
    DEFAULTS.cleanupDefaultOlderThanMinutes,
  ),
} as const;
