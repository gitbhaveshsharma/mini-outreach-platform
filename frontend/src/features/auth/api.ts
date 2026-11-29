import { api } from '@/lib/apiClient';
import { API_PATHS } from '@/config/routes';
import type { User } from '@/types/api';
import type { LoginInput } from './schemas';
export const login = (data: LoginInput) =>
  api<{ user: User }>(API_PATHS.login, { method: 'POST', body: JSON.stringify(data) });
export const getMe = () => api<{ user: User | null }>(API_PATHS.me);
