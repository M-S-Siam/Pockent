import { useId } from 'react';

interface ProgressRingProps {
  percent: number;
  size?: number;
  strokeWidth?: number;
  variant?: 'blue-purple' | 'amber' | 'emerald';
  label?: string;
  sublabel?: string;
}

export function ProgressRing({
  percent,
  size = 84,
  strokeWidth = 8,
  variant = 'blue-purple',
  label,
  sublabel,
}: ProgressRingProps) {
  const gradId = useId();
  const clamped = Math.max(0, Math.min(100, Math.round(percent)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  const stops =
    variant === 'amber'
      ? ['#fb923c', '#facc15']
      : variant === 'emerald'
        ? ['#34d399', '#38bdf8']
        : ['#38bdf8', '#a855f7'];

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={stops[0]} />
            <stop offset="100%" stopColor={stops[1]} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="transparent"
          stroke={`url(#${gradId})`}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="transition-all duration-500"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="text-sm font-bold tabular-nums text-[var(--text-main)]">
          {label ?? `${clamped}%`}
        </span>
        {sublabel && <span className="text-[10px] text-[var(--text-muted)]">{sublabel}</span>}
      </div>
    </div>
  );
}
