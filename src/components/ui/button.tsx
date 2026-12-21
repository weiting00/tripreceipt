import * as React from 'react';
import { cn } from '@/lib/utils';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'default' | 'outline' | 'ghost' | 'destructive' | 'success';
  size?: 'default' | 'sm' | 'icon';
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', ...props }, ref) => (
    <button
      ref={ref}
      className={cn(
        'relative inline-flex items-center justify-center gap-1.5 rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/30 disabled:pointer-events-none disabled:opacity-50 active:scale-[0.98]',
        variant === 'default' && 'bg-primary text-primary-foreground hover:bg-primary/90',
        variant === 'outline' && 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-100',
        variant === 'ghost' && 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
        variant === 'destructive' && 'bg-danger text-white hover:bg-danger/90',
        variant === 'success' && 'bg-success text-white hover:bg-success/90',
        size === 'default' && 'min-h-[44px] px-4 py-2 text-sm',
        size === 'sm' && 'min-h-[36px] px-2.5 py-1.5 text-xs',
        size === 'icon' && 'w-11 h-11 p-0',
        className,
      )}
      {...props}
    />
  ),
);
Button.displayName = 'Button';
