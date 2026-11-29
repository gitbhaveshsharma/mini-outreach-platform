'use client';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link2, Trash2 } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { ErrorState } from '@/components/ui/ErrorState';
import { Skeleton } from '@/components/ui/Skeleton';
import { Table, TableBody, TableHead, Td, Th } from '@/components/ui/Table';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { useMailboxes } from '@/features/mailboxes/hooks/useMailboxes';
import { disconnectMailbox, getConnectUrl } from '@/features/mailboxes/api';
import { showPromise } from '@/lib/toast';
import { QUERY_KEYS } from '@/config/queryKeys';
import type { Mailbox } from '@/types/api';
export default function MailboxesPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useMailboxes();
  const [target, setTarget] = useState<Mailbox | null>(null);
  const [busy, setBusy] = useState(false);
  const connect = () =>
    showPromise(getConnectUrl(), {
      loading: 'Preparing secure connection…',
      success: 'Opening Nylas…',
    }).then(({ url }) => window.location.assign(url));
  const disconnect = async () => {
    if (!target) return;
    setBusy(true);
    try {
      await showPromise(disconnectMailbox(target._id), {
        loading: 'Disconnecting mailbox…',
        success: 'Mailbox disconnected',
      });
      await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.mailboxes });
      setTarget(null);
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <PageHeader
        title="Mailboxes"
        detail="Connect the mailbox used to send campaign emails."
        actions={
          <Button onClick={connect}>
            <Link2 size={16} /> Connect mailbox
          </Button>
        }
      />
      {isError ? (
        <ErrorState onRetry={() => refetch()} />
      ) : isLoading ? (
        <Skeleton className="h-36" />
      ) : !data?.length ? (
        <EmptyState
          title="No mailbox connected"
          detail="Connect a Nylas mailbox before creating a campaign."
          action={<Button onClick={connect}>Connect mailbox</Button>}
        />
      ) : (
        <Card>
          <Table>
            <TableHead>
              <tr>
                <Th>Email</Th>
                <Th>Provider</Th>
                <Th>Status</Th>
                <Th>Actions</Th>
              </tr>
            </TableHead>
            <TableBody>
              {data.map((mailbox) => (
                <tr key={mailbox._id}>
                  <Td>{mailbox.email}</Td>
                  <Td className="capitalize">{mailbox.provider}</Td>
                  <Td>
                    <Badge value={mailbox.status} />
                  </Td>
                  <Td>
                    <Button variant="ghost" onClick={() => setTarget(mailbox)}>
                      <Trash2 size={16} /> Disconnect
                    </Button>
                  </Td>
                </tr>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
      {target && (
        <ConfirmDialog
          title="Disconnect mailbox?"
          message={`This disconnects ${target.email} from the outreach platform.`}
          confirmText="Disconnect"
          onConfirm={disconnect}
          onClose={() => setTarget(null)}
          loading={busy}
        />
      )}
    </>
  );
}
