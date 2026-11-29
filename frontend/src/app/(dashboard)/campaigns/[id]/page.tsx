'use client';
import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit3, Play } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { Table, TableBody, TableHead, Td, Th } from '@/components/ui/Table';
import { CampaignForm } from '@/features/campaigns/components/CampaignForm';
import { activateCampaign, getCampaignProspects, updateCampaign } from '@/features/campaigns/api';
import { useCampaign } from '@/features/campaigns/hooks/useCampaigns';
import { useMailboxes } from '@/features/mailboxes/hooks/useMailboxes';
import { CsvImportPanel } from '@/features/prospects/components/CsvImportPanel';
import { QUERY_KEYS } from '@/config/queryKeys';
import { showPromise } from '@/lib/toast';
import type { CampaignInput } from '@/features/campaigns/schemas';
export default function CampaignDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const campaignQuery = useCampaign(params.id);
  const mailboxesQuery = useMailboxes();
  const prospectsQuery = useQuery({
    queryKey: QUERY_KEYS.prospects({ campaignId: params.id }),
    queryFn: () => getCampaignProspects(params.id),
  });
  if (campaignQuery.isLoading || mailboxesQuery.isLoading) return <Skeleton className="h-96" />;
  if (campaignQuery.isError || !campaignQuery.data || mailboxesQuery.isError)
    return (
      <ErrorState
        onRetry={() => {
          void campaignQuery.refetch();
          void mailboxesQuery.refetch();
        }}
      />
    );
  const { campaign, counts } = campaignQuery.data;
  const save = (input: CampaignInput) =>
    showPromise(updateCampaign(campaign._id, input), {
      loading: 'Saving draft…',
      success: 'Draft saved',
    }).then(() => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.campaign(campaign._id) });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.campaigns });
      setEditing(false);
    });
  const activate = () =>
    showPromise(activateCampaign(campaign._id), {
      loading: 'Activating campaign…',
      success: 'Campaign activated',
    }).then(() => {
      setConfirming(false);
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.campaign(campaign._id) });
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.campaigns });
    });
  return (
    <>
      <PageHeader
        title={campaign.name}
        detail={`${counts.prospects} prospects · ${counts.jobs} jobs`}
        actions={
          campaign.status === 'draft' ? (
            <>
              <Button variant="secondary" onClick={() => setEditing(!editing)}>
                <Edit3 size={16} /> {editing ? 'Close edit' : 'Edit draft'}
              </Button>
              <Button onClick={() => setConfirming(true)}>
                <Play size={16} /> Activate
              </Button>
            </>
          ) : (
            <Badge value={campaign.status} />
          )
        }
      />
      {editing && (
        <Card className="mb-6 p-5 sm:p-7">
          <CampaignForm initial={campaign} mailboxes={mailboxesQuery.data ?? []} onSubmit={save} />
        </Card>
      )}
      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="font-semibold">Sequence</h2>
            <ol className="mt-4 space-y-4">
              {campaign.steps.map((step) => (
                <li className="rounded-lg border border-slate-200 p-4" key={step.order}>
                  <div className="flex justify-between gap-4">
                    <strong>Step {step.order}</strong>
                    <span className="text-sm text-slate-500">{step.delayMinutes} minute delay</span>
                  </div>
                  <p className="mt-3 font-medium">{step.subject}</p>
                  <p className="mt-2 whitespace-pre-wrap text-sm text-slate-600">{step.body}</p>
                </li>
              ))}
            </ol>
          </Card>
          <Card>
            <div className="border-b border-slate-200 px-4 py-4">
              <h2 className="font-semibold">Prospects</h2>
            </div>
            {prospectsQuery.isError ? (
              <div className="p-4">
                <ErrorState onRetry={() => prospectsQuery.refetch()} />
              </div>
            ) : !prospectsQuery.data?.items.length ? (
              <div className="p-4">
                <EmptyState
                  title="No prospects imported"
                  detail="Import a controlled CSV before activating this campaign."
                />
              </div>
            ) : (
              <Table>
                <TableHead>
                  <tr>
                    <Th>Name</Th>
                    <Th>Email</Th>
                    <Th>Company</Th>
                    <Th>Step</Th>
                    <Th>Status</Th>
                  </tr>
                </TableHead>
                <TableBody>
                  {prospectsQuery.data.items.map((prospect) => (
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
            )}
          </Card>
        </div>
        <CsvImportPanel
          campaignId={campaign._id}
          onComplete={() => {
            void prospectsQuery.refetch();
            void campaignQuery.refetch();
          }}
        />
      </div>
      {confirming && (
        <ConfirmDialog
          title="Activate this campaign?"
          message="The first email jobs will be queued for each imported prospect. Ensure your CSV uses inboxes you control."
          confirmText="Activate campaign"
          onConfirm={activate}
          onClose={() => setConfirming(false)}
        />
      )}
    </>
  );
}
