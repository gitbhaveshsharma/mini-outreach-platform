'use client';
import { useRef, useState } from 'react';
import { Upload } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { UI } from '@/config/constants';
import { importProspects } from '../api';
import type { ImportReport } from '@/types/api';
import { showPromise, toast } from '@/lib/toast';
export function CsvImportPanel({
  campaignId,
  onComplete,
}: {
  campaignId: string;
  onComplete: () => void;
}) {
  const ref = useRef<HTMLInputElement>(null);
  const [report, setReport] = useState<ImportReport | null>(null);
  const [uploading, setUploading] = useState(false);
  const upload = async (file?: File) => {
    if (!file) return;
    if (file.type !== UI.csvMimeType && !file.name.endsWith('.csv'))
      return void toast.error('Choose a CSV file.');
    if (file.size > UI.maximumUploadBytes) return void toast.error('The CSV file is too large.');
    setUploading(true);
    try {
      const result = await showPromise(importProspects(campaignId, file), {
        loading: 'Importing prospects…',
        success: 'Import complete',
      });
      setReport(result);
      onComplete();
    } finally {
      setUploading(false);
    }
  };
  return (
    <Card className="p-5">
      <h2 className="font-semibold">Import prospects</h2>
      <p className="mt-1 text-sm text-slate-500">
        CSV columns: firstName, lastName, email, company, title.
      </p>
      <input
        ref={ref}
        className="sr-only"
        type="file"
        accept=".csv,text/csv"
        onChange={(event) => upload(event.target.files?.[0])}
      />
      <Button
        className="mt-4"
        variant="secondary"
        disabled={uploading}
        onClick={() => ref.current?.click()}
      >
        <Upload size={16} /> Choose CSV
      </Button>
      {report && (
        <div className="mt-5 rounded-lg bg-slate-50 p-4 text-sm">
          <div className="grid grid-cols-3 gap-3">
            <p>
              <span className="block text-slate-500">Imported</span>
              <strong>{report.imported}</strong>
            </p>
            <p>
              <span className="block text-slate-500">Duplicates</span>
              <strong>{report.duplicates}</strong>
            </p>
            <p>
              <span className="block text-slate-500">Invalid rows</span>
              <strong>{report.invalidRows.length}</strong>
            </p>
          </div>
          {report.invalidRows.length > 0 && (
            <ul className="mt-4 list-disc space-y-1 pl-5 text-rose-700">
              {report.invalidRows.map((row) => (
                <li key={row.row}>
                  Row {row.row}: {row.reason}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </Card>
  );
}
