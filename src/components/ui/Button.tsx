import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
}

const variantClasses: Record<Variant, string> = {
  primary:
    'bg-sky-500 text-slate-950 font-semibold hover:bg-sky-400 active:bg-sky-600 shadow-lg shadow-sky-500/20 focus-visible:ring-sky-400',
  secondary:
    'bg-[var(--bg-elevated)] text-[var(--text-main)] border border-[var(--border-glass)] hover:opacity-90 focus-visible:ring-sky-400',
  ghost:
    'bg-transparent text-[var(--text-muted)] hover:text-[var(--text-main)] hover:bg-[var(--bg-elevated)] focus-visible:ring-sky-400',
  danger:
    'bg-rose-500/90 text-white hover:bg-rose-500 focus-visible:ring-rose-500',
};

const sizeClasses: Record<Size, string> = {
  sm: 'min-h-[36px] px-3 text-xs font-medium rounded-xl',
  md: 'min-h-[44px] px-4 text-sm font-medium rounded-xl',
  lg: 'min-h-[48px] px-5 text-base font-semibold rounded-xl',
};

export function Button({
  variant = 'primary',
  size = 'md',
  className = '',
  disabled,
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 transition-all focus-visible:outline-none focus-visible:ring-2 disabled:opacity-50 disabled:pointer-events-none cursor-pointer ${variantClasses[variant]} ${sizeClasses[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}
