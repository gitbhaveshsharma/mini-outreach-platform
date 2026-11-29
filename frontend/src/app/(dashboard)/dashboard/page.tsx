'use client';
import { RefreshCw, Users, Send, Inbox, HeartHandshake, TriangleAlert, Radio } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Skeleton } from '@/components/ui/Skeleton';
import { ErrorState } from '@/components/ui/ErrorState';
import { useDashboard } from '@/features/dashboard/hooks/useDashboard';
const metrics = [
  ['Total prospects', 'totalProspects', Users],
  ['Sent emails', 'sentEmails', Send],
  ['Replies', 'replies', Inbox],
  ['Interested replies', 'interestedReplies', HeartHandshake],
  ['Failed sends', 'failedSends', TriangleAlert],
  ['Active campaigns', 'activeCampaigns', Radio],
] as const;
export default function DashboardPage() {
  const { data, isLoading, isError, refetch, isFetching } = useDashboard();
  return (
    <>
      <PageHeader
        title="Dashboard"
        detail="A quick view of your outreach activity."
        actions={
          <Button variant="secondary" disabled={isFetching} onClick={() => refetch()}>
            <RefreshCw size={16} /> Refresh
          </Button>
        }
      />
      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {metrics.map(([label, key, Icon]) => (
            <Card key={key} className="p-5">
              {isLoading ? (
                <Skeleton className="h-20" />
              ) : (
                <>
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="text-sm font-medium">{label}</span>
                    <Icon size={18} />
                  </div>
                  <p className="mt-3 text-3xl font-bold">{data?.[key] ?? 0}</p>
                </>
              )}
            </Card>
          ))}
        </div>
      )}
      <Card className="mt-5 p-5">
        <p className="text-sm font-medium text-slate-600">Simulated sends</p>
        <p className="mt-2 text-2xl font-bold">{data?.simulatedEmails ?? 0}</p>
        <p className="mt-1 text-sm text-slate-500">Created while dry-run mode is enabled.</p>
      </Card>
    </>
  );
}
