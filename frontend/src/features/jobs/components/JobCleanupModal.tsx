'use client';

import { useState } from 'react';
import { JOB_CLEANUP, JOB_STATUS } from '@/config/constants';
import { env } from '@/config/env';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Select } from '@/components/ui/Select';
import { toast } from '@/lib/toast';
import type { Campaign, JobCleanupInput } from '@/types/api';

type Props = {
  campaigns: Campaign[];
  onClose: () => void;
  onPreview: (input: JobCleanupInput) => Promise<{ matched: number } | { deleted: number }>;
  onConfirm: (input: JobCleanupInput) => Promise<{ matched: number } | { deleted: number }>;
  previewing: boolean;
  confirming: boolean;
};

export function JobCleanupModal({
  campaigns,
  onClose,
  onPreview,
  onConfirm,
  previewing,
  confirming,
}: Props) {
  const [failed, setFailed] = useState(true);
  const [cancelled, setCancelled] = useState(true);
  const [olderThanMinutes, setOlderThanMinutes] = useState(
    String(env.cleanupDefaultOlderThanMinutes),
  );
  const [campaignId, setCampaignId] = useState('');
  const [matched, setMatched] = useState<number | null>(null);

  const statuses = [
    ...(failed ? [JOB_STATUS.failed] : []),
    ...(cancelled ? [JOB_STATUS.cancelled] : []),
  ] as JobCleanupInput['statuses'];
  const minutes = Number(olderThanMinutes);
  const isValid =
    statuses.length > 0 &&
    Number.isInteger(minutes) &&
    minutes >= JOB_CLEANUP.minimumOlderThanMinutes;
  const input = (dryRun: boolean): JobCleanupInput => ({
    statuses,
    olderThanMinutes: minutes,
    ...(campaignId ? { campaignId } : {}),
    dryRun,
  });
  const resetPreview = () => setMatched(null);

  const preview = async () => {
    if (!isValid) {
      toast.error(JOB_CLEANUP.selectAtLeastOneMessage);
      return;
    }
    const result = await onPreview(input(true));
    setMatched('matched' in result ? result.matched : 0);
  };

  const confirm = async () => {
    await toast.promise(onConfirm(input(false)), {
      loading: JOB_CLEANUP.cleanupLoadingMessage,
      success: (data) => {
        const deleted = 'deleted' in data ? data.deleted : 0;
        return JOB_CLEANUP.cleanupSuccessMessage(deleted);
      },
      error: (error: Error) => error.message,
    });
    onClose();
  };

  return (
    <Modal title={JOB_CLEANUP.cleanUpTitle} onClose={onClose}>
      <div className="space-y-5 text-sm">
        <fieldset>
          <legend className="font-medium text-slate-900">{JOB_CLEANUP.statusLegend}</legend>
          <div className="mt-2 flex gap-4">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={failed}
                onChange={(event) => {
                  setFailed(event.target.checked);
                  resetPreview();
                }}
              />
              {JOB_CLEANUP.failedLabel}
            </label>
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={cancelled}
                onChange={(event) => {
                  setCancelled(event.target.checked);
                  resetPreview();
                }}
              />
              {JOB_CLEANUP.cancelledLabel}
            </label>
          </div>
        </fieldset>
        <label className="block font-medium text-slate-900">
          {JOB_CLEANUP.olderThanLabel}
          <Input
            className="mt-1.5"
            type="number"
            min={JOB_CLEANUP.minimumOlderThanMinutes}
            value={olderThanMinutes}
            onChange={(event) => {
              setOlderThanMinutes(event.target.value);
              resetPreview();
            }}
          />
        </label>
        <label className="block font-medium text-slate-900">
          {JOB_CLEANUP.campaignLabel}
          <Select
            className="mt-1.5"
            value={campaignId}
            onChange={(event) => {
              setCampaignId(event.target.value);
              resetPreview();
            }}
          >
            <option value="">{JOB_CLEANUP.allCampaignsLabel}</option>
            {campaigns.map((campaign) => (
              <option key={campaign._id} value={campaign._id}>
                {campaign.name}
              </option>
            ))}
          </Select>
        </label>
        {matched !== null && (
          <p className="rounded-lg bg-slate-50 px-3 py-2 text-slate-700">
            {matched === 0
              ? JOB_CLEANUP.nothingToCleanUpMessage
              : JOB_CLEANUP.previewMessage(matched)}
          </p>
        )}
        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={onClose}>
            {JOB_CLEANUP.cancelLabel}
          </Button>
          <Button
            variant="secondary"
            disabled={!isValid || previewing}
            onClick={() => void preview()}
          >
            {JOB_CLEANUP.cleanUpPreviewLabel}
          </Button>
          <Button
            variant="danger"
            disabled={matched === null || matched === 0 || confirming}
            onClick={() => void confirm()}
          >
            {JOB_CLEANUP.cleanUpConfirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
