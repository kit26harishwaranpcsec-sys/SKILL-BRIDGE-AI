import React, { useState } from 'react';
import { AlertCircle, Loader2, Save, Sparkles, X } from 'lucide-react';
import { LEVEL_LABELS, LEVEL_OPTIONS, runRuleBasedAnalysis, todayIso } from '../data/catalog';
import type { AnalysisItem, AnalysisMode, AnalysisResult, AppState, SkillLevel, SkillProofForm } from '../types';

interface SkillProofViewProps {
  state: AppState;
  aiAvailable: boolean | null;
  onSaveForm: (form: SkillProofForm) => void;
  onSetAnalysis: (analysis: AnalysisResult | null) => void;
  onSetMode: (mode: AnalysisMode) => void;
  onUpdateAnalysisLevel: (index: number, level: SkillLevel) => void;
  onRemoveAnalysisItem: (index: number) => void;
  onSaveAnalysisToPassport: () => void;
}

const FIELDS: Array<{
  key: keyof SkillProofForm;
  label: string;
  placeholder: string;
  multiline?: boolean;
}> = [
  { key: 'edu', label: 'Education', placeholder: 'e.g. BSc Computer Science, 2nd year' },
  { key: 'course', label: 'Course / degree', placeholder: 'e.g. Computer Science, Data Analytics' },
  { key: 'interests', label: 'Interests', placeholder: 'e.g. web apps, data visualization, UI design' },
  { key: 'goal', label: 'Career goal', placeholder: 'e.g. Full Stack Developer' },
  {
    key: 'projects',
    label: 'Projects completed',
    placeholder: 'e.g. Portfolio website (HTML, CSS, JS); Python expense tracker',
    multiline: true,
  },
  {
    key: 'exp',
    label: 'Experience & volunteering',
    placeholder: 'Internships, coding labs, student clubs, freelance or community work',
    multiline: true,
  },
  { key: 'langs', label: 'Programming languages', placeholder: 'e.g. Python, JavaScript, Java, SQL' },
  { key: 'tools', label: 'Tools & platforms', placeholder: 'e.g. VS Code, Git, GitHub, Figma, Excel' },
  { key: 'certs', label: 'Certificates', placeholder: 'e.g. Google Data Analytics, AWS Cloud Practitioner' },
  { key: 'ach', label: 'Achievements', placeholder: 'e.g. Won university hackathon, dean’s list' },
  { key: 'self', label: 'Self-reported soft skills', placeholder: 'e.g. communication, teamwork, leadership' },
];

