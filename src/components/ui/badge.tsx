import * as React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warn' | 'danger' | 'neutral';
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium leading-5 whitespace-nowrap',
        variant === 'default' && 'bg-blue-50 text-blue-700',
        variant === 'success' && 'bg-green-50 text-green-700',
        variant === 'warn' && 'bg-amber-50 text-amber-700',
        variant === 'danger' && 'bg-red-50 text-red-700',
        variant === 'neutral' && 'bg-slate-100 text-slate-600',
        className,
      )}
      {...props}
    />
  );
}
