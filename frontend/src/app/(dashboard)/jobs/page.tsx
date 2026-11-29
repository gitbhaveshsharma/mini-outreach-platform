'use client';
import { useState } from 'react';
import { Ban, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { AutoRefreshControl } from '@/components/ui/AutoRefreshControl';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Pagination } from '@/components/ui/Pagination';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { Table, TableBody, TableHead, Td, Th } from '@/components/ui/Table';
import {
  DEFAULTS,
  JOB_ACTION,
  JOB_CLEANUP,
  JOB_MODE,
  JOB_STATUS,
  STATUS,
} from '@/config/constants';
import { JobCleanupModal } from '@/features/jobs/components/JobCleanupModal';
import { useCampaigns } from '@/features/campaigns/hooks/useCampaigns';
import { useJobActions } from '@/features/jobs/hooks/useJobActions';
import { useJobs } from '@/features/jobs/hooks/useJobs';
import { formatDateTime } from '@/lib/utils';
import { showPromise } from '@/lib/toast';
import type { SendJob } from '@/types/api';

type PendingAction = { type: (typeof JOB_ACTION)[keyof typeof JOB_ACTION]; job: SendJob };

export default function JobsPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [refreshInterval, setRefreshInterval] = useState<number | false>(false);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [cleanupOpen, setCleanupOpen] = useState(false);
  const query = useJobs({ page, limit: DEFAULTS.jobsPageSize, status }, refreshInterval);
  const campaigns = useCampaigns();
  const actions = useJobActions();
  const data = query.data;
  const jobs = [...(data?.items ?? [])].sort(
    (left, right) => Date.parse(right.createdAt) - Date.parse(left.createdAt),
  );

  const confirmJobAction = () => {
    if (!pendingAction) return;
    const isDelete = pendingAction.type === JOB_ACTION.delete;
    const request = isDelete
      ? showPromise(actions.deleteJob.mutateAsync(pendingAction.job._id), {
          loading: JOB_CLEANUP.deleteLoadingMessage,
          success: JOB_CLEANUP.deleteSuccessMessage,
        })
      : showPromise(actions.cancelJob.mutateAsync(pendingAction.job._id), {
          loading: JOB_CLEANUP.cancelLoadingMessage,
          success: JOB_CLEANUP.cancelSuccessMessage,
        });
    void request.then(
      () => setPendingAction(null),
      () => undefined,
    );
  };
  return (
    <>
      <PageHeader
        title="Jobs"
        detail="Monitor queued, sent, failed, and cancelled delivery jobs."
        actions={
          <>
            <Button variant="secondary" onClick={() => setCleanupOpen(true)}>
              <Trash2 size={16} aria-hidden="true" />
              {JOB_CLEANUP.cleanUpLabel}
            </Button>
            <AutoRefreshControl
              interval={refreshInterval}
              onChange={setRefreshInterval}
              onRefresh={() => query.refetch()}
              isRefreshing={query.isFetching}
            />
          </>
        }
      />
      <Card className="mb-5 max-w-sm p-4">
        <div className="max-w-sm">
          <Select
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            {STATUS.job.map((item) => (
              <option value={item} key={item}>
                {item.replaceAll('_', ' ')}
              </option>
            ))}
          </Select>
        </div>
      </Card>
      {query.isError ? (
        <ErrorState onRetry={() => query.refetch()} />
      ) : query.isLoading ? (
        <Skeleton className="h-64" />
      ) : !data?.items.length ? (
        <EmptyState
          title="No jobs found"
          detail="Campaign send jobs will appear here after activation."
        />
      ) : (
        <Card>
          <Table scrollable>
            <TableHead>
              <tr>
                <Th>Status</Th>
                <Th>Step</Th>
                <Th>Attempts</Th>
                <Th>Due</Th>
                <Th>Mode</Th>
                <Th>{JOB_CLEANUP.detailsColumnLabel}</Th>
                <Th>{JOB_CLEANUP.actionsColumnLabel}</Th>
              </tr>
            </TableHead>
            <TableBody>
              {jobs.map((job) => (
                <tr key={job._id}>
                  <Td>
                    <Badge value={job.status} />
                  </Td>
                  <Td>{job.stepOrder}</Td>
                  <Td>
                    {job.attempts} / {job.maxAttempts}
                  </Td>
                  <Td>{formatDateTime(job.dueAt)}</Td>
                  <Td>
                    {job.status !== JOB_STATUS.sent
                      ? JOB_MODE.pending
                      : job.isSimulated
                        ? JOB_MODE.simulated
                        : JOB_MODE.live}
                  </Td>
                  <Td className="max-w-xs">
                    {job.status === JOB_STATUS.queued &&
                    job.lastError === JOB_CLEANUP.quotaDeferralMessage ? (
                      <span className="text-slate-600">{JOB_CLEANUP.deferredLabel}</span>
                    ) : job.status === JOB_STATUS.failed ? (
                      <span className="text-rose-700">
                        {job.lastError ?? JOB_CLEANUP.emptyDetailLabel}
                      </span>
                    ) : (
                      (job.lastError ?? JOB_CLEANUP.emptyDetailLabel)
                    )}
                  </Td>
                  <Td>
                    {JOB_CLEANUP.statuses.includes(job.status as never) ? (
                      <Button
                        variant="ghost"
                        className="min-h-8 px-2 text-rose-700 hover:bg-rose-50"
                        aria-label={JOB_CLEANUP.deleteConfirmLabel}
                        onClick={() => setPendingAction({ type: JOB_ACTION.delete, job })}
                      >
                        <Trash2 size={16} aria-hidden="true" />
                        {JOB_CLEANUP.deleteConfirmLabel}
                      </Button>
                    ) : job.status === JOB_STATUS.queued ? (
                      <Button
                        variant="ghost"
                        className="min-h-8 px-2"
                        aria-label={JOB_CLEANUP.cancelConfirmLabel}
                        onClick={() => setPendingAction({ type: JOB_ACTION.cancel, job })}
                      >
                        <Ban size={16} aria-hidden="true" />
                        {JOB_CLEANUP.cancelConfirmLabel}
                      </Button>
                    ) : (
                      JOB_CLEANUP.emptyDetailLabel
                    )}
                  </Td>
                </tr>
              ))}
            </TableBody>
          </Table>
          <Pagination
            page={data.page}
            limit={data.limit}
            total={data.total}
            onChange={setPage}
          />
        </Card>
      )}
      {pendingAction && (
        <ConfirmDialog
          title={
            pendingAction.type === JOB_ACTION.delete
              ? JOB_CLEANUP.deleteTitle
              : JOB_CLEANUP.cancelTitle
          }
          message={
            pendingAction.type === JOB_ACTION.delete
              ? JOB_CLEANUP.deleteMessage
              : JOB_CLEANUP.cancelMessage
          }
          confirmText={
            pendingAction.type === JOB_ACTION.delete
              ? JOB_CLEANUP.deleteConfirmLabel
              : JOB_CLEANUP.cancelConfirmLabel
          }
          loading={actions.deleteJob.isPending || actions.cancelJob.isPending}
          onConfirm={confirmJobAction}
          onClose={() => setPendingAction(null)}
        />
      )}
      {cleanupOpen && (
        <JobCleanupModal
          campaigns={campaigns.data ?? []}
          onClose={() => setCleanupOpen(false)}
          onPreview={(input) => actions.cleanupJobs.mutateAsync(input)}
          onConfirm={(input) => actions.cleanupJobs.mutateAsync(input)}
          previewing={actions.cleanupJobs.isPending}
          confirming={actions.cleanupJobs.isPending}
        />
      )}
    </>
  );
}
