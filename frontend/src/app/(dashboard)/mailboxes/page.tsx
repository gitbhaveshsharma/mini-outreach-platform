'use client';
import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Link2, RefreshCw, Trash2 } from 'lucide-react';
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
import { MAILBOX_ACTION } from '@/config/constants';
import type { Mailbox } from '@/types/api';

type PendingAction = 'disconnect' | 'delete';

export default function MailboxesPage() {
  const queryClient = useQueryClient();
  const { data, isLoading, isError, refetch } = useMailboxes();
  const [target, setTarget] = useState<Mailbox | null>(null);
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [busy, setBusy] = useState(false);
  const connect = (mailboxId?: string) =>
    showPromise(getConnectUrl(mailboxId), {
      loading: mailboxId ? MAILBOX_ACTION.reconnectLoading : MAILBOX_ACTION.connectLoading,
      success: MAILBOX_ACTION.reconnectSuccess,
    }).then(({ url }) => window.location.assign(url));
  const submitAction = async () => {
    if (!target || !pendingAction) return;
    const deleting = pendingAction === 'delete';
    setBusy(true);
    try {
      await showPromise(disconnectMailbox(target._id), {
        loading: deleting ? MAILBOX_ACTION.deleteLoading : MAILBOX_ACTION.disconnectLoading,
        success: deleting ? MAILBOX_ACTION.deleteSuccess : MAILBOX_ACTION.disconnectSuccess,
      });
      await queryClient.invalidateQueries({ queryKey: QUERY_KEYS.mailboxes });
      setTarget(null);
      setPendingAction(null);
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
          <Button onClick={() => connect()}>
            <Link2 size={16} /> {MAILBOX_ACTION.connect}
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
          action={<Button onClick={() => connect()}>{MAILBOX_ACTION.connect}</Button>}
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
                    {mailbox.status === MAILBOX_ACTION.connected ? (
                      <Button
                        variant="ghost"
                        onClick={() => {
                          setTarget(mailbox);
                          setPendingAction('disconnect');
                        }}
                      >
                        <Trash2 size={16} /> {MAILBOX_ACTION.disconnect}
                      </Button>
                    ) : mailbox.status === MAILBOX_ACTION.disconnected ? (
                      <div className="flex flex-wrap gap-2">
                        <Button variant="ghost" onClick={() => connect(mailbox._id)}>
                          <RefreshCw size={16} /> {MAILBOX_ACTION.reconnect}
                        </Button>
                        <Button
                          variant="ghost"
                          className="text-rose-700 hover:bg-rose-50"
                          onClick={() => {
                            setTarget(mailbox);
                            setPendingAction('delete');
                          }}
                        >
                          <Trash2 size={16} /> {MAILBOX_ACTION.delete}
                        </Button>
                      </div>
                    ) : (
                      '—'
                    )}
                  </Td>
                </tr>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}
      {target && pendingAction && (
        <ConfirmDialog
          title={
            pendingAction === 'delete' ? MAILBOX_ACTION.deleteTitle : MAILBOX_ACTION.disconnectTitle
          }
          message={
            pendingAction === 'delete'
              ? MAILBOX_ACTION.deleteMessage(target.email)
              : MAILBOX_ACTION.disconnectMessage(target.email)
          }
          confirmText={
            pendingAction === 'delete' ? MAILBOX_ACTION.delete : MAILBOX_ACTION.disconnect
          }
          onConfirm={submitAction}
          onClose={() => {
            setTarget(null);
            setPendingAction(null);
          }}
          loading={busy}
        />
      )}
    </>
  );
}
