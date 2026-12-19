import React from 'react';
import { Map } from 'lucide-react';
import { CAREER_LIST, CAREERS, LEVEL_LABELS, computeReadiness } from '../data/catalog';
import type { AppState, CareerId, PageId } from '../types';
import {
  ProgressBar,
  RadialGauge,
  gapStatusLabel,
  gapStatusTextClass,
} from '../components/Charts';

interface GapDetectorViewProps {
  state: AppState;
  onChangeCareer: (career: CareerId) => void;
  onNavigate: (page: PageId) => void;
}

export const GapDetectorView: React.FC<GapDetectorViewProps> = ({
  state,
  onChangeCareer,
  onNavigate,
}) => {
  const readiness = computeReadiness(state.skills, state.career);
  const career = CAREERS[state.career];
  const priorities = readiness.rows.filter((r) => r.status !== 'G').sort((a, b) => (a.status === 'R' ? -1 : 1) - (b.status === 'R' ? -1 : 1));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">
          Skill Gap Detector
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          Compare your Skill Passport against core competencies required for your target role.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726] lg:col-span-5">
          <label htmlFor="gap-career-select" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
            Target career path
          </label>
          <select
            id="gap-career-select"
            value={state.career}
            onChange={(e) => onChangeCareer(e.target.value as CareerId)}
            className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-2 focus:outline-sky-500/30 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100"
          >
            {CAREER_LIST.map((c) => (
              <option key={c.id} value={c.id}>
                {c.title}
              </option>
            ))}
          </select>
          <p className="mt-3 text-sm leading-relaxed text-slate-600 dark:text-slate-400">{career.tagline}</p>

          <div className="mt-6 flex items-center gap-6 border-t border-slate-200 pt-6 dark:border-slate-800">
            <RadialGauge value={readiness.pct} size={132} label="Ready" />
            <div className="space-y-1.5 text-sm">
              <p className="font-semibold text-slate-900 dark:text-slate-100">{career.title}</p>
              <p className="text-slate-600 dark:text-slate-400">
                Demonstrated skills count 100%, developing skills count 50%, missing skills count 0%.
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726] lg:col-span-7">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Skill comparison
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              Vertical marker indicates Intermediate target
            </span>
          </div>

          <div className="mt-5 divide-y divide-slate-200 dark:divide-slate-800">
            {readiness.rows.map((row) => (
              <div key={row.skill} className="space-y-2 py-3.5 first:pt-1 last:pb-0">
                <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium text-slate-900 dark:text-slate-100">{row.skill}</span>
                  <span className="text-xs">
                    <span className="font-mono text-slate-500 dark:text-slate-400">
                      {row.level > 0 ? LEVEL_LABELS[row.level as 1 | 2 | 3 | 4] : 'Missing'}
                    </span>
                    <span className="mx-1.5 text-slate-400 dark:text-slate-600">·</span>
                    <span className={`font-medium ${gapStatusTextClass(row.status)}`}>
                      {gapStatusLabel(row.status)}
                    </span>
                  </span>
                </div>
                <ProgressBar value={row.level} max={4} status={row.status} showTargetMarker />
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Priority learning order
            </h2>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Focus on missing skills first, then deepen beginner skills to Intermediate.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('road')}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-500 whitespace-nowrap shrink-0"
          >
            <Map className="h-4 w-4" />
            <span>Open Learning Roadmap</span>
          </button>
        </div>

        {priorities.length > 0 ? (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  <th className="py-2.5 pr-4 font-medium w-16">Order</th>
                  <th className="py-2.5 pr-4 font-medium">Skill</th>
                  <th className="py-2.5 pr-4 font-medium">Current level</th>
                  <th className="py-2.5 font-medium">Priority</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {priorities.map((row, idx) => (
                  <tr key={row.skill}>
                    <td className="py-3 pr-4 font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {String(idx + 1).padStart(2, '0')}
                    </td>
                    <td className="py-3 pr-4 font-medium text-slate-900 dark:text-slate-100">{row.skill}</td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                      {row.level > 0 ? LEVEL_LABELS[row.level as 1 | 2 | 3 | 4] : 'Not yet added'}
                    </td>
                    <td className={`py-3 font-medium ${gapStatusTextClass(row.status)}`}>
                      {row.status === 'R' ? 'High priority' : 'Improve to Intermediate'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="mt-5 text-sm text-emerald-700 dark:text-emerald-400">
            You meet or exceed Intermediate level on every core skill listed for {career.title}.
          </p>
        )}
      </section>
    </div>
  );
};
