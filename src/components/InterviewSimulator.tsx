import React, { useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Loader2,
  MessageSquare,
  Send,
  Sparkles,
} from 'lucide-react';
import { CAREERS, LEVEL_LABELS, createId, todayIso } from '../data/catalog';
import type {
  AppState,
  InterviewDifficulty,
  InterviewEvaluation,
  InterviewQuestion,
  InterviewSession,
} from '../types';

interface InterviewSimulatorProps {
  state: AppState;
  onSaveSession: (session: InterviewSession, isNew: boolean) => void;
  onToast: (message: string) => void;
}

export const InterviewSimulator: React.FC<InterviewSimulatorProps> = ({
  state,
  onSaveSession,
  onToast,
}) => {
  const career = CAREERS[state.career];

  // Auto-calibrate difficulty from the user's average proficiency on career skills
  const avgCareerSkillLevel = (() => {
    const levels: number[] = career.requiredSkills.map((skillName) => {
      const match = state.skills.find((s) => s.name.toLowerCase() === skillName.toLowerCase());
      return match ? match.level : 0;
    });
    const sum = levels.reduce((a, b) => a + b, 0);
    return levels.length ? sum / levels.length : 0;
  })();

  const recommendedDifficulty: InterviewDifficulty =
    avgCareerSkillLevel >= 2.5 ? 'Advanced' : avgCareerSkillLevel >= 1.2 ? 'Intermediate' : 'Beginner';

  const [focusSkill, setFocusSkill] = useState<string>('All core skills');
  const [difficulty, setDifficulty] = useState<InterviewDifficulty>(recommendedDifficulty);
  const [questionCount, setQuestionCount] = useState<number>(3);
  const [activeSession, setActiveSession] = useState<InterviewSession | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [draftAnswer, setDraftAnswer] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [evaluating, setEvaluating] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleGenerate = async () => {
    setErrorMsg(null);
    setGenerating(true);
    try {
      const currentSkills = state.skills.map((s) => `${s.name} (${LEVEL_LABELS[s.level]})`);
      const response = await fetch('/api/interview/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          career: state.career,
          careerTitle: career.title,
          focusSkill,
          difficulty,
          currentSkills,
          count: questionCount,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setErrorMsg(data?.error || 'Could not generate interview questions right now.');
        return;
      }

      const session: InterviewSession = {
        id: createId(),
        career: state.career,
        careerTitle: career.title,
        difficulty,
        focusSkill,
        questions: (data.questions || []) as InterviewQuestion[],
        completedCount: 0,
        averageScore: 0,
        date: todayIso(),
      };

      setActiveSession(session);
      setActiveIndex(0);
      setDraftAnswer('');
      setShowHint(false);
      onSaveSession(session, true);
      onToast(`Generated ${session.questions.length} tailored interview questions`);
    } catch {
      setErrorMsg('Network error while generating interview questions.');
    } finally {
      setGenerating(false);
    }
  };

  const currentQuestion = activeSession?.questions[activeIndex];

  const handleSelectQuestion = (idx: number) => {
    if (!activeSession) return;
    setActiveIndex(idx);
    setDraftAnswer(activeSession.questions[idx]?.userAnswer || '');
    setShowHint(false);
    setErrorMsg(null);
  };

  const handleEvaluate = async () => {
    if (!activeSession || !currentQuestion) return;
    const trimmed = draftAnswer.trim();
    if (trimmed.length < 10) {
      setErrorMsg('Write a slightly longer answer (at least 10 characters) to get AI feedback.');
      return;
    }

    setErrorMsg(null);
    setEvaluating(true);
    try {
      const response = await fetch('/api/interview/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          careerTitle: activeSession.careerTitle,
          skill: currentQuestion.skill,
          difficulty: currentQuestion.difficulty,
          question: currentQuestion.question,
          answer: trimmed,
        }),
      });
      const data = await response.json();
      if (!response.ok) {
        setErrorMsg(data?.error || 'Could not evaluate your answer right now.');
        return;
      }

      const evaluation: InterviewEvaluation = {
        score: Number(data.score) || 5,
        verdict: String(data.verdict || ''),
        strengths: Array.isArray(data.strengths) ? data.strengths : [],
        improvements: Array.isArray(data.improvements) ? data.improvements : [],
        modelAnswer: String(data.modelAnswer || ''),
      };

      const updatedQuestions = activeSession.questions.map((q, i) =>
        i === activeIndex ? { ...q, userAnswer: trimmed, evaluation } : q,
      );
      const scored = updatedQuestions.filter((q) => q.evaluation);
      const avg = scored.length
        ? Math.round((scored.reduce((acc, q) => acc + (q.evaluation?.score || 0), 0) / scored.length) * 10) / 10
        : 0;

      const updatedSession: InterviewSession = {
        ...activeSession,
        questions: updatedQuestions,
        completedCount: scored.length,
        averageScore: avg,
      };

      setActiveSession(updatedSession);
      onSaveSession(updatedSession, false);
      onToast(`Scored ${evaluation.score}/10 — feedback saved`);
    } catch {
      setErrorMsg('Network error while evaluating your answer.');
    } finally {
      setEvaluating(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Setup Panel */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726]">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              AI Interview Practice Simulator
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
              Tailored for <span className="font-medium text-slate-900 dark:text-slate-200">{career.title}</span> · Recommended level based on your Passport:{' '}
              <span className="font-medium text-sky-600 dark:text-sky-400">{recommendedDifficulty}</span>
            </p>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-4">
          <div className="md:col-span-2">
            <label htmlFor="iv-skill" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Focus skill
            </label>
            <select
              id="iv-skill"
              value={focusSkill}
              onChange={(e) => setFocusSkill(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-2 focus:outline-sky-500/30 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100"
            >
              <option value="All core skills">All {career.title} skills (mixed)</option>
              {career.requiredSkills.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="iv-diff" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Difficulty
            </label>
            <select
              id="iv-diff"
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as InterviewDifficulty)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-2 focus:outline-sky-500/30 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100"
            >
              <option value="Beginner">Beginner</option>
              <option value="Intermediate">Intermediate</option>
              <option value="Advanced">Advanced</option>
            </select>
          </div>

          <div>
            <label htmlFor="iv-count" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Questions
            </label>
            <select
              id="iv-count"
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-2 focus:outline-sky-500/30 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100"
            >
              <option value={3}>3 questions</option>
              <option value={5}>5 questions</option>
            </select>
          </div>
        </div>

        {errorMsg && (
          <p className="mt-4 rounded-lg border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-200">
            {errorMsg}
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={generating}
            onClick={handleGenerate}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-500 disabled:opacity-60 whitespace-nowrap"
          >
            {generating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            <span>{generating ? 'Generating interview...' : activeSession ? 'New Mock Interview' : 'Start Mock Interview'}</span>
          </button>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Sessions save privately to your account so you can review past feedback anytime.
          </span>
        </div>
      </section>

      {/* Active Session Workspace */}
      {activeSession && currentQuestion && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726]">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              {activeSession.questions.map((q, idx) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => handleSelectQuestion(idx)}
                  className={`min-h-[34px] rounded-md px-3 py-1 font-mono text-xs font-medium transition-colors tabular-nums ${
                    idx === activeIndex
                      ? 'bg-sky-600 text-white'
                      : q.evaluation
                        ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 dark:bg-emerald-500/15 dark:text-emerald-300'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  Q{idx + 1}
                  {q.evaluation ? ` · ${q.evaluation.score}/10` : ''}
                </button>
              ))}
            </div>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {activeSession.completedCount}/{activeSession.questions.length} answered
              {activeSession.completedCount > 0 ? ` · Avg ${activeSession.averageScore}/10` : ''}
            </span>
          </div>

          <div className="mt-5 space-y-4">
            <div className="text-xs text-slate-500 dark:text-slate-400">
              {[currentQuestion.category, currentQuestion.skill, currentQuestion.difficulty].join(' · ')}
            </div>
            <h3 className="font-display text-xl font-semibold leading-snug text-slate-900 dark:text-slate-50">
              {currentQuestion.question}
            </h3>

            <div>
              <button
                type="button"
                onClick={() => setShowHint((v) => !v)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-sky-600 hover:text-sky-500 dark:text-sky-400"
              >
                <HelpCircle className="h-3.5 w-3.5" />
                <span>{showHint ? 'Hide hint' : 'Show hint'}</span>
              </button>
              {showHint && (
                <p className="mt-2 rounded-lg bg-slate-50 p-3 text-sm text-slate-700 dark:bg-[#090D16] dark:text-slate-300">
                  {currentQuestion.hint}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="iv-answer" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Your answer
              </label>
              <textarea
                id="iv-answer"
                rows={5}
                value={draftAnswer}
                onChange={(e) => setDraftAnswer(e.target.value)}
                placeholder="Type how you would answer this question in a real interview..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-2 focus:outline-sky-500/30 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={activeIndex === 0}
                  onClick={() => handleSelectQuestion(activeIndex - 1)}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Previous</span>
                </button>
                <button
                  type="button"
                  disabled={activeIndex >= activeSession.questions.length - 1}
                  onClick={() => handleSelectQuestion(activeIndex + 1)}
                  className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  <span>Next</span>
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={evaluating}
                onClick={handleEvaluate}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-500 disabled:opacity-60 whitespace-nowrap"
              >
                {evaluating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                <span>{evaluating ? 'Evaluating...' : currentQuestion.evaluation ? 'Re-evaluate Answer' : 'Get AI Feedback'}</span>
              </button>
            </div>

            {/* AI Feedback Output */}
            {currentQuestion.evaluation && (
              <div className="mt-6 space-y-4 border-t border-slate-200 pt-5 dark:border-slate-800">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <MessageSquare className="h-4 w-4 text-sky-600 dark:text-sky-400" />
                    <h4 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                      Coach Feedback
                    </h4>
                  </div>
                  <span
                    className={`font-mono text-xl font-bold tabular-nums ${
                      currentQuestion.evaluation.score >= 7
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : currentQuestion.evaluation.score >= 5
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-rose-600 dark:text-rose-400'
                    }`}
                  >
                    {currentQuestion.evaluation.score} / 10
                  </span>
                </div>

                <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">
                  {currentQuestion.evaluation.verdict}
                </p>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2 text-sm">
                  <div>
                    <p className="font-semibold text-emerald-700 dark:text-emerald-400">Strengths</p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-5 text-slate-600 dark:text-slate-300">
                      {currentQuestion.evaluation.strengths.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <p className="font-semibold text-amber-700 dark:text-amber-400">To improve</p>
                    <ul className="mt-1.5 list-disc space-y-1 pl-5 text-slate-600 dark:text-slate-300">
                      {currentQuestion.evaluation.improvements.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="rounded-lg bg-slate-50 p-4 text-sm dark:bg-[#090D16]">
                  <p className="font-semibold text-slate-900 dark:text-slate-100">Model answer outline</p>
                  <p className="mt-1 leading-relaxed text-slate-600 dark:text-slate-300">
                    {currentQuestion.evaluation.modelAnswer || currentQuestion.sampleOutline}
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>
      )}

      {/* Past Saved Sessions */}
      {state.interviews.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726]">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Saved practice sessions
          </h3>
          <div className="mt-3 divide-y divide-slate-200 dark:divide-slate-800 text-sm">
            {state.interviews.slice(0, 6).map((session) => (
              <div key={session.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-medium text-slate-900 dark:text-slate-100">
                    {session.careerTitle} · {session.focusSkill}
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                    {session.difficulty} · {session.completedCount}/{session.questions.length} evaluated · {session.date}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  {session.completedCount > 0 && (
                    <span className="font-mono text-sm font-semibold text-sky-600 dark:text-sky-400 tabular-nums">
                      Avg {session.averageScore}/10
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      setActiveSession(session);
                      setActiveIndex(0);
                      setDraftAnswer(session.questions[0]?.userAnswer || '');
                      setShowHint(false);
                    }}
                    className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                  >
                    Review
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
};
