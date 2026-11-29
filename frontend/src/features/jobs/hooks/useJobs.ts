'use client';
import { useQuery } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/config/queryKeys';
import { getJobs, type JobParams } from '../api';
export const useJobs = (params: JobParams, refetchInterval: number | false = false) =>
  useQuery({
    queryKey: QUERY_KEYS.jobs(params),
    queryFn: () => getJobs(params),
    refetchInterval,
  });
