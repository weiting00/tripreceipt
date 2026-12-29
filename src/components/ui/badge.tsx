import * as React from 'react';
import { cn } from '@/lib/utils';

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'default' | 'success' | 'warn' | 'danger' | 'neutral' | 'status' | 'info';
}

export function Badge({ className, variant = 'default', ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2 py-0.5 text-[12px] font-medium leading-5 whitespace-nowrap',
        variant === 'default' && 'bg-surface-container-low text-on-surface',
        variant === 'success' && 'bg-success-container text-on-success-container',
        variant === 'warn' && 'bg-warning-container text-on-warning-container',
        variant === 'danger' && 'bg-error-container text-on-error-container',
        variant === 'neutral' && 'bg-surface-container-low text-on-surface-variant',
        variant === 'status' && 'bg-mushikuriiro-container text-on-surface',
        variant === 'info' && 'bg-tertiary-container text-on-tertiary-container',
        className,
      )}
      {...props}
    />
  );
}
