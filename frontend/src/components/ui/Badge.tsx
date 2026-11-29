import { BADGE_STYLES } from '@/config/constants';
export function Badge({ value }: { value: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${BADGE_STYLES[value] ?? 'bg-slate-100 text-slate-700'}`}
    >
      {value.replaceAll('_', ' ')}
    </span>
  );
}
