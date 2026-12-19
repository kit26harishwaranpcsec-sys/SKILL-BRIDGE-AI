import React, { useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Code2,
  ExternalLink,
  HelpCircle,
  Loader2,
  Sparkles,
} from 'lucide-react';
import type { StudyPlan } from '../types';
import type { CodeRunResult, RoadmapStage, StageProgress } from '../types/roadmap';
import { WorkingProblemCard } from './WorkingProblemCard';
import { StageQuizPanel } from './StageQuizPanel';

interface StageWorkbenchProps {
  stages: RoadmapStage[];
  stageProgressMap: Record<string, StageProgress>;
  checklistDone: Record<string, number>;
  studyPlans: Record<string, StudyPlan>;
  generatingPlanKey: string | null;
  initialStageId?: string | null;
  onCodeDraftChange: (stage: RoadmapStage, code: string) => void;
  onProblemRunComplete: (stage: RoadmapStage, result: CodeRunResult, code: string) => void;
  onQuizSubmitted: (stage: RoadmapStage, scorePct: number, passed: boolean) => void;
  onGeneratePlan: (skillName: string) => void;
  onToggleSkillComplete: (skillName: string, checked: boolean) => void;
}

type WorkbenchTab = 'overview' | 'problem' | 'quiz';

export const StageWorkbench: React.FC<StageWorkbenchProps> = ({
  stages,
  stageProgressMap,
  checklistDone,
  studyPlans,
  generatingPlanKey,
  initialStageId,
  onCodeDraftChange,
  onProblemRunComplete,
  onQuizSubmitted,
  onGeneratePlan,
  onToggleSkillComplete,
}) => {
  const [selectedStageId, setSelectedStageId] = useState<string>(
    initialStageId && stages.some((s) => s.id === initialStageId)
      ? initialStageId
      : stages[0]?.id || '',
  );
  const [innerTab, setInnerTab] = useState<WorkbenchTab>('overview');

  useEffect(() => {
    if (!stages.length) return;
    if (initialStageId && stages.some((s) => s.id === initialStageId)) {
      setSelectedStageId(initialStageId);
      return;
    }
    if (!stages.some((s) => s.id === selectedStageId)) {
      setSelectedStageId(stages[0].id);
    }
  }, [initialStageId, selectedStageId, stages]);

  const activeIndex = Math.max(
    0,
    stages.findIndex((s) => s.id === selectedStageId),
  );
  const activeStage = stages[activeIndex];

  if (!activeStage) {
    return null;
  }

  const progress = stageProgressMap[activeStage.id];
  const problemPassed = Boolean(progress?.problemPassed);
  const quizPassed = Boolean(progress?.quizPassed);
  const bestQuizScore = progress?.bestQuizScore ?? 0;
  const codeDraft = progress?.codeDraft ?? activeStage.problem.starterCode;
  const attempts = progress?.attempts ?? 0;
  const isStageMastered =
    Boolean(checklistDone[activeStage.id]) || (problemPassed && quizPassed);
  const customPlan = studyPlans[activeStage.id];
  const isGenerating = generatingPlanKey === activeStage.id;

  const selectStage = (stageId: string) => {
    setSelectedStageId(stageId);
    setInnerTab('overview');
  };

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
      {/* Stage Navigation Rail */}
      <aside
        className="rounded-xl border border-slate-200 bg-white p-4 dark:border-slate-800/90 dark:bg-[#101726] lg:col-span-4 xl:col-span-3 lg:self-start"
        aria-label="Roadmap stages"
      >
        <div className="mb-3 flex items-baseline justify-between gap-2 px-1">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            Track Stages
          </h2>
          <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {stages.filter((s) => Boolean(checklistDone[s.id]) || (stageProgressMap[s.id]?.problemPassed && stageProgressMap[s.id]?.quizPassed)).length}/{stages.length}
          </span>
        </div>

        <div className="space-y-1.5">
          {stages.map((stage, idx) => {
            const p = stageProgressMap[stage.id];
            const mastered =
              Boolean(checklistDone[stage.id]) || (Boolean(p?.problemPassed) && Boolean(p?.quizPassed));
            const partial = !mastered && (Boolean(p?.problemPassed) || Boolean(p?.quizPassed) || (p?.attempts ?? 0) > 0);
            const active = stage.id === activeStage.id;

            return (
              <button
                key={stage.id}
                type="button"
                onClick={() => selectStage(stage.id)}
                aria-current={active ? 'step' : undefined}
                className={`flex w-full items-center gap-3 rounded-lg border px-3 py-2.5 text-left transition-colors ${
                  active
                    ? 'border-sky-500/60 bg-sky-50 text-sky-900 dark:border-sky-500/50 dark:bg-sky-500/12 dark:text-sky-100'
                    : 'border-transparent hover:bg-slate-50 text-slate-700 dark:text-slate-300 dark:hover:bg-slate-800/60'
                }`}
              >
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md font-mono text-[11px] font-semibold ${
                    mastered
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                      : partial
                        ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                        : active
                          ? 'bg-sky-600 text-white'
                          : 'bg-slate-100 text-slate-500 dark:bg-slate-800 dark:text-slate-400'
                  }`}
                >
                  {mastered ? <CheckCircle2 className="h-3.5 w-3.5" /> : idx + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium leading-tight">{stage.skill}</p>
                  <p className="mt-0.5 truncate text-[11px] text-slate-500 dark:text-slate-400">
                    {mastered
                      ? 'Stage complete'
                      : partial
                        ? [p?.problemPassed ? 'Lab OK' : 'Lab pending', p?.quizPassed ? 'Quiz OK' : 'Quiz pending'].join(' · ')
                        : `~${stage.durationMinutes} min`}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </aside>

      {/* Active Stage Workspace */}
      <section className="rounded-xl border border-slate-200 bg-white dark:border-slate-800/90 dark:bg-[#101726] lg:col-span-8 xl:col-span-9">
        <div className="border-b border-slate-200 p-6 dark:border-slate-800">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono font-semibold text-sky-600 dark:text-sky-400">
                  Stage {activeIndex + 1} of {stages.length}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5" />
                  {activeStage.durationMinutes} min
                </span>
              </div>
              <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
                {activeStage.skill}: {activeStage.title}
              </h2>
            </div>

            <button
              type="button"
              onClick={() => onToggleSkillComplete(activeStage.skill, !checklistDone[activeStage.id])}
              className={`inline-flex min-h-[38px] items-center gap-2 rounded-lg border px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                isStageMastered
                  ? 'border-emerald-500/40 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300'
                  : 'border-slate-300 bg-white text-slate-700 hover:border-sky-400 hover:text-sky-700 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-200'
              }`}
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{checklistDone[activeStage.id] ? 'Completed in Passport' : 'Mark Complete'}</span>
            </button>
          </div>

          {/* Inner Workbench Tabs */}
          <div
            className="mt-5 inline-flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#090D16]"
            role="tablist"
            aria-label="Stage workbench sections"
          >
            {[
              { id: 'overview' as const, label: 'Overview', icon: BookOpen, done: false },
              { id: 'problem' as const, label: 'Working Problem', icon: Code2, done: problemPassed },
              { id: 'quiz' as const, label: 'Quiz', icon: HelpCircle, done: quizPassed },
            ].map((item) => {
              const Icon = item.icon;
              const selected = innerTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setInnerTab(item.id)}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                    selected
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-sky-600 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                  {item.done && (
                    <CheckCircle2
                      className={`h-3.5 w-3.5 ${selected ? 'text-white' : 'text-emerald-500'}`}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-6">
          {innerTab === 'overview' && (
            <div className="space-y-6">
              <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                {activeStage.overview}
              </p>

              <div>
                <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Learning objectives
                </h3>
                <ul className="mt-2.5 space-y-2 text-sm text-slate-600 dark:text-slate-300">
                  {activeStage.objectives.map((obj, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-500" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setInnerTab('problem')}
                  className="flex flex-col items-start rounded-xl border border-slate-200 bg-slate-50 p-4 text-left transition-colors hover:border-sky-400 dark:border-slate-800 dark:bg-[#090D16] dark:hover:border-sky-500/60"
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-600 dark:text-sky-400">
                      <Code2 className="h-4 w-4" />
                      Step 1 · Hands-on lab
                    </span>
                    {problemPassed && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                  </div>
                  <p className="mt-2 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {activeStage.problem.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {problemPassed
                      ? 'All test checks passed — feel free to refine your solution.'
                      : 'Write code and pass all test checks inside the workbench.'}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => setInnerTab('quiz')}
                  className="flex flex-col items-start rounded-xl border border-slate-200 bg-slate-50 p-4 text-left transition-colors hover:border-sky-400 dark:border-slate-800 dark:bg-[#090D16] dark:hover:border-sky-500/60"
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-600 dark:text-sky-400">
                      <HelpCircle className="h-4 w-4" />
                      Step 2 · Knowledge quiz
                    </span>
                    {quizPassed && <CheckCircle2 className="h-4 w-4 text-emerald-500" />}
                  </div>
                  <p className="mt-2 font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {activeStage.quiz.length}-question assessment
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {quizPassed
                      ? `Passed with best score of ${bestQuizScore}%.`
                      : 'Score 70% or higher to complete this stage quiz.'}
                  </p>
                </button>
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#090D16] space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <a
                    href={activeStage.resourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-sky-600 hover:text-sky-500 dark:text-sky-400"
                  >
                    <span>Study guide: {activeStage.resourceLabel}</span>
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>

                  <button
                    type="button"
                    disabled={isGenerating}
                    onClick={() => onGeneratePlan(activeStage.skill)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-sky-400 hover:text-sky-700 disabled:opacity-60 dark:border-slate-700 dark:bg-[#101726] dark:text-slate-200 dark:hover:border-sky-500 whitespace-nowrap"
                  >
                    {isGenerating ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="h-3.5 w-3.5" />
                    )}
                    <span>{customPlan ? 'Refresh AI plan' : 'Generate AI study plan'}</span>
                  </button>
                </div>

                {customPlan && (
                  <div className="space-y-2 border-t border-slate-200 pt-3 text-sm dark:border-slate-800">
                    <p className="text-slate-700 dark:text-slate-300">{customPlan.whyItMatters}</p>
                    <ol className="list-decimal space-y-1 pl-5 text-slate-600 dark:text-slate-300">
                      {customPlan.steps.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ol>
                    <p className="text-slate-600 dark:text-slate-300">
                      <strong className="text-slate-900 dark:text-slate-100">Mini project:</strong>{' '}
                      {customPlan.miniProject}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {innerTab === 'problem' && (
            <WorkingProblemCard
              key={activeStage.id}
              problem={activeStage.problem}
              codeDraft={codeDraft}
              problemPassed={problemPassed}
              attempts={attempts}
              onCodeChange={(code) => onCodeDraftChange(activeStage, code)}
              onRunComplete={(res, code) => onProblemRunComplete(activeStage, res, code)}
            />
          )}

          {innerTab === 'quiz' && (
            <StageQuizPanel
              key={activeStage.id}
              stageId={activeStage.id}
              questions={activeStage.quiz}
              bestScore={bestQuizScore}
              quizPassed={quizPassed}
              onQuizSubmitted={(score, passed) => onQuizSubmitted(activeStage, score, passed)}
            />
          )}
        </div>

        {/* Footer Stage Navigation */}
        <div className="flex items-center justify-between gap-3 border-t border-slate-200 px-6 py-4 dark:border-slate-800">
          <button
            type="button"
            disabled={activeIndex === 0}
            onClick={() => selectStage(stages[activeIndex - 1].id)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Previous Stage</span>
          </button>

          <button
            type="button"
            disabled={activeIndex >= stages.length - 1}
            onClick={() => selectStage(stages[activeIndex + 1].id)}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-1.5 text-xs font-medium text-white hover:bg-sky-500 disabled:opacity-40"
          >
            <span>Next Stage</span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </section>
    </div>
  );
};
