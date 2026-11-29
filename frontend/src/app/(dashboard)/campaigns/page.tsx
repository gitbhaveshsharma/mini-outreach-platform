'use client';
import Link from 'next/link';
import { Plus } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { Table, TableBody, TableHead, Td, Th } from '@/components/ui/Table';
import { useCampaigns } from '@/features/campaigns/hooks/useCampaigns';
import { ROUTES } from '@/config/routes';
import { formatDateTime } from '@/lib/utils';
export default function CampaignsPage() {
  const { data, isLoading, isError, refetch } = useCampaigns();
  return (
    <>
      <PageHeader
        title="Campaigns"
        detail="Create drafts, import prospects, and activate sequences."
        actions={
          <Link href={ROUTES.campaignNew}>
            <Button>
              <Plus size={16} /> New campaign
            </Button>
          </Link>
        }
      />
      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : isLoading ? (
        <Skeleton className="h-48" />
      ) : !data?.length ? (
        <EmptyState
          title="No campaigns yet"
          detail="Create a draft campaign to set up your first outreach sequence."
          action={
            <Link href={ROUTES.campaignNew}>
              <Button>Create campaign</Button>
            </Link>
          }
        />
      ) : (
        <Card>
          <Table>
            <TableHead>
              <tr>
                <Th>Name</Th>
                <Th>Status</Th>
                <Th>Steps</Th>
                <Th>Created</Th>
              </tr>
            </TableHead>
            <TableBody>
              {data.map((campaign) => (
                <tr key={campaign._id} className="hover:bg-slate-50">
                  <Td>
                    <Link
                      className="font-semibold text-slate-900 hover:underline"
                      href={`/campaigns/${campaign._id}`}
                    >
                      {campaign.name}
                    </Link>
                  </Td>
                  <Td>
                    <Badge value={campaign.status} />
                  </Td>
                  <Td>{campaign.steps.length}</Td>
                  <Td>{formatDateTime(campaign.createdAt)}</Td>
                </tr>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
    </>
  );
}
