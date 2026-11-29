'use client';
import { useQuery } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/config/queryKeys';
import { getReplies, type ReplyParams } from '../api';
export const useReplies = (params: ReplyParams, refetchInterval: number | false = false) =>
  useQuery({
    queryKey: QUERY_KEYS.replies(params),
    queryFn: () => getReplies(params),
    refetchInterval,
  });
