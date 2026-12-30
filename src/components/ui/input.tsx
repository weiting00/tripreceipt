import * as React from 'react';
import { cn } from '@/lib/utils';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      className={cn(
        'flex h-11 w-full min-w-0 rounded-lg border border-outline-variant bg-surface-container-lowest px-2.5 py-1.5 font-body text-body-md text-on-surface placeholder:text-on-surface-variant focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 tabular-nums',
        className,
      )}
      {...props}
    />
  ),
);
Input.displayName = 'Input';
