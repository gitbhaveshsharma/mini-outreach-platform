'use client';
import { useQuery } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/config/queryKeys';
import { getMailboxes } from '../api';
export const useMailboxes = () =>
  useQuery({ queryKey: QUERY_KEYS.mailboxes, queryFn: getMailboxes });
