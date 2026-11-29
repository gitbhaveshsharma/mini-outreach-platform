'use client';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { QUERY_KEYS } from '@/config/queryKeys';
import { cancelJob, cleanupJobs, deleteJob } from '../api';

export const useJobActions = () => {
  const client = useQueryClient();
  const invalidateJobs = () =>
    Promise.all([
      client.invalidateQueries({ queryKey: QUERY_KEYS.jobsRoot }),
      client.invalidateQueries({ queryKey: QUERY_KEYS.dashboard }),
    ]);
  return {
    deleteJob: useMutation({ mutationFn: deleteJob, onSuccess: invalidateJobs }),
    cancelJob: useMutation({ mutationFn: cancelJob, onSuccess: invalidateJobs }),
    cleanupJobs: useMutation({ mutationFn: cleanupJobs, onSuccess: invalidateJobs }),
  };
};
