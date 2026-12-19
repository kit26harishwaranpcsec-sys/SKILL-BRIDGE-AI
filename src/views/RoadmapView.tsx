import React, { useEffect, useMemo, useState } from 'react';
import { Code2, ExternalLink, Loader2, Sparkles } from 'lucide-react';
import {
  CAREERS,
  LEARNING_RESOURCES,
  computeReadiness,
  computeRoadmapProgress,
} from '../data/catalog';
import { buildStagesForCareer } from '../data/roadmapStages';
import type { AppState, InterviewSession, StudyPlan } from '../types';
import type {
  CertificateRecord,
  CodeRunResult,
  RoadmapStage,
  RoadmapStudioState,
} from '../types/roadmap';
import {
  getLocalIsoDate,
  loadStudioState,
  recordDailyActivity,
  saveStudioState,
} from '../utils/storage';
import { ProgressBar, gapStatusLabel, gapStatusTextClass } from '../components/Charts';
import { InterviewSimulator } from '../components/InterviewSimulator';
import { StreakPanel } from '../components/StreakPanel';
import { StageWorkbench } from '../components/StageWorkbench';
import { CertificateSection } from '../components/CertificateSection';

interface RoadmapViewProps {
  userId: string;
  state: AppState;
  onToggleSkill: (skillName: string, checked: boolean) => void;
  onSaveStudyPlan: (key: string, plan: StudyPlan) => void;
  onSaveInterviewSession: (session: InterviewSession, isNew: boolean) => void;
  onAddCert: (cert: string) => void;
  onToast: (message: string) => void;
}

type RoadmapTab = 'workbench' | 'checklist' | 'certificate' | 'interview';

