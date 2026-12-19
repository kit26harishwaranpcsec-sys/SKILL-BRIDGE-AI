import React from 'react';
import { Calendar, CheckCircle2, Flame, Trophy } from 'lucide-react';
import type { StreakState } from '../types/roadmap';
import { getLastNDaysActivity } from '../utils/storage';

interface StreakPanelProps {
  streak: StreakState;
  completedStages: number;
  totalStages: number;
  compact?: boolean;
  onPracticeToday?: () => void;
}

export const StreakPanel: React.FC<StreakPanelProps> = ({
  streak,
  completedStages,
  totalStages,
  compact = false,
  onPracticeToday,
}) => {
  const days = getLastNDaysActivity(streak, compact ? 7 : 14);
  const activeToday = days.some((d) => d.isToday && d.active);
  const masteryPct = totalStages > 0 ? Math.round((completedStages / totalStages) * 100) : 0;

  return (
    <section
      className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/90 dark:bg-[#101726]"
      aria-label="Learning streak and momentum"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-4 lg:gap-7">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <Flame className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Current streak</p>
              <p className="font-mono text-xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
                {streak.currentStreak}
                <span className="ml-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {streak.currentStreak === 1 ? 'day' : 'days'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-500/10 text-sky-600 dark:text-sky-400">
              <Trophy className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Longest streak</p>
              <p className="font-mono text-xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
                {streak.longestStreak}
                <span className="ml-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                  {streak.longestStreak === 1 ? 'day' : 'days'}
                </span>
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-500/10 text-slate-600 dark:text-slate-300">
              <Calendar className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Active days</p>
              <p className="font-mono text-xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
                {streak.totalActiveDays}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
            </span>
            <div>
              <p className="text-xs text-slate-500 dark:text-slate-400">Stages mastered</p>
              <p className="font-mono text-xl font-bold text-slate-900 dark:text-slate-50 tabular-nums">
                {completedStages}/{totalStages}
                <span className="ml-1 text-xs font-medium text-slate-500 dark:text-slate-400">
                  ({masteryPct}%)
                </span>
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 lg:items-end">
          <div className="flex items-center justify-between gap-4 lg:justify-end">
            <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
              {activeToday
                ? 'Active today — streak protected'
                : streak.currentStreak > 0
                  ? 'Complete a problem or quiz today to extend your streak'
                  : 'Pass a practice step today to start a streak'}
            </span>
            {onPracticeToday && !activeToday && (
              <button
                type="button"
                onClick={onPracticeToday}
                className="text-xs font-semibold text-sky-600 hover:text-sky-500 dark:text-sky-400 whitespace-nowrap"
              >
                Open Workbench
              </button>
            )}
          </div>

          <div
            className="flex flex-wrap items-center gap-1.5"
            role="list"
            aria-label={`Last ${days.length} days activity`}
          >
            {days.map((day) => (
              <div
                key={day.date}
                role="listitem"
                title={`${day.date}: ${day.active ? 'Practiced' : 'No activity'}`}
                aria-label={`${day.date}: ${day.active ? 'Active' : 'Inactive'}`}
                className={`flex h-8 w-8 flex-col items-center justify-center rounded-md border text-[10px] font-mono tabular-nums transition-colors ${
                  day.active
                    ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                    : day.isToday
                      ? 'border-sky-500/60 bg-sky-500/5 text-sky-700 dark:text-sky-300'
                      : 'border-slate-200 bg-slate-50 text-slate-400 dark:border-slate-800 dark:bg-[#090D16] dark:text-slate-500'
                }`}
              >
                <span className="leading-none">{day.dayShort.charAt(0)}</span>
                <span className="mt-0.5 text-[9px] font-semibold leading-none">{day.dayNumber}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
