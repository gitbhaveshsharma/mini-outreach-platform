'use client';
import { useQuery } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/config/queryKeys';
import { getProspects, type ProspectParams } from '../api';
export const useProspects = (params: ProspectParams) =>
  useQuery({ queryKey: QUERY_KEYS.prospects(params), queryFn: () => getProspects(params) });
