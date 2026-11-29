import { forwardRef, type SelectHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';
export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className, children, ...props }, ref) {
    return (
      <select
        ref={ref}
        className={cn(
          'min-h-10 w-full rounded-lg border border-slate-300 bg-white px-3 text-sm outline-none focus:border-slate-700 focus:ring-2 focus:ring-slate-200',
          className,
        )}
        {...props}
      >
        {children}
      </select>
    );
  },
);
