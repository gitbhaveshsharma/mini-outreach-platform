import { api } from '@/lib/apiClient';
import { API_PATHS } from '@/config/routes';
import type { DashboardStats } from '@/types/api';
export const getDashboardStats = () => api<DashboardStats>(API_PATHS.dashboard);
