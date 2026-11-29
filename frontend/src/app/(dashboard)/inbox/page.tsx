'use client';
import { useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { AutoRefreshControl } from '@/components/ui/AutoRefreshControl';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Modal } from '@/components/ui/Modal';
import { Pagination } from '@/components/ui/Pagination';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { Table, TableBody, TableHead, Td, Th } from '@/components/ui/Table';
import { INBOX_DETAIL, STATUS } from '@/config/constants';
import { env } from '@/config/env';
import { useCampaigns } from '@/features/campaigns/hooks/useCampaigns';
import { EmailBodyPreview } from '@/features/inbox/components/EmailBodyPreview';
import { useReplies } from '@/features/inbox/hooks/useReplies';
import { formatDateTime } from '@/lib/utils';
import type { Reply } from '@/types/api';
export default function InboxPage() {
  const [page, setPage] = useState(1);
  const [campaignId, setCampaignId] = useState('');
  const [classification, setClassification] = useState('');
  const [selected, setSelected] = useState<Reply | null>(null);
  const [showFullOriginal, setShowFullOriginal] = useState(false);
  const [refreshInterval, setRefreshInterval] = useState<number | false>(false);
  const query = useReplies(
    { page, limit: env.pageSize, campaignId, classification },
    refreshInterval,
  );
  const campaigns = useCampaigns();
  return (
    <>
      <PageHeader
        title="Inbox"
        detail="Replies matched to active outreach campaigns."
        actions={
          <AutoRefreshControl
            interval={refreshInterval}
            onChange={setRefreshInterval}
            onRefresh={() => query.refetch()}
            isRefreshing={query.isFetching}
          />
        }
      />
      <Card className="mb-5 p-4">
        <div className="grid gap-3 md:grid-cols-2">
          <Select
            value={campaignId}
            onChange={(event) => {
              setCampaignId(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All campaigns</option>
            {campaigns.data?.map((campaign) => (
              <option value={campaign._id} key={campaign._id}>
                {campaign.name}
              </option>
            ))}
          </Select>
          <Select
            value={classification}
            onChange={(event) => {
              setClassification(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All classifications</option>
            {STATUS.classification.map((item) => (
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
      ) : !query.data?.items.length ? (
        <EmptyState
          title="No matched replies"
          detail="Replies from prospects will appear here after the webhook processes them."
        />
      ) : (
        <Card>
          <Table scrollable>
            <TableHead>
              <tr>
                <Th>From</Th>
                <Th>Subject</Th>
                <Th>Snippet</Th>
                <Th>Received</Th>
                <Th>Classification</Th>
              </tr>
            </TableHead>
            <TableBody>
              {query.data.items.map((reply) => (
                <tr
                  className="cursor-pointer hover:bg-slate-50"
                  tabIndex={0}
                  onClick={() => {
                    setSelected(reply);
                    setShowFullOriginal(false);
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      setSelected(reply);
                      setShowFullOriginal(false);
                    }
                  }}
                  key={reply._id}
                >
                  <Td>{reply.from}</Td>
                  <Td>{reply.subject ?? '—'}</Td>
                  <Td className="max-w-xs truncate">{reply.snippet ?? reply.body ?? '—'}</Td>
                  <Td>{formatDateTime(reply.receivedAt)}</Td>
                  <Td>
                    <Badge value={reply.classification} />
                  </Td>
                </tr>
              ))}
            </TableBody>
          </Table>
          <Pagination
            page={query.data.page}
            limit={query.data.limit}
            total={query.data.total}
            onChange={setPage}
          />
        </Card>
      )}
      {selected && (
        <Modal title={selected.subject ?? 'Reply'} onClose={() => setSelected(null)}>
          <div className="space-y-3 text-sm">
            <p>
              <strong>From:</strong> {selected.from}
            </p>
            <p>
              <strong>Received:</strong> {formatDateTime(selected.receivedAt)}
            </p>
            <Badge value={selected.classification} />
            <p className="whitespace-pre-wrap rounded-lg bg-slate-50 p-4">
              {selected.strippedBody ?? selected.snippet ?? INBOX_DETAIL.missingContentMessage}
            </p>
            <Button variant="secondary" onClick={() => setShowFullOriginal((showing) => !showing)}>
              {showFullOriginal
                ? INBOX_DETAIL.hideFullOriginalLabel
                : INBOX_DETAIL.fullOriginalLabel}
            </Button>
            {showFullOriginal && (
              <div className="space-y-2">
                <h3 className="font-medium">{INBOX_DETAIL.fullOriginalHeading}</h3>
                <EmailBodyPreview
                  body={selected.body ?? selected.snippet ?? INBOX_DETAIL.missingContentMessage}
                />
              </div>
            )}
          </div>
        </Modal>
      )}
    </>
  );
}
