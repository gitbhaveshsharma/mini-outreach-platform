export const QUERY_KEYS = {
  me: ['me'],
  dashboard: ['dashboard'],
  mailboxes: ['mailboxes'],
  campaigns: ['campaigns'],
  campaign: (id: string) => ['campaign', id],
  prospects: (params: Record<string, unknown>) => ['prospects', params],
  replies: (params: Record<string, unknown>) => ['replies', params],
  jobsRoot: ['jobs'],
  jobs: (params: Record<string, unknown>) => ['jobs', params],
} as const;
