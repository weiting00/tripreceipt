import * as React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warn' | 'danger' | 'neutral';
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-[12px] font-medium leading-5 whitespace-nowrap',
        variant === 'default' && 'bg-slate-100 text-slate-800',
        variant === 'success' && 'bg-success-soft text-success',
        variant === 'warn' && 'bg-warn-soft text-warn',
        variant === 'danger' && 'bg-danger-soft text-danger',
        variant === 'neutral' && 'bg-slate-100 text-slate-600',
        className,
      )}
      {...props}
    />
  );
}