export const RoadmapView: React.FC<RoadmapViewProps> = ({
  userId,
  state,
  onToggleSkill,
  onSaveStudyPlan,
  onSaveInterviewSession,
  onAddCert,
  onToast,
}) => {
  const [tab, setTab] = useState<RoadmapTab>('workbench');
  const [generatingKey, setGeneratingKey] = useState<string | null>(null);
  const [focusedStageId, setFocusedStageId] = useState<string | null>(null);
  const [studio, setStudio] = useState<RoadmapStudioState>(() => loadStudioState(userId));

  useEffect(() => {
    setStudio(loadStudioState(userId));
  }, [userId]);

  const career = CAREERS[state.career];
  const readiness = computeReadiness(state.skills, state.career);
  const progress = computeRoadmapProgress(state.done, state.career);
  const stages = useMemo(() => buildStagesForCareer(state.career), [state.career]);

  const updateStudio = (updater: (prev: RoadmapStudioState) => RoadmapStudioState) => {
    setStudio((prev) => {
      const next = updater(prev);
      saveStudioState(next);
      return next;
    });
  };

  const completedStageCount = useMemo(
    () =>
      stages.filter(
        (s) =>
          Boolean(state.done[s.id]) ||
          (Boolean(studio.stages[s.id]?.problemPassed) &&
            Boolean(studio.stages[s.id]?.quizPassed)),
      ).length,
    [stages, state.done, studio.stages],
  );

  const handleGeneratePlan = async (skillName: string, currentLevel: number) => {
    const planKey = `${state.career}:${skillName}`;
    setGeneratingKey(planKey);
    try {
      const response = await fetch('/api/study-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          skill: skillName,
          career: career.title,
          currentLevel,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        onToast(data?.error || 'Could not generate a custom study plan right now.');
        return;
      }
      onSaveStudyPlan(planKey, {
        whyItMatters: data.whyItMatters,
        steps: data.steps,
        practiceTask: data.practiceTask,
        miniProject: data.miniProject,
      });
      onToast(`Generated custom plan for ${skillName}`);
    } catch {
      onToast('Network error while generating study plan.');
    } finally {
      setGeneratingKey(null);
    }
  };

  const handleToggleChecklistSkill = (skillName: string, checked: boolean) => {
    onToggleSkill(skillName, checked);
    if (checked) {
      updateStudio((prev) => ({
        ...prev,
        streak: recordDailyActivity(prev.streak),
      }));
    }
  };

  const handleCodeDraftChange = (stage: RoadmapStage, code: string) => {
    updateStudio((prev) => {
      const existing = prev.stages[stage.id];
      return {
        ...prev,
        stages: {
          ...prev.stages,
          [stage.id]: {
            stageId: stage.id,
            skill: stage.skill,
            problemPassed: existing?.problemPassed ?? false,
            quizPassed: existing?.quizPassed ?? false,
            bestQuizScore: existing?.bestQuizScore ?? 0,
            codeDraft: code,
            attempts: existing?.attempts ?? 0,
            completedAt: existing?.completedAt,
            updatedAt: getLocalIsoDate(),
          },
        },
      };
    });
  };

  const handleProblemRunComplete = (
    stage: RoadmapStage,
    result: CodeRunResult,
    code: string,
  ) => {
    const existing = studio.stages[stage.id];
    const problemPassed = Boolean(existing?.problemPassed || result.passed);
    const quizPassed = Boolean(existing?.quizPassed);
    const alreadyMastered = Boolean(existing?.completedAt) || Boolean(state.done[stage.id]);
    const newlyMastered = problemPassed && quizPassed && !alreadyMastered;

    updateStudio((prev) => {
      const curr = prev.stages[stage.id];
      const nextProb = Boolean(curr?.problemPassed || result.passed);
      const nextQuiz = Boolean(curr?.quizPassed);
      return {
        ...prev,
        streak: result.passed ? recordDailyActivity(prev.streak) : prev.streak,
        stages: {
          ...prev.stages,
          [stage.id]: {
            stageId: stage.id,
            skill: stage.skill,
            problemPassed: nextProb,
            quizPassed: nextQuiz,
            bestQuizScore: curr?.bestQuizScore ?? 0,
            codeDraft: code,
            attempts: (curr?.attempts ?? 0) + 1,
            completedAt:
              nextProb && nextQuiz ? curr?.completedAt || getLocalIsoDate() : undefined,
            updatedAt: getLocalIsoDate(),
          },
        },
      };
    });

    if (newlyMastered) {
      onToggleSkill(stage.skill, true);
      onToast(`${stage.skill} stage mastered — streak updated & Passport synced!`);
    } else if (result.passed) {
      onToast(`All checks passed for ${stage.skill}! Complete the quiz to master this stage.`);
    }
  };

  const handleQuizSubmitted = (
    stage: RoadmapStage,
    scorePct: number,
    passed: boolean,
  ) => {
    const existing = studio.stages[stage.id];
    const problemPassed = Boolean(existing?.problemPassed);
    const quizPassed = Boolean(existing?.quizPassed || passed);
    const alreadyMastered = Boolean(existing?.completedAt) || Boolean(state.done[stage.id]);
    const newlyMastered = problemPassed && quizPassed && !alreadyMastered;

    updateStudio((prev) => {
      const curr = prev.stages[stage.id];
      const nextProb = Boolean(curr?.problemPassed);
      const nextQuiz = Boolean(curr?.quizPassed || passed);
      return {
        ...prev,
        streak: recordDailyActivity(prev.streak),
        stages: {
          ...prev.stages,
          [stage.id]: {
            stageId: stage.id,
            skill: stage.skill,
            problemPassed: nextProb,
            quizPassed: nextQuiz,
            bestQuizScore: Math.max(curr?.bestQuizScore ?? 0, scorePct),
            codeDraft: curr?.codeDraft ?? stage.problem.starterCode,
            attempts: curr?.attempts ?? 0,
            completedAt:
              nextProb && nextQuiz ? curr?.completedAt || getLocalIsoDate() : undefined,
            updatedAt: getLocalIsoDate(),
          },
        },
      };
    });

    if (newlyMastered) {
      onToggleSkill(stage.skill, true);
      onToast(`${stage.skill} stage mastered — streak updated & Passport synced!`);
    } else if (passed) {
      onToast(`Passed ${stage.skill} quiz (${scorePct}%) — streak updated!`);
    }
  };

  const handleClaimCertificate = (cert: CertificateRecord) => {
    updateStudio((prev) => ({
      ...prev,
      streak: recordDailyActivity(prev.streak),
      certificates: {
        ...prev.certificates,
        [cert.careerId]: cert,
      },
    }));
    onToast(`Issued ${cert.careerTitle} completion certificate (${cert.certificateCode})`);
  };

  const openStageInWorkbench = (stageId: string) => {
    setFocusedStageId(stageId);
    setTab('workbench');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 xl:flex-row xl:items-end xl:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">
            Learning Roadmap
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Interactive practice workbench, quizzes, certificate studio, and AI mock interviews for {career.title}.
          </p>
        </div>

        <div
          className="inline-flex flex-wrap gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#0D1320] shrink-0 self-start xl:self-auto"
          role="tablist"
          aria-label="Roadmap views"
        >
          {[
            { id: 'workbench' as const, label: 'Stage Workbench' },
            { id: 'checklist' as const, label: 'Learning Checklist' },
            { id: 'certificate' as const, label: 'Certificate' },
            { id: 'interview' as const, label: 'AI Interview Simulator' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                tab === item.id
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-sky-600 dark:text-white'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Live Daily Streak & Momentum Panel */}
      <StreakPanel
        streak={studio.streak}
        completedStages={completedStageCount}
        totalStages={stages.length}
      />

      {tab === 'workbench' && (
        <StageWorkbench
          stages={stages}
          stageProgressMap={studio.stages}
          checklistDone={state.done}
          studyPlans={state.studyPlans}
          generatingPlanKey={generatingKey}
          initialStageId={focusedStageId}
          onCodeDraftChange={handleCodeDraftChange}
          onProblemRunComplete={handleProblemRunComplete}
          onQuizSubmitted={handleQuizSubmitted}
          onGeneratePlan={(skillName) => {
            const row = readiness.rows.find((r) => r.skill === skillName);
            handleGeneratePlan(skillName, row?.level ?? 0);
          }}
          onToggleSkillComplete={handleToggleChecklistSkill}
        />
      )}

      {tab === 'certificate' && (
        <CertificateSection
          careerId={state.career}
          careerTitle={career.title}
          learnerName={state.p.name}
          stages={stages}
          stageProgressMap={studio.stages}
          checklistDone={state.done}
          existingCertificate={studio.certificates[state.career]}
          passportCerts={state.certs}
          onClaimCertificate={handleClaimCertificate}
          onSaveCertToPassport={(certTitle) => {
            onAddCert(certTitle);
          }}
          onOpenStage={openStageInWorkbench}
        />
      )}

      {tab === 'interview' && (
        <InterviewSimulator
          state={state}
          onSaveSession={onSaveInterviewSession}
          onToast={onToast}
        />
      )}

      {tab === 'checklist' && (
        <>
          <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726]">
            <div className="flex items-baseline justify-between gap-4">
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                <span className="font-mono tabular-nums">
                  {progress.done}/{progress.total}
                </span>{' '}
                core skills completed
              </p>
              <span className="font-mono text-lg font-semibold text-sky-600 dark:text-sky-400 tabular-nums">
                {progress.pct}%
              </span>
            </div>
            <div className="mt-3">
              <ProgressBar value={progress.pct} max={100} />
            </div>
          </section>

          <section className="space-y-4">
            {career.requiredSkills.map((skillName) => {
              const key = `${state.career}:${skillName}`;
              const checked = Boolean(state.done[key]);
              const row = readiness.rows.find((r) => r.skill === skillName);
              const resource = LEARNING_RESOURCES[skillName] ?? {
                label: 'freeCodeCamp Learning Portal',
                url: 'https://www.freecodecamp.org',
              };
              const customPlan = state.studyPlans[key];
              const isGenerating = generatingKey === key;
              const sp = studio.stages[key];

              return (
                <article
                  key={key}
                  className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726]"
                >
                  <div className="flex items-start gap-4">
                    <input
                      id={`road-${key}`}
                      type="checkbox"
                      checked={checked}
                      onChange={(e) => handleToggleChecklistSkill(skillName, e.target.checked)}
                      className="mt-1 h-5 w-5 rounded border-slate-300 text-sky-600 focus:ring-sky-500 dark:border-slate-600 dark:bg-[#090D16] shrink-0 cursor-pointer"
                    />
                    <div className="min-w-0 flex-1 space-y-3">
                      <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
                        <label
                          htmlFor={`road-${key}`}
                          className={`font-display text-lg font-semibold cursor-pointer ${
                            checked
                              ? 'text-slate-500 line-through dark:text-slate-400'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {skillName}
                        </label>
                        {row && (
                          <span
                            className={`text-xs font-medium ${gapStatusTextClass(row.status)} whitespace-nowrap`}
                          >
                            {checked ? 'Marked complete' : gapStatusLabel(row.status)}
                          </span>
                        )}
                      </div>

                      <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                        {customPlan?.whyItMatters ||
                          `${career.title} roles rely on ${skillName} for day-to-day problem solving and production delivery.`}
                      </p>

                      {sp && (sp.problemPassed || sp.quizPassed) && (
                        <p className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                          Workbench progress:{' '}
                          {[
                            sp.problemPassed ? 'Working problem passed' : 'Lab pending',
                            sp.quizPassed ? `Quiz passed (${sp.bestQuizScore}%)` : 'Quiz pending',
                          ].join(' · ')}
                        </p>
                      )}

                      {customPlan ? (
                        <div className="space-y-2 border-t border-slate-200 pt-3 text-sm dark:border-slate-800">
                          <p className="text-xs font-medium text-sky-600 dark:text-sky-400">
                            Tailored Gemini study plan
                          </p>
                          <ol className="list-decimal space-y-1 pl-5 text-slate-700 dark:text-slate-300">
                            {customPlan.steps.map((step, idx) => (
                              <li key={idx}>{step}</li>
                            ))}
                          </ol>
                          <p className="pt-1 text-slate-700 dark:text-slate-300">
                            <span className="font-medium text-slate-900 dark:text-slate-100">
                              Practice:
                            </span>{' '}
                            {customPlan.practiceTask}
                          </p>
                          <p className="text-slate-700 dark:text-slate-300">
                            <span className="font-medium text-slate-900 dark:text-slate-100">
                              Mini project:
                            </span>{' '}
                            {customPlan.miniProject}
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-1.5 border-t border-slate-200 pt-3 text-sm text-slate-600 dark:border-slate-800 dark:text-slate-400">
                          <p>
                            <span className="font-medium text-slate-800 dark:text-slate-200">
                              Steps:
                            </span>{' '}
                            Review core concepts, solve the interactive working problem, pass the
                            stage quiz, and log your project artifact.
                          </p>
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => openStageInWorkbench(key)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-500 whitespace-nowrap"
                        >
                          <Code2 className="h-3.5 w-3.5" />
                          <span>Practice in Workbench</span>
                        </button>

                        <button
                          type="button"
                          disabled={isGenerating}
                          onClick={() => handleGeneratePlan(skillName, row?.level ?? 0)}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-sky-400 hover:text-sky-700 disabled:opacity-60 dark:border-slate-700 dark:text-slate-200 dark:hover:border-sky-500 dark:hover:text-sky-300 whitespace-nowrap"
                        >
                          {isGenerating ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="h-3.5 w-3.5" />
                          )}
                          <span>{customPlan ? 'Refresh custom plan' : 'Generate custom plan'}</span>
                        </button>

                        <a
                          href={resource.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-600 hover:text-sky-500 dark:text-sky-400"
                        >
                          <span>{resource.label}</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </section>
        </>
      )}
    </div>
  );
};
