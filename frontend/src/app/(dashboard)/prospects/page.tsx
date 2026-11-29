'use client';
import { useState } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Input } from '@/components/ui/Input';
import { Pagination } from '@/components/ui/Pagination';
import { Select } from '@/components/ui/Select';
import { Skeleton } from '@/components/ui/Skeleton';
import { Table, TableBody, TableHead, Td, Th } from '@/components/ui/Table';
import { STATUS } from '@/config/constants';
import { env } from '@/config/env';
import { useCampaigns } from '@/features/campaigns/hooks/useCampaigns';
import { useProspects } from '@/features/prospects/hooks/useProspects';
export default function ProspectsPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [campaignId, setCampaignId] = useState('');
  const [status, setStatus] = useState('');
  const query = useProspects({ page, limit: env.pageSize, search, campaignId, status });
  const campaigns = useCampaigns();
  const resetPage = () => setPage(1);
  return (
    <>
      <PageHeader title="Prospects" detail="Search and monitor people enrolled in campaigns." />
      <Card className="mb-5 p-4">
        <div className="grid gap-3 md:grid-cols-3">
          <Input
            placeholder="Search name, email, or company"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              resetPage();
            }}
          />
          <Select
            value={campaignId}
            onChange={(event) => {
              setCampaignId(event.target.value);
              resetPage();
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
            value={status}
            onChange={(event) => {
              setStatus(event.target.value);
              resetPage();
            }}
          >
            <option value="">All statuses</option>
            {STATUS.prospect.map((item) => (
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
          title="No prospects found"
          detail="Change your search or filters, or import a CSV into a campaign."
        />
      ) : (
        <Card>
          <Table>
            <TableHead>
              <tr>
                <Th>Name</Th>
                <Th>Email</Th>
                <Th>Company</Th>
                <Th>Current step</Th>
                <Th>Status</Th>
              </tr>
            </TableHead>
            <TableBody>
              {query.data.items.map((prospect) => (
                <tr key={prospect._id}>
                  <Td>
                    {prospect.firstName} {prospect.lastName}
                  </Td>
                  <Td>{prospect.email}</Td>
                  <Td>{prospect.company}</Td>
                  <Td>{prospect.currentStep}</Td>
                  <Td>
                    <Badge value={prospect.status} />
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
    </>
  );
}
