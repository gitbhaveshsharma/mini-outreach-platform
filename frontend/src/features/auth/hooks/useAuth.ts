'use client';
import { useQuery } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/config/queryKeys';
import { getMe } from '../api';
export const useAuth = () => useQuery({ queryKey: QUERY_KEYS.me, queryFn: getMe });
