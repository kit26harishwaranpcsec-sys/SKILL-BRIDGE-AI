import React, { useEffect, useState } from 'react';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { QUIZ_PASS_THRESHOLD, type QuizQuestion } from '../types/roadmap';

interface StageQuizPanelProps {
  stageId: string;
  questions: QuizQuestion[];
  bestScore: number;
  quizPassed: boolean;
  onQuizSubmitted: (scorePct: number, passed: boolean) => void;
}

export const StageQuizPanel: React.FC<StageQuizPanelProps> = ({
  stageId,
  questions,
  bestScore,
  quizPassed,
  onQuizSubmitted,
}) => {
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [submitted, setSubmitted] = useState(false);
  const [lastScore, setLastScore] = useState<number | null>(null);

  // Reset local selections whenever the learner switches stages
  useEffect(() => {
    setAnswers({});
    setSubmitted(false);
    setLastScore(null);
  }, [stageId]);

  const answeredCount = questions.filter((q) => answers[q.id] !== undefined).length;
  const allAnswered = questions.length > 0 && answeredCount === questions.length;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!allAnswered) return;
    const correct = questions.reduce(
      (acc, q) => acc + (answers[q.id] === q.correctIndex ? 1 : 0),
      0,
    );
    const pct = Math.round((correct / questions.length) * 100);
    const passed = pct >= QUIZ_PASS_THRESHOLD;
    setLastScore(pct);
    setSubmitted(true);
    onQuizSubmitted(pct, passed);
  };

  const handleRetake = () => {
    setAnswers({});
    setSubmitted(false);
    setLastScore(null);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
            Knowledge Check Quiz
          </h3>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Score at least <span className="font-mono font-semibold">{QUIZ_PASS_THRESHOLD}%</span> to pass this stage quiz.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {bestScore > 0 && (
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              Best: <strong className="text-slate-900 dark:text-slate-100">{bestScore}%</strong>
            </span>
          )}
          {quizPassed && (
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
              Passed
            </span>
          )}
        </div>
      </div>

      <div className="space-y-4">
        {questions.map((q, qIdx) => {
          const selected = answers[q.id];
          const isCorrect = selected === q.correctIndex;

          return (
            <fieldset
              key={q.id}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#090D16]"
            >
              <legend className="sr-only">{q.prompt}</legend>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                <span className="mr-2 font-mono text-xs text-slate-400">{qIdx + 1}.</span>
                {q.prompt}
              </p>

              <div className="mt-3 space-y-2">
                {q.options.map((option, optIdx) => {
                  const chosen = selected === optIdx;
                  const rightOption = optIdx === q.correctIndex;

                  let style =
                    'border-slate-200 bg-white text-slate-700 hover:border-sky-400 dark:border-slate-800 dark:bg-[#101726] dark:text-slate-200 dark:hover:border-sky-500/60';
                  if (submitted) {
                    if (rightOption) {
                      style =
                        'border-emerald-500/60 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-200';
                    } else if (chosen && !rightOption) {
                      style =
                        'border-rose-500/60 bg-rose-50 text-rose-900 dark:bg-rose-950/30 dark:text-rose-200';
                    } else {
                      style =
                        'border-slate-200 bg-white/60 text-slate-500 dark:border-slate-800 dark:bg-[#101726]/50 dark:text-slate-400';
                    }
                  } else if (chosen) {
                    style =
                      'border-sky-500 bg-sky-50 text-sky-900 dark:border-sky-400 dark:bg-sky-500/15 dark:text-sky-100';
                  }

                  return (
                    <label
                      key={`${q.id}-${optIdx}`}
                      className={`flex cursor-pointer items-start gap-3 rounded-lg border px-3.5 py-2.5 text-sm transition-colors ${style}`}
                    >
                      <input
                        type="radio"
                        name={q.id}
                        value={optIdx}
                        checked={chosen}
                        disabled={submitted}
                        onChange={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                        className="mt-1 h-4 w-4 text-sky-600 focus:ring-sky-500 shrink-0"
                      />
                      <span className="flex-1">{option}</span>
                      {submitted && rightOption && (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      )}
                      {submitted && chosen && !rightOption && (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
                      )}
                    </label>
                  );
                })}
              </div>

              {submitted && (
                <p
                  className={`mt-3 text-xs leading-relaxed ${
                    isCorrect
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <strong>{isCorrect ? 'Correct: ' : 'Explanation: '}</strong>
                  {q.explanation}
                </p>
              )}
            </fieldset>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        {!submitted ? (
          <>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {answeredCount} / {questions.length} answered
            </span>
            <button
              type="submit"
              disabled={!allAnswered}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-sky-600 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-500 disabled:opacity-50"
            >
              Submit Quiz
            </button>
          </>
        ) : (
          <div className="flex w-full flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 dark:border-slate-800 dark:bg-[#090D16]">
            <div className="flex items-center gap-2 text-sm">
              {(lastScore ?? 0) >= QUIZ_PASS_THRESHOLD ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              ) : (
                <XCircle className="h-4 w-4 text-amber-500" />
              )}
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                Score: <span className="font-mono tabular-nums">{lastScore}%</span>
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                {(lastScore ?? 0) >= QUIZ_PASS_THRESHOLD
                  ? '— Quiz passed!'
                  : `— Need ${QUIZ_PASS_THRESHOLD}% to pass. Review explanations and retry.`}
              </span>
            </div>
            <button
              type="button"
              onClick={handleRetake}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-white dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Retake Quiz</span>
            </button>
          </div>
        )}
      </div>
    </form>
  );
};
