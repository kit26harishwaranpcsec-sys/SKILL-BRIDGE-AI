import React, { useState } from 'react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Lightbulb,
  Loader2,
  Play,
  RotateCcw,
  Terminal,
  XCircle,
} from 'lucide-react';
import type { CodeRunResult, WorkingProblem } from '../types/roadmap';
import { runWorkingProblemCode } from '../utils/codeRunner';

interface WorkingProblemCardProps {
  problem: WorkingProblem;
  codeDraft: string;
  problemPassed: boolean;
  attempts: number;
  onCodeChange: (code: string) => void;
  onRunComplete: (result: CodeRunResult, code: string) => void;
}

const LANGUAGE_LABELS: Record<WorkingProblem['language'], string> = {
  javascript: 'JavaScript (Live Sandbox)',
  sql: 'SQL Query Validator',
  html: 'HTML Semantic Validator',
  python: 'Python Structure Validator',
};

export const WorkingProblemCard: React.FC<WorkingProblemCardProps> = ({
  problem,
  codeDraft,
  problemPassed,
  attempts,
  onCodeChange,
  onRunComplete,
}) => {
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState<CodeRunResult | null>(null);
  const [hintsShown, setHintsShown] = useState(0);
  const [showSolution, setShowSolution] = useState(false);

  const handleRun = async () => {
    setRunning(true);
    try {
      const outcome = await runWorkingProblemCode(problem, codeDraft);
      setResult(outcome);
      onRunComplete(outcome, codeDraft);
    } finally {
      setRunning(false);
    }
  };

  const handleReset = () => {
    onCodeChange(problem.starterCode);
    setResult(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const target = e.currentTarget;
      const start = target.selectionStart;
      const end = target.selectionEnd;
      const updated = `${codeDraft.slice(0, start)}  ${codeDraft.slice(end)}`;
      onCodeChange(updated);
      window.requestAnimationFrame(() => {
        target.selectionStart = start + 2;
        target.selectionEnd = start + 2;
      });
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
            <span className="font-mono font-medium text-sky-600 dark:text-sky-400">
              {LANGUAGE_LABELS[problem.language]}
            </span>
            <span aria-hidden="true">·</span>
            <span>{problem.difficulty}</span>
            {attempts > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {attempts} {attempts === 1 ? 'run' : 'runs'}
                </span>
              </>
            )}
          </div>
          <h3 className="mt-1 font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
            {problem.title}
          </h3>
        </div>

        {problemPassed && (
          <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-600 dark:text-emerald-400 shrink-0">
            <CheckCircle2 className="h-4 w-4" />
            <span>Passed</span>
          </div>
        )}
      </div>

      <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300">{problem.prompt}</p>

      {/* Code editor */}
      <div className="overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 bg-slate-50 px-4 py-2 dark:border-slate-800 dark:bg-[#090D16]">
          <span className="inline-flex items-center gap-1.5 font-mono text-xs text-slate-500 dark:text-slate-400">
            <Terminal className="h-3.5 w-3.5" />
            <span>solution.{problem.language === 'javascript' ? 'js' : problem.language === 'python' ? 'py' : problem.language}</span>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSolution((v) => !v)}
              className="inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-200/70 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            >
              {showSolution ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              <span>{showSolution ? 'Hide solution' : 'Show solution'}</span>
            </button>
          </div>
        </div>

        <textarea
          value={codeDraft}
          onChange={(e) => onCodeChange(e.target.value)}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          rows={9}
          aria-label="Working problem code editor"
          className="block w-full resize-y bg-white p-4 font-mono text-[13px] leading-relaxed text-slate-900 focus:outline-none dark:bg-[#0B111E] dark:text-slate-100"
        />
      </div>

      {/* Hints & Solution */}
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={running}
          onClick={handleRun}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-500 disabled:opacity-60 whitespace-nowrap"
        >
          {running ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
          <span>{running ? 'Running tests...' : 'Run Tests'}</span>
        </button>

        {hintsShown < problem.hints.length && (
          <button
            type="button"
            onClick={() => setHintsShown((c) => Math.min(problem.hints.length, c + 1))}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Lightbulb className="h-3.5 w-3.5 text-amber-500" />
            <span>
              {hintsShown === 0 ? 'Show hint' : `Next hint (${hintsShown}/${problem.hints.length})`}
            </span>
          </button>
        )}
      </div>

      {hintsShown > 0 && (
        <div className="rounded-lg border border-amber-300/60 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-500/25 dark:bg-amber-950/20 dark:text-amber-100 space-y-1.5">
          <p className="text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-400">
            Hints
          </p>
          <ul className="list-disc space-y-1 pl-5">
            {problem.hints.slice(0, hintsShown).map((hint, idx) => (
              <li key={idx}>{hint}</li>
            ))}
          </ul>
        </div>
      )}

      {showSolution && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#090D16] space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Reference solution</p>
            <button
              type="button"
              onClick={() => onCodeChange(problem.sampleSolution)}
              className="text-xs font-medium text-sky-600 hover:text-sky-500 dark:text-sky-400"
            >
              Load into editor
            </button>
          </div>
          <pre className="overflow-x-auto font-mono text-xs leading-relaxed text-slate-800 dark:text-slate-200">
            {problem.sampleSolution}
          </pre>
        </div>
      )}

      {/* Test Results */}
      {result && (
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-[#090D16] space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              {result.passed ? (
                <CheckCircle2 className="h-4 w-4 text-emerald-500" />
              ) : (
                <XCircle className="h-4 w-4 text-rose-500" />
              )}
              <span
                className={`text-sm font-semibold ${
                  result.passed
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-700 dark:text-rose-400'
                }`}
              >
                {result.passed
                  ? `All ${result.totalCount} checks passed`
                  : `${result.passedCount} of ${result.totalCount} checks passed`}
              </span>
            </div>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {result.durationMs}ms
            </span>
          </div>

          {result.error && (
            <p className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 font-mono text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-200">
              {result.error}
            </p>
          )}

          {result.results.length > 0 && (
            <ul className="divide-y divide-slate-200 text-xs dark:divide-slate-800">
              {result.results.map((tc) => (
                <li key={tc.id} className="flex flex-col gap-1 py-2.5 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-2">
                    {tc.passed ? (
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                    ) : (
                      <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-500" />
                    )}
                    <span className="font-medium text-slate-800 dark:text-slate-200">{tc.label}</span>
                  </div>
                  <div className="pl-5 font-mono text-[11px] text-slate-500 dark:text-slate-400 sm:pl-0 sm:text-right">
                    {tc.error ? (
                      <span className="text-rose-600 dark:text-rose-400">{tc.error}</span>
                    ) : tc.passed ? (
                      <span>OK ({tc.actual})</span>
                    ) : (
                      <span>
                        Expected <span className="text-slate-800 dark:text-slate-200">{tc.expected}</span> · Got{' '}
                        <span className="text-rose-600 dark:text-rose-400">{tc.actual}</span>
                      </span>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}

          {result.logs.length > 0 && (
            <div className="border-t border-slate-200 pt-2.5 dark:border-slate-800">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">Console output</p>
              <pre className="mt-1 font-mono text-xs text-slate-700 dark:text-slate-300">
                {result.logs.join('\n')}
              </pre>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
