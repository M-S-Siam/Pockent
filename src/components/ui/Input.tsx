import type { InputHTMLAttributes } from 'react';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export function Input({ label, error, hint, id, className = '', ...props }: InputProps) {
  const inputId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="block text-xs font-medium text-[var(--text-muted)]">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={`w-full min-h-[44px] px-3.5 py-2.5 text-sm text-[var(--text-main)] bg-[var(--bg-elevated)] border rounded-xl transition-colors placeholder:text-[var(--text-muted)]/60 focus:outline-none focus:ring-2 focus:ring-sky-400/30 focus:border-sky-400 ${
          error ? 'border-rose-400 focus:border-rose-500' : 'border-[var(--border-glass)]'
        } ${className}`}
        {...props}
      />
      {hint && !error && <p className="text-xs text-[var(--text-muted)]">{hint}</p>}
      {error && <p className="text-xs font-medium text-rose-400">{error}</p>}
    </div>
  );
}
