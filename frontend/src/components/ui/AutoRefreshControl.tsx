'use client';

import { useId, useState } from 'react';
import { ChevronDown, RefreshCw } from 'lucide-react';
import { AUTO_REFRESH } from '@/config/constants';
import { Button } from './Button';
import { Modal } from './Modal';
import { Select } from './Select';

export function AutoRefreshControl({
  interval,
  onChange,
  onRefresh,
  isRefreshing = false,
}: {
  interval: number | false;
  onChange: (interval: number | false) => void;
  onRefresh: () => void;
  isRefreshing?: boolean;
}) {
  const id = useId();
  const [menuOpen, setMenuOpen] = useState(false);
  const [showDialog, setShowDialog] = useState(false);
  const [pendingInterval, setPendingInterval] = useState(
    typeof interval === 'number' ? interval : AUTO_REFRESH.defaultIntervalMs,
  );
  const enabled = typeof interval === 'number';

  const handleToggle = (checked: boolean) => {
    if (!checked) {
      onChange(false);
      return;
    }
    setPendingInterval(typeof interval === 'number' ? interval : AUTO_REFRESH.defaultIntervalMs);
    setShowDialog(true);
  };

  return (
    <>
      <div className="relative inline-flex">
        <Button
          variant="secondary"
          className="rounded-r-none"
          disabled={isRefreshing}
          onClick={onRefresh}
        >
          <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
          Refresh
        </Button>
        <Button
          variant="secondary"
          className="-ml-px rounded-l-none px-2"
          aria-label="Configure auto refresh"
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((isOpen) => !isOpen)}
        >
          <ChevronDown size={16} />
        </Button>
        {menuOpen && (
          <div className="absolute right-0 top-full z-20 mt-2 w-60 rounded-lg border border-slate-200 bg-white p-3 shadow-lg">
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700">
              <input
                id={id}
                type="checkbox"
                checked={enabled}
                onChange={(event) => {
                  setMenuOpen(false);
                  handleToggle(event.target.checked);
                }}
                className="h-4 w-4 rounded border-slate-300 accent-slate-900"
              />
              Auto refresh
            </label>
            <p className="mt-2 text-xs text-slate-500">
              {enabled
                ? `Refreshing every ${AUTO_REFRESH.options.find((option) => option.intervalMs === interval)?.label.replace('Every ', '') ?? 'selected interval'}.`
                : 'Choose an interval after enabling auto refresh.'}
            </p>
          </div>
        )}
      </div>
      {showDialog && (
        <Modal title="Configure auto refresh" onClose={() => setShowDialog(false)}>
          <p className="text-sm text-slate-600">
            Choose how often this table should request the latest data.
          </p>
          <label className="mt-5 block text-sm font-medium">
            Refresh interval
            <Select
              className="mt-1.5"
              value={pendingInterval}
              onChange={(event) => setPendingInterval(Number(event.target.value))}
            >
              {AUTO_REFRESH.options.map((option) => (
                <option key={option.intervalMs} value={option.intervalMs}>
                  {option.label}
                </option>
              ))}
            </Select>
          </label>
          <div className="mt-6 flex justify-end gap-3">
            <Button variant="secondary" onClick={() => setShowDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                onChange(pendingInterval);
                setShowDialog(false);
              }}
            >
              Enable auto refresh
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
