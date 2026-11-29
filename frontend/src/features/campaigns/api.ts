import { api } from '@/lib/apiClient';
import { API_PATHS } from '@/config/routes';
import type { Campaign, Prospect, SendJob } from '@/types/api';
import type { CampaignInput } from './schemas';
export const getCampaigns = () => api<Campaign[]>(API_PATHS.campaigns);
export const getCampaign = (id: string) =>
  api<{ campaign: Campaign; counts: { prospects: number; jobs: number } }>(
    `${API_PATHS.campaigns}/${id}`,
  );
export const createCampaign = (input: CampaignInput) =>
  api<Campaign>(API_PATHS.campaigns, { method: 'POST', body: JSON.stringify(input) });
export const updateCampaign = (id: string, input: Partial<CampaignInput>) =>
  api<Campaign>(`${API_PATHS.campaigns}/${id}`, { method: 'PATCH', body: JSON.stringify(input) });
export const activateCampaign = (id: string) =>
  api<Campaign>(`${API_PATHS.campaigns}/${id}/activate`, { method: 'POST' });
export const getCampaignProspects = (campaignId: string) =>
  api<{ items: Prospect[]; page: number; limit: number; total: number }>(
    API_PATHS.prospects,
    {},
    { campaignId },
  );
export const getCampaignJobs = (campaignId: string) =>
  api<{ items: SendJob[]; page: number; limit: number; total: number }>(
    '/jobs',
    {},
    { campaignId },
  );
