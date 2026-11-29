export const ROUTES = {
  login: '/login',
  dashboard: '/dashboard',
  mailboxes: '/mailboxes',
  campaigns: '/campaigns',
  campaignNew: '/campaigns/new',
  prospects: '/prospects',
  inbox: '/inbox',
  jobs: '/jobs',
} as const;

export const API_PATHS = {
  login: '/auth/login',
  logout: '/auth/logout',
  me: '/auth/me',
  dashboard: '/dashboard/stats',
  mailboxes: '/mailboxes',
  mailboxConnect: '/mailboxes/connect',
  campaigns: '/campaigns',
  prospects: '/prospects',
  prospectImport: '/prospects/import',
  replies: '/replies',
  jobs: '/jobs',
  job: (id: string) => `/jobs/${id}`,
  jobCancel: (id: string) => `/jobs/${id}/cancel`,
  jobsCleanup: '/jobs/cleanup',
} as const;