export const SkillProofView: React.FC<SkillProofViewProps> = ({
  state,
  aiAvailable,
  onSaveForm,
  onSetAnalysis,
  onSetMode,
  onUpdateAnalysisLevel,
  onRemoveAnalysisItem,
  onSaveAnalysisToPassport,
}) => {
  const [form, setForm] = useState<SkillProofForm>(state.form);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleChange = (key: keyof SkillProofForm, value: string) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const runOfflineFallback = (submitted: SkillProofForm) => {
    const items = runRuleBasedAnalysis(submitted);
    onSetAnalysis({
      source: 'rule',
      items,
      summary:
        items.length > 0
          ? `Identified ${items.length} evidenced skills from your profile inputs using deterministic keyword matching.`
          : undefined,
      ts: todayIso(),
    });
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const combined = Object.values(form).join('').trim();
    if (combined.length < 5) {
      setErrorMsg('Please enter more details about your projects, coursework, or tools first.');
      return;
    }

    onSaveForm(form);
    setErrorMsg(null);
    setLoading(true);

    if (state.analysisMode === 'rule') {
      window.setTimeout(() => {
        runOfflineFallback(form);
        setLoading(false);
      }, 280);
      return;
    }

    try {
      const response = await fetch('/api/analyze-skills', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ form }),
      });

      const data = await response.json();
      if (!response.ok) {
        setErrorMsg(data?.error || 'Could not complete Gemini analysis. You can retry or run Offline Rule-Based Analysis.');
        setLoading(false);
        return;
      }

      onSetAnalysis({
        source: 'gemini',
        summary: data.summary,
        recommendations: data.recommendations,
        items: Array.isArray(data.items) ? (data.items as AnalysisItem[]) : [],
        ts: data.ts || todayIso(),
      });
    } catch {
      setErrorMsg('Could not reach the analysis server. Check your connection or switch to Offline Rule-Based Analysis.');
    } finally {
      setLoading(false);
    }
  };

  const result = state.analysis;
  const strengths = result ? result.items.filter((x) => x.level >= 2).map((x) => x.name) : [];
  const develop = result ? result.items.filter((x) => x.level < 2).map((x) => x.name) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">
            SkillProof AI
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            Describe your coursework, projects, and tools to extract structured, evidence-linked skills.
          </p>
        </div>

        <div
          className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-[#0D1320] shrink-0 self-start md:self-auto"
          role="group"
          aria-label="Analysis engine"
        >
          <button
            type="button"
            onClick={() => onSetMode('gemini')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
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
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              state.analysisMode === 'rule'
                ? 'bg-white text-slate-900 shadow-xs dark:bg-sky-600 dark:text-white'
                : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
            }`}
          >
            Offline Rule-Based
          </button>
        </div>
      </div>

      {state.analysisMode === 'gemini' && aiAvailable === false && (
        <div className="flex flex-col gap-3 rounded-xl border border-amber-300/70 bg-amber-50 p-4 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-200">
          <p>
            Gemini AI is currently unavailable on the server. Switch to Offline Rule-Based Analysis to extract skills locally without an API key.
          </p>
          <button
            type="button"
            onClick={() => onSetMode('rule')}
            className="rounded-lg border border-amber-400 bg-white px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-900/40 dark:text-amber-100 whitespace-nowrap shrink-0"
          >
            Switch to Offline
          </button>
        </div>
      )}

      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726]">
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {FIELDS.map((field) => (
              <div key={field.key} className={field.multiline ? 'md:col-span-2' : ''}>
                <label
                  htmlFor={`proof-${field.key}`}
                  className="block text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  {field.label}
                </label>
                {field.multiline ? (
                  <textarea
                    id={`proof-${field.key}`}
                    rows={3}
                    value={form[field.key]}
                    onChange={(e) => handleChange(field.key, e.target.value)}
                    placeholder={field.placeholder}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-2 focus:outline-sky-500/30 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100"
                  />
                ) : (
                  <input
                    id={`proof-${field.key}`}
                    type="text"
                    value={form[field.key]}
                    onChange={(e) => handleChange(field.key, e.target.value)}
                    placeholder={field.placeholder}
                    className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-2 focus:outline-sky-500/30 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100"
                  />
                )}
              </div>
            ))}
          </div>

          {errorMsg && (
            <div className="flex flex-col gap-3 rounded-lg border border-rose-300 bg-rose-50 p-4 text-sm text-rose-900 sm:flex-row sm:items-center sm:justify-between dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-200">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{errorMsg}</span>
              </div>
              {state.analysisMode === 'gemini' && (
                <button
                  type="button"
                  onClick={() => {
                    onSetMode('rule');
                    runOfflineFallback(form);
                  }}
                  className="rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-medium text-rose-900 hover:bg-rose-100 dark:border-rose-500/40 dark:bg-rose-900/40 dark:text-rose-100 whitespace-nowrap shrink-0"
                >
                  Run Offline Analysis
                </button>
              )}
            </div>
          )}

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="submit"
              disabled={loading}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-sky-600 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-60 whitespace-nowrap"
            >
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              <span>{loading ? 'Analyzing profile...' : 'Analyze My Skills'}</span>
            </button>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {state.analysisMode === 'gemini'
                ? 'Powered by Gemini AI · estimates are reviewable before saving'
                : 'Runs locally in your browser · no network required'}
            </span>
          </div>
        </form>
      </section>

      {loading && (
        <section className="rounded-xl border border-slate-200 bg-white p-8 dark:border-slate-800/90 dark:bg-[#101726]">
          <div className="space-y-3 animate-pulse">
            <div className="h-5 w-48 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-full rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-4 w-5/6 rounded bg-slate-200 dark:bg-slate-800" />
            <div className="h-10 w-full rounded bg-slate-200 dark:bg-slate-800 mt-4" />
          </div>
        </section>
      )}

      {!loading && result && (
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726]">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Analysis results
            </h2>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {result.source === 'gemini' ? 'Gemini AI estimate' : 'Rule-based estimate'} · {result.ts} · Not officially verified
            </span>
          </div>

          {result.summary && (
            <p className="mt-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">{result.summary}</p>
          )}

          {result.items.length > 0 ? (
            <>
              <div className="mt-4 grid grid-cols-1 gap-3 border-y border-slate-200 py-4 text-sm sm:grid-cols-2 dark:border-slate-800">
                <div>
                  <span className="font-medium text-emerald-700 dark:text-emerald-400">Strengths:</span>{' '}
                  <span className="text-slate-700 dark:text-slate-300">
                    {strengths.length ? strengths.join(', ') : 'None at Intermediate+ yet'}
                  </span>
                </div>
                <div>
                  <span className="font-medium text-amber-700 dark:text-amber-400">Needs development:</span>{' '}
                  <span className="text-slate-700 dark:text-slate-300">
                    {develop.length ? develop.join(', ') : 'None'}
                  </span>
                </div>
              </div>

              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                      <th className="py-2.5 pr-4 font-medium">Skill</th>
                      <th className="py-2.5 pr-4 font-medium">Category</th>
                      <th className="py-2.5 pr-4 font-medium">Evidence</th>
                      <th className="py-2.5 pr-4 text-right font-medium">Confidence</th>
                      <th className="py-2.5 pr-4 font-medium">Estimated level</th>
                      <th className="py-2.5 text-right font-medium w-10">
                        <span className="sr-only">Remove</span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {result.items.map((item, idx) => (
                      <tr key={`${item.name}-${idx}`}>
                        <td className="py-3 pr-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                          {item.name}
                        </td>
                        <td className="py-3 pr-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {item.cat}
                        </td>
                        <td className="py-3 pr-4 text-slate-600 dark:text-slate-400 max-w-xs">{item.ev}</td>
                        <td className="py-3 pr-4 text-right font-mono text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                          {item.conf}%
                        </td>
                        <td className="py-3 pr-4 whitespace-nowrap">
                          <select
                            aria-label={`Level for ${item.name}`}
                            value={item.level}
                            onChange={(e) => onUpdateAnalysisLevel(idx, Number(e.target.value) as SkillLevel)}
                            className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100"
                          >
                            {LEVEL_OPTIONS.map((lv) => (
                              <option key={lv} value={lv}>
                                {LEVEL_LABELS[lv]}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="py-3 text-right">
                          <button
                            type="button"
                            onClick={() => onRemoveAnalysisItem(idx)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/40 dark:hover:text-rose-400"
                            aria-label={`Remove ${item.name} from results`}
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {result.recommendations && result.recommendations.length > 0 && (
                <div className="mt-6 border-t border-slate-200 pt-5 dark:border-slate-800">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Recommended next steps
                  </h3>
                  <ul className="mt-2.5 list-disc space-y-1.5 pl-5 text-sm text-slate-600 dark:text-slate-300">
                    {result.recommendations.map((rec, idx) => (
                      <li key={idx}>{rec}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="mt-6 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onSaveAnalysisToPassport}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-500 whitespace-nowrap"
                >
                  <Save className="h-4 w-4" />
                  <span>Save Results to Passport</span>
                </button>
                <span className="text-xs text-slate-500 dark:text-slate-400">
                  Existing skills keep the higher proficiency level.
                </span>
              </div>
            </>
          ) : (
            <p className="mt-4 text-sm text-slate-600 dark:text-slate-400">
              No skills matched your input. Add more specifics such as programming languages, tools, or coursework projects and run again.
            </p>
          )}
        </section>
      )}
    </div>
  );
};
