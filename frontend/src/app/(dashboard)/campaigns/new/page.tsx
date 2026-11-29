'use client';
import { useRouter } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card } from '@/components/ui/Card';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { CampaignForm } from '@/features/campaigns/components/CampaignForm';
import { createCampaign } from '@/features/campaigns/api';
import { useMailboxes } from '@/features/mailboxes/hooks/useMailboxes';
import { showPromise } from '@/lib/toast';
import { QUERY_KEYS } from '@/config/queryKeys';
import { ROUTES } from '@/config/routes';
import type { CampaignInput } from '@/features/campaigns/schemas';
export default function NewCampaignPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useMailboxes();
  const submit = (input: CampaignInput) =>
    showPromise(createCampaign(input), {
      loading: 'Creating draft…',
      success: 'Draft created',
    }).then((campaign) => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEYS.campaigns });
      router.replace(`${ROUTES.campaigns}/${campaign._id}`);
    });
  return (
    <>
      <PageHeader
        title="New campaign"
        detail="Create a draft sequence before importing prospects."
      />
      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : isLoading ? (
        <Skeleton className="h-96" />
      ) : (
        <Card className="p-5 sm:p-7">
          <CampaignForm mailboxes={data ?? []} onSubmit={submit} />
        </Card>
      )}
    </>
  );
}
