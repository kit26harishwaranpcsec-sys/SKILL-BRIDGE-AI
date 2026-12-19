import React, { useMemo, useState } from 'react';
import { Compass, Languages, Search, Target } from 'lucide-react';
import { CAREER_LIST, computeReadiness } from '../data/catalog';
import type { AppState, CareerId, SkillCategory, SkillLevel } from '../types';
import { ProgressBar } from '../components/Charts';
import { LanguageLearner } from '../components/LanguageLearner';

interface CareerExplorerViewProps {
  userId: string;
  state: AppState;
  onSelectCareerForGap: (career: CareerId) => void;
  onSetTargetCareer: (career: CareerId) => void;
  onSaveSkill: (input: {
    name: string;
    cat: SkillCategory;
    level: SkillLevel;
    desc: string;
    ev: string;
  }) => string | null;
  onToast: (message: string) => void;
}

export const CareerExplorerView: React.FC<CareerExplorerViewProps> = ({
  userId,
  state,
  onSelectCareerForGap,
  onSetTargetCareer,
  onSaveSkill,
  onToast,
}) => {
  const [tab, setTab] = useState<'careers' | 'languages'>('careers');
  const [query, setQuery] = useState('');

  const ranked = useMemo(() => {
    const interests = (state.p.interests || '').toLowerCase();
    const q = query.trim().toLowerCase();
    return CAREER_LIST.map((career) => {
      const readiness = computeReadiness(state.skills, career.id);
      const isGoal = state.career === career.id;
      const matchesInterest = career.keywords.some((w) => w.length > 2 && interests.includes(w));
      const score = readiness.pct + (isGoal ? 8 : 0) + (matchesInterest ? 6 : 0);
      const matching = readiness.rows.filter((r) => r.status !== 'R').map((r) => r.skill);
      const missing = readiness.rows.filter((r) => r.status === 'R').map((r) => r.skill);
      const nextSkill = readiness.rows.find((r) => r.status !== 'G')?.skill;
      return { career, readiness, isGoal, matchesInterest, score, matching, missing, nextSkill };
    })
      .filter((item) => {
        if (!q) return true;
        return (
          item.career.title.toLowerCase().includes(q) ||
          item.career.tagline.toLowerCase().includes(q) ||
          item.career.requiredSkills.some((s) => s.toLowerCase().includes(q))
        );
      })
      .sort((a, b) => b.score - a.score);
  }, [query, state.career, state.p.interests, state.skills]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">
            Career Explorer
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            {tab === 'careers'
              ? 'Ranked by your demonstrated skills, stated interests, and selected career goal.'
              : 'Learn speaking languages like Tamil, German, Spanish, French, Japanese, and more with Duolingo-style lessons and audio.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#0D1320]"
            role="tablist"
            aria-label="Career Explorer views"
          >
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'careers'}
              onClick={() => setTab('careers')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === 'careers'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-sky-600 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <Compass className="h-3.5 w-3.5" />
              <span>Career Tracks</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'languages'}
              onClick={() => setTab('languages')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === 'languages'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-sky-600 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <Languages className="h-3.5 w-3.5" />
              <span>Learn a Language</span>
            </button>
          </div>

          {tab === 'careers' && (
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter careers or skills..."
                aria-label="Filter careers or skills"
                className="w-full rounded-lg border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-2 focus:outline-sky-500/30 dark:border-slate-700 dark:bg-[#101726] dark:text-slate-100"
              />
            </div>
          )}
        </div>
      </div>

      {tab === 'languages' ? (
        <LanguageLearner
          userId={userId}
          existingSkills={state.skills}
          onSyncSkillToPassport={onSaveSkill}
          onToast={onToast}
        />
      ) : (
        <>

      {ranked.length > 0 ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {ranked.map(({ career, readiness, isGoal, matchesInterest, matching, missing, nextSkill }) => (
            <article
              key={career.id}
              className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726]"
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                      {career.title}
                    </h2>
                    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                      {[
                        `${readiness.pct}% skill match`,
                        isGoal ? 'Current target goal' : null,
                        matchesInterest ? 'Matches interests' : null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  </div>
                  <span className="font-mono text-xl font-semibold text-sky-600 dark:text-sky-400 tabular-nums shrink-0">
                    {readiness.pct}%
                  </span>
                </div>

                <div className="mt-4">
                  <ProgressBar value={readiness.pct} max={100} />
                </div>

                <p className="mt-4 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {career.tagline}
                </p>

                <div className="mt-4 space-y-2 border-t border-slate-200 pt-4 text-sm dark:border-slate-800">
                  <p className="text-slate-700 dark:text-slate-300">
                    <span className="font-medium text-emerald-700 dark:text-emerald-400">Matching:</span>{' '}
                    {matching.length ? matching.join(', ') : 'None yet'}
                  </p>
                  <p className="text-slate-700 dark:text-slate-300">
                    <span className="font-medium text-rose-700 dark:text-rose-400">Missing:</span>{' '}
                    {missing.length ? missing.join(', ') : 'All listed skills identified'}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Next step:{' '}
                    {nextSkill
                      ? `focus on ${nextSkill} first.`
                      : 'build a portfolio project showcasing these skills.'}
                  </p>
                </div>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => onSelectCareerForGap(career.id)}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-sky-500 whitespace-nowrap"
                >
                  <Target className="h-3.5 w-3.5" />
                  <span>Open Gap Analysis</span>
                </button>
                {!isGoal && (
                  <button
                    type="button"
                    onClick={() => onSetTargetCareer(career.id)}
                    className="inline-flex min-h-[38px] items-center rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    Set as target goal
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-[#101726]">
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No careers match &ldquo;{query}&rdquo;. Try clearing your filter.
          </p>
        </div>
      )}
        </>
      )}
    </div>
  );
};
