'use client';
import { useQuery } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/config/queryKeys';
import { getCampaign, getCampaigns } from '../api';
export const useCampaigns = () =>
  useQuery({ queryKey: QUERY_KEYS.campaigns, queryFn: getCampaigns });
export const useCampaign = (id: string) =>
  useQuery({
    queryKey: QUERY_KEYS.campaign(id),
    queryFn: () => getCampaign(id),
    enabled: Boolean(id),
  });
