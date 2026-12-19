import React, { useRef } from 'react';
import { Download, RotateCcw, Trash2, Upload } from 'lucide-react';
import type { AnalysisMode, AppState } from '../types';

interface SettingsViewProps {
  state: AppState;
  theme: 'dark' | 'light';
  aiAvailable: boolean | null;
  onSetTheme: (theme: 'dark' | 'light') => void;
  onSetMode: (mode: AnalysisMode) => void;
  onExportJson: () => void;
  onImportJson: (file: File) => void;
  onRequestReset: () => void;
  onRequestClear: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  state,
  theme,
  aiAvailable,
  onSetTheme,
  onSetMode,
  onExportJson,
  onImportJson,
  onRequestReset,
  onRequestClear,
}) => {
  const fileRef = useRef<HTMLInputElement | null>(null);

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">
          Settings
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          Manage your analysis preference, display appearance, and local data backups.
        </p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726]">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          SkillProof analysis engine
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Choose whether SkillProof runs Gemini AI on the server or offline deterministic keyword extraction in your browser.
        </p>
        <div className="mt-4 inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#090D16]">
          <button
            type="button"
            onClick={() => onSetMode('gemini')}
            className={`rounded-md px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
              state.analysisMode === 'gemini'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-sky-600 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            Gemini AI
          </button>
          <button
            type="button"
            onClick={() => onSetMode('rule')}
            className={`rounded-md px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
              state.analysisMode === 'rule'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-sky-600 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            Offline Rule-Based
          </button>
        </div>
        {aiAvailable === false && (
          <p className="mt-3 text-xs text-amber-700 dark:text-amber-400">
            Server Gemini AI is not configured right now. Offline Rule-Based Analysis remains available with zero setup.
          </p>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726]">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          Appearance
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Switch between dark and light workspaces. PDF exports always print cleanly on a white page.
        </p>
        <div className="mt-4 inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#090D16]">
          <button
            type="button"
            onClick={() => onSetTheme('dark')}
            className={`rounded-md px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
              theme === 'dark'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-sky-600 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            Dark mode
          </button>
          <button
            type="button"
            onClick={() => onSetTheme('light')}
            className={`rounded-md px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
              theme === 'light'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-sky-600 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            Light mode
          </button>
        </div>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726]">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          Data backup & reset
        </h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          Your Skill Passport, projects, and roadmap progress are stored locally in this browser. Export a JSON copy anytime to keep a backup or move devices.
        </p>
        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onExportJson}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            <span>Export JSON</span>
          </button>

          <input
            ref={fileRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) onImportJson(file);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Upload className="h-4 w-4" />
            <span>Import JSON</span>
          </button>

          <button
            type="button"
            onClick={onRequestReset}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reset Demo Data</span>
          </button>

          <button
            type="button"
            onClick={onRequestClear}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-rose-300 bg-white px-4 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50 dark:border-rose-500/40 dark:bg-transparent dark:text-rose-400 dark:hover:bg-rose-950/40 whitespace-nowrap"
          >
            <Trash2 className="h-4 w-4" />
            <span>Clear All Data</span>
          </button>
        </div>
      </section>
    </div>
  );
};
