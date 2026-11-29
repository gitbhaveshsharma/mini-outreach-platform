import { env } from '@/config/env';
import type { ApiResponse } from '@/types/api';

export class ApiError extends Error {
  constructor(
    public code: string,
    message: string,
    public details?: unknown,
  ) {
    super(message);
  }
}

const query = (params?: Record<string, string | number | undefined>) => {
  const search = new URLSearchParams();
  Object.entries(params ?? {}).forEach(([key, value]) => {
    if (value !== undefined && value !== '') search.set(key, String(value));
  });
  return search.size ? `?${search}` : '';
};

export async function api<T>(
  path: string,
  init: RequestInit = {},
  params?: Record<string, string | number | undefined>,
): Promise<T> {
  if (!env.apiUrl) throw new ApiError('CONFIGURATION_ERROR', 'NEXT_PUBLIC_API_URL is required.');
  const response = await fetch(`${env.apiUrl}${path}${query(params)}`, {
    ...init,
    credentials: 'include',
    headers: {
      ...(init.body instanceof FormData ? {} : { 'Content-Type': 'application/json' }),
      ...init.headers,
    },
  });
  const payload = (await response.json().catch(() => null)) as ApiResponse<T> | null;
  if (!response.ok || !payload || !payload.success) {
    const message =
      payload && 'error' in payload ? payload.error.message : 'The request could not be completed.';
    const code = payload && 'error' in payload ? payload.error.code : 'REQUEST_FAILED';
    if (response.status === 401 && typeof window !== 'undefined') {
      window.dispatchEvent(new Event('api:unauthorized'));
    }
    throw new ApiError(
      code,
      message,
      payload && 'error' in payload ? payload.error.details : undefined,
    );
  }
  return payload.data;
}
