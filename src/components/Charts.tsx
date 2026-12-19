import React from 'react';
import type { GapStatus } from '../types';

interface RadialGaugeProps {
  value: number;
  size?: number;
  strokeWidth?: number;
  label?: string;
}

export const RadialGauge: React.FC<RadialGaugeProps> = ({
  value,
  size = 128,
  strokeWidth = 10,
  label = 'Readiness',
}) => {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-slate-200 dark:text-slate-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          className="text-sky-600 dark:text-sky-400 transition-[stroke-dashoffset] duration-500 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
          {clamped}%
        </span>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">{label}</span>
      </div>
    </div>
  );
};

interface SplitDonutChartProps {
  technical: number;
  soft: number;
  size?: number;
}

export const SplitDonutChart: React.FC<SplitDonutChartProps> = ({ technical, soft, size = 128 }) => {
  const total = technical + soft;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const techFraction = total > 0 ? technical / total : 0;
  const techDash = techFraction * circumference;
  const softDash = total > 0 ? circumference - techDash : 0;

  return (
    <div className="relative inline-flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-slate-200 dark:text-slate-800"
        />
        {total > 0 && (
          <>
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth={strokeWidth}
              strokeDasharray={`${techDash} ${circumference}`}
              className="text-sky-600 dark:text-sky-400"
            />
            {soft > 0 && (
              <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth={strokeWidth}
                strokeDasharray={`${softDash} ${circumference}`}
                strokeDashoffset={-techDash}
                className="text-emerald-600 dark:text-emerald-400"
              />
            )}
          </>
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
        <span className="font-mono text-lg font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
          {technical}/{soft}
        </span>
        <span className="text-[11px] text-slate-500 dark:text-slate-400">Tech / Soft</span>
      </div>
    </div>
  );
};

interface ProgressBarProps {
  value: number;
  max?: number;
  status?: GapStatus;
  showTargetMarker?: boolean;
}

export const ProgressBar: React.FC<ProgressBarProps> = ({
  value,
  max = 100,
  status,
  showTargetMarker = false,
}) => {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  const barClass =
    status === 'G'
      ? 'bg-emerald-600 dark:bg-emerald-400'
      : status === 'Y'
        ? 'bg-amber-500 dark:bg-amber-400'
        : status === 'R'
          ? 'bg-rose-500 dark:bg-rose-400'
          : 'bg-sky-600 dark:bg-sky-400';

  return (
    <div className="relative h-2 w-full rounded-full bg-slate-200/80 dark:bg-slate-800">
      <div
        className={`h-full rounded-full transition-[width] duration-300 ease-out ${barClass}`}
        style={{ width: `${pct}%` }}
      />
      {showTargetMarker && (
        <span
          className="absolute top-[-3px] bottom-[-3px] left-1/2 w-[2px] -translate-x-1/2 rounded-full bg-slate-900/70 dark:bg-slate-100/80"
          title="Intermediate target level"
          aria-hidden="true"
        />
      )}
    </div>
  );
};

export function gapStatusLabel(status: GapStatus): string {
  if (status === 'G') return 'Demonstrated';
  if (status === 'Y') return 'Needs improvement';
  return 'Not yet identified';
}

export function gapStatusTextClass(status: GapStatus): string {
  if (status === 'G') return 'text-emerald-700 dark:text-emerald-400';
  if (status === 'Y') return 'text-amber-700 dark:text-amber-400';
  return 'text-rose-700 dark:text-rose-400';
}
