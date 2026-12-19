import React from 'react';
import { ArrowRight, Play } from 'lucide-react';
import {
  CAREER_LIST,
  CAREERS,
  LEVEL_LABELS,
  computeReadiness,
  computeRoadmapProgress,
} from '../data/catalog';
import type { AppState, CareerId, PageId } from '../types';
import { buildStagesForCareer } from '../data/roadmapStages';
import { loadStudioState } from '../utils/storage';
import { StreakPanel } from '../components/StreakPanel';
import {
  ProgressBar,
  SplitDonutChart,
  gapStatusLabel,
  gapStatusTextClass,
} from '../components/Charts';

interface DashboardViewProps {
  userId?: string;
  state: AppState;
  onNavigate: (page: PageId) => void;
  onSelectCareerForGap: (career: CareerId) => void;
  onLaunchDemo: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  userId = '',
  state,
  onNavigate,
  onSelectCareerForGap,
  onLaunchDemo,
}) => {
  const technicalCount = state.skills.filter((s) => s.cat === 'Technical').length;
  const softCount = state.skills.filter((s) => s.cat === 'Soft').length;
  const demonstratedCount = state.skills.filter((s) => s.level >= 2).length;
  const readiness = computeReadiness(state.skills, state.career);
  const roadmap = computeRoadmapProgress(state.done, state.career);
  const targetCareer = CAREERS[state.career];
  const studio = userId ? loadStudioState(userId) : null;
  const careerStages = buildStagesForCareer(state.career);
  const completedStages = studio
    ? careerStages.filter(
        (s) =>
          Boolean(state.done[s.id]) ||
          (Boolean(studio.stages[s.id]?.problemPassed) && Boolean(studio.stages[s.id]?.quizPassed)),
      ).length
    : roadmap.done;

  const topCareers = CAREER_LIST.map((career) => ({
    career,
    pct: computeReadiness(state.skills, career.id).pct,
  }))
    .sort((a, b) => b.pct - a.pct)
    .slice(0, 3);

  const topSkills = [...state.skills].sort((a, b) => b.level - a.level || a.name.localeCompare(b.name)).slice(0, 6);
  const recentSkills = [...state.skills].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6);

  const metrics = [
    { label: 'Skills identified', value: String(state.skills.length), detail: `${technicalCount} technical · ${softCount} soft` },
    { label: 'Demonstrated', value: String(demonstratedCount), detail: 'Intermediate level or higher' },
    { label: 'Career readiness', value: `${readiness.pct}%`, detail: targetCareer.title },
    { label: 'Roadmap progress', value: `${roadmap.pct}%`, detail: `${roadmap.done} of ${roadmap.total} completed` },
  ];

  const demonstratedList = readiness.rows.filter((r) => r.status === 'G').map((r) => r.skill);
  const improveList = readiness.rows.filter((r) => r.status === 'Y').map((r) => r.skill);
  const missingList = readiness.rows.filter((r) => r.status === 'R').map((r) => r.skill);

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">
            Welcome, {state.p.name}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            {[state.p.edu || 'Independent Learner', `Goal: ${targetCareer.title}`].join(' · ')}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onLaunchDemo}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 dark:border-slate-700 dark:bg-[#101726] dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Play className="h-4 w-4" />
            <span>Load Demo Profile</span>
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4" aria-label="Summary metrics">
        {metrics.map((m) => (
          <div
            key={m.label}
            className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/90 dark:bg-[#101726]"
          >
            <p className="text-sm text-slate-500 dark:text-slate-400">{m.label}</p>
            <p className="mt-2 font-mono text-3xl font-semibold tracking-tight text-slate-900 dark:text-slate-50 tabular-nums">
              {m.value}
            </p>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">{m.detail}</p>
          </div>
        ))}
      </section>

      {studio && (
        <StreakPanel
          streak={studio.streak}
          completedStages={completedStages}
          totalStages={careerStages.length}
          compact
          onPracticeToday={() => onNavigate('road')}
        />
      )}

      {/* Skills Composition & Proficiency */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726] lg:col-span-5">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Skill balance
          </h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Distribution between technical and soft skills in your passport.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-6">
            <SplitDonutChart technical={technicalCount} soft={softCount} size={132} />
            <div className="space-y-3 text-sm">
              <div>
                <p className="font-medium text-slate-900 dark:text-slate-100">Technical skills</p>
                <p className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {technicalCount} identified
                </p>
              </div>
              <div>
                <p className="font-medium text-slate-900 dark:text-slate-100">Soft skills</p>
                <p className="font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                  {softCount} identified
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726] lg:col-span-7">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Proficiency levels
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('pass')}
              className="text-sm font-medium text-sky-600 transition-colors hover:text-sky-500 dark:text-sky-400 whitespace-nowrap"
            >
              Manage passport
            </button>
          </div>
          {topSkills.length > 0 ? (
            <div className="mt-5 space-y-4">
              {topSkills.map((skill) => (
                <div key={skill.id} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-4 text-sm">
                    <span className="font-medium text-slate-900 dark:text-slate-100 truncate">{skill.name}</span>
                    <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {skill.cat} · {LEVEL_LABELS[skill.level]}
                    </span>
                  </div>
                  <ProgressBar value={skill.level} max={4} />
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-6 py-6 text-center">
              <p className="text-sm text-slate-500 dark:text-slate-400">
                No skills added yet. Run SkillProof AI or add skills directly to your passport.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('proof')}
                className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white hover:bg-sky-500"
              >
                Open SkillProof AI
              </button>
            </div>
          )}
        </section>
      </div>

      {/* Recommended Careers & Gap Summary */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726] lg:col-span-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Recommended careers
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('car')}
              className="text-sm font-medium text-sky-600 transition-colors hover:text-sky-500 dark:text-sky-400 whitespace-nowrap"
            >
              Explore all
            </button>
          </div>
          <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
            {topCareers.map(({ career, pct }) => (
              <div key={career.id} className="flex items-center justify-between gap-4 py-3.5 first:pt-1 last:pb-0">
                <div className="min-w-0">
                  <p className="font-medium text-slate-900 dark:text-slate-100 truncate">{career.title}</p>
                  <p className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                    {pct}% match · {career.requiredSkills.length} core skills
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectCareerForGap(career.id)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-sky-400 hover:text-sky-700 dark:border-slate-700 dark:text-slate-200 dark:hover:border-sky-500 dark:hover:text-sky-300 whitespace-nowrap shrink-0"
                >
                  <span>Gap analysis</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726] lg:col-span-6">
          <div className="flex items-center justify-between gap-4">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
              Skill gap snapshot
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">{targetCareer.title}</span>
          </div>
          <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800 text-sm">
            <div className="py-3 first:pt-1">
              <p className={`text-xs font-semibold ${gapStatusTextClass('G')}`}>
                {gapStatusLabel('G')} ({demonstratedList.length})
              </p>
              <p className="mt-1 text-slate-700 dark:text-slate-300">
                {demonstratedList.length ? demonstratedList.join(' · ') : 'None yet'}
              </p>
            </div>
            <div className="py-3">
              <p className={`text-xs font-semibold ${gapStatusTextClass('Y')}`}>
                {gapStatusLabel('Y')} ({improveList.length})
              </p>
              <p className="mt-1 text-slate-700 dark:text-slate-300">
                {improveList.length ? improveList.join(' · ') : 'None'}
              </p>
            </div>
            <div className="py-3 last:pb-0">
              <p className={`text-xs font-semibold ${gapStatusTextClass('R')}`}>
                {gapStatusLabel('R')} ({missingList.length})
              </p>
              <p className="mt-1 text-slate-700 dark:text-slate-300">
                {missingList.length ? missingList.join(' · ') : 'All listed skills identified'}
              </p>
            </div>
          </div>
        </section>
      </div>

      {/* Activity & Recently Added */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726] lg:col-span-6">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Recent activity
          </h2>
          {state.log.length > 0 ? (
            <ul className="mt-4 divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {state.log.slice(0, 5).map((entry, idx) => (
                <li key={`${entry}-${idx}`} className="py-2.5 first:pt-1 last:pb-0 text-slate-600 dark:text-slate-300">
                  {entry}
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">No recorded activity yet.</p>
          )}
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726] lg:col-span-6">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Recently added skills
          </h2>
          {recentSkills.length > 0 ? (
            <ul className="mt-4 divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {recentSkills.map((skill) => (
                <li key={skill.id} className="flex items-center justify-between gap-4 py-2.5 first:pt-1 last:pb-0">
                  <span className="font-medium text-slate-900 dark:text-slate-100 truncate">{skill.name}</span>
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap tabular-nums">
                    {LEVEL_LABELS[skill.level]} · {skill.date}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-sm text-slate-500 dark:text-slate-400">No skills recorded yet.</p>
          )}
        </section>
      </div>
    </div>
  );
};
