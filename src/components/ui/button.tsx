import * as React from 'react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'success';
  size?: 'default' | 'sm' | 'icon';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', ...props }, ref) => (
    <button
      ref={ref}
      className={cn(
        'relative inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors duration-state-change ease-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]',
        variant === 'default' && 'bg-primary text-primary-foreground hover:bg-primary/90',
        variant === 'secondary' && 'bg-secondary-container text-on-secondary-container hover:bg-secondary-container/90',
        variant === 'outline' && 'border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container',
        variant === 'ghost' && 'text-on-surface-variant hover:bg-surface-container hover:text-on-surface',
        variant === 'destructive' && 'bg-error text-on-error hover:bg-error/90',
        variant === 'success' && 'bg-success text-on-success hover:bg-success/90',
        size === 'default' && 'min-h-[44px] px-4 py-2 text-sm',
        size === 'sm' && 'min-h-[44px] px-2.5 py-1.5 text-xs',
        size === 'icon' && 'w-11 h-11 p-0',
        className,
      )}
      {...props}
    />
  ),
);
Button.displayName = 'Button';
