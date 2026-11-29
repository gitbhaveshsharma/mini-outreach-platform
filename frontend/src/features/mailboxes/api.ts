import { api } from '@/lib/apiClient';
import { API_PATHS } from '@/config/routes';
import type { Mailbox } from '@/types/api';
export const getMailboxes = () => api<Mailbox[]>(API_PATHS.mailboxes);
export const getConnectUrl = () => api<{ url: string }>(API_PATHS.mailboxConnect);
export const disconnectMailbox = (id: string) =>
  api<{ disconnected: boolean }>(`${API_PATHS.mailboxes}/${id}`, { method: 'DELETE' });
