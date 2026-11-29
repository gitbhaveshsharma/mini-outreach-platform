import { api } from '@/lib/apiClient';
import { API_PATHS } from '@/config/routes';
import type { ImportReport, Paginated, Prospect } from '@/types/api';
export type ProspectParams = {
  page: number;
  limit: number;
  campaignId?: string;
  status?: string;
  search?: string;
};
export const getProspects = (params: ProspectParams) =>
  api<Paginated<Prospect>>(API_PATHS.prospects, {}, params);
export const importProspects = (campaignId: string, file: File) => {
  const data = new FormData();
  data.append('file', file);
  return api<ImportReport>(
    API_PATHS.prospectImport,
    { method: 'POST', body: data },
    { campaignId },
  );
};
