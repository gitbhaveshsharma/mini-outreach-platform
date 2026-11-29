'use client';
import { useQuery } from '@tanstack/react-query';
import { env } from '@/config/env';
import { QUERY_KEYS } from '@/config/queryKeys';
import { getDashboardStats } from '../api';
export const useDashboard = () =>
  useQuery({
    queryKey: QUERY_KEYS.dashboard,
    queryFn: getDashboardStats,
    refetchInterval: env.refreshIntervalMs,
  });
