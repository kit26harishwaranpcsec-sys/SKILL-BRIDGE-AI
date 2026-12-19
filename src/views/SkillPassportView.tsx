import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Printer, Save, Search, Trash2, X } from 'lucide-react';
import { CAREERS, LEVEL_LABELS, LEVEL_OPTIONS } from '../data/catalog';
import type { AppState, Skill, SkillCategory, SkillLevel } from '../types';

interface SkillPassportViewProps {
  state: AppState;
  userEmail: string;
  onSaveSkill: (skill: { id?: string; name: string; cat: SkillCategory; level: SkillLevel; desc: string; ev: string }) => string | null;
  onDeleteSkill: (id: string) => void;
  onAddCert: (cert: string) => void;
  onRemoveCert: (index: number) => void;
  onAddAchievement: (ach: string) => void;
  onRemoveAchievement: (index: number) => void;
}

export const SkillPassportView: React.FC<SkillPassportViewProps> = ({
  state,
  userEmail,
  onSaveSkill,
  onDeleteSkill,
  onAddCert,
  onRemoveCert,
  onAddAchievement,
  onRemoveAchievement,
}) => {
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState<'All' | SkillCategory>('All');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [skillName, setSkillName] = useState('');
  const [skillCat, setSkillCat] = useState<SkillCategory>('Technical');
  const [skillLevel, setSkillLevel] = useState<SkillLevel>(2);
  const [skillDesc, setSkillDesc] = useState('');
  const [skillEv, setSkillEv] = useState('');
  const [skillError, setSkillError] = useState<string | null>(null);
  const [certInput, setCertInput] = useState('');
  const [achInput, setAchInput] = useState('');

  const filteredSkills = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.skills
      .filter((s) => (catFilter === 'All' ? true : s.cat === catFilter))
      .filter((s) =>
        !q
          ? true
          : s.name.toLowerCase().includes(q) ||
            s.desc.toLowerCase().includes(q) ||
            s.ev.toLowerCase().includes(q),
      )
      .sort((a, b) => b.level - a.level || a.name.localeCompare(b.name));
  }, [catFilter, search, state.skills]);

  const resetSkillForm = () => {
    setEditingId(null);
    setSkillName('');
    setSkillCat('Technical');
    setSkillLevel(2);
    setSkillDesc('');
    setSkillEv('');
    setSkillError(null);
  };

  const startEdit = (skill: Skill) => {
    setEditingId(skill.id);
    setSkillName(skill.name);
    setSkillCat(skill.cat);
    setSkillLevel(skill.level);
    setSkillDesc(skill.desc);
    setSkillEv(skill.ev);
    setSkillError(null);
  };

  const handleSkillSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const err = onSaveSkill({
      id: editingId ?? undefined,
      name: skillName,
      cat: skillCat,
      level: skillLevel,
      desc: skillDesc,
      ev: skillEv,
    });
    if (err) {
      setSkillError(err);
      return;
    }
    resetSkillForm();
  };

  const handleCertSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = certInput.trim();
    if (!clean) return;
    onAddCert(clean);
    setCertInput('');
  };

  const handleAchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = achInput.trim();
    if (!clean) return;
    onAddAchievement(clean);
    setAchInput('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between print-hidden">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">
            My Skill Passport
          </h1>
          <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
            A structured, printable summary of your skills, project evidence, certificates, and achievements.
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-500 whitespace-nowrap shrink-0"
        >
          <Printer className="h-4 w-4" />
          <span>Print / Save PDF</span>
        </button>
      </div>

      {/* Identity Card */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726] print-surface">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-baseline sm:justify-between">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">{state.p.name}</h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-400 print-muted">
              {[state.p.edu || 'Learner', `Target role: ${CAREERS[state.career].title}`, userEmail].filter(Boolean).join(' · ')}
            </p>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 print-muted">
            SkillBridge AI Passport
          </span>
        </div>
        {state.p.summary && (
          <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-700 dark:text-slate-300">{state.p.summary}</p>
        )}
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400 print-muted">
          Experience: {state.p.exp || 'Not listed'}
        </p>
        <p className="mt-4 border-t border-slate-200 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 print-muted">
          Note: Proficiency levels are self-reported or AI-estimated from user-submitted evidence and are not formally accredited.
        </p>
      </section>

      {/* Skills Table */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726] print-surface">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Skills ({state.skills.length})
          </h2>
          <div className="flex flex-wrap items-center gap-2.5 print-hidden">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search skills..."
                aria-label="Search skills"
                className="w-48 rounded-lg border border-slate-300 bg-white py-1.5 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-2 focus:outline-sky-500/30 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100"
              />
            </div>
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-800 dark:bg-[#090D16]">
              {(['All', 'Technical', 'Soft'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCatFilter(cat)}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    catFilter === cat
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-sky-600 dark:text-white'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400 print-muted">
                <th className="py-2.5 pr-4 font-medium">Skill</th>
                <th className="py-2.5 pr-4 font-medium">Category</th>
                <th className="py-2.5 pr-4 font-medium">Proficiency</th>
                <th className="py-2.5 pr-4 font-medium">Evidence</th>
                <th className="py-2.5 pr-4 font-medium">Added</th>
                <th className="py-2.5 text-right font-medium print-hidden">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredSkills.length > 0 ? (
                filteredSkills.map((skill) => (
                  <tr key={skill.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                    <td className="py-3 pr-4">
                      <p className="font-medium text-slate-900 dark:text-slate-100">{skill.name}</p>
                      {skill.desc && (
                        <p className="text-xs text-slate-500 dark:text-slate-400 print-muted">{skill.desc}</p>
                      )}
                    </td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">{skill.cat}</td>
                    <td className="py-3 pr-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {LEVEL_LABELS[skill.level]}
                    </td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-300 max-w-xs">{skill.ev || '—'}</td>
                    <td className="py-3 pr-4 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap print-muted">
                      {skill.date}
                    </td>
                    <td className="py-3 text-right whitespace-nowrap print-hidden">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => startEdit(skill)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-slate-600 hover:border-sky-400 hover:text-sky-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-sky-500 dark:hover:text-sky-300"
                          aria-label={`Edit ${skill.name}`}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteSkill(skill.id)}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-md border border-slate-200 text-rose-600 hover:border-rose-400 hover:bg-rose-50 dark:border-slate-700 dark:text-rose-400 dark:hover:bg-rose-950/40"
                          aria-label={`Delete ${skill.name}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                    {state.skills.length === 0
                      ? 'No skills added yet. Use the form below or run SkillProof AI.'
                      : 'No skills match your current filter.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Projects Summary */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726] print-surface">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          Projects ({state.projects.length})
        </h2>
        {state.projects.length > 0 ? (
          <div className="mt-4 divide-y divide-slate-200 dark:divide-slate-800">
            {state.projects.map((proj) => (
              <div key={proj.id} className="py-3 first:pt-1 last:pb-0">
                <p className="font-medium text-slate-900 dark:text-slate-100">{proj.name}</p>
                <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400 print-muted">{proj.desc}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">No projects added yet.</p>
        )}
      </section>

      {/* Certificates & Achievements */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726] print-surface">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Certificates ({state.certs.length})
          </h2>
          {state.certs.length > 0 ? (
            <ul className="mt-3 divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {state.certs.map((cert, i) => (
                <li key={`${cert}-${i}`} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="text-slate-800 dark:text-slate-200">{cert}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveCert(i)}
                    className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 print-hidden"
                    aria-label={`Remove certificate ${cert}`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">No certificates listed yet.</p>
          )}
          <form onSubmit={handleCertSubmit} className="mt-4 flex gap-2 print-hidden">
            <input
              type="text"
              value={certInput}
              onChange={(e) => setCertInput(e.target.value)}
              placeholder="Add certificate title"
              required
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-2 focus:outline-sky-500/30 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Add</span>
            </button>
          </form>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726] print-surface">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Achievements ({state.ach.length})
          </h2>
          {state.ach.length > 0 ? (
            <ul className="mt-3 divide-y divide-slate-200 dark:divide-slate-800 text-sm">
              {state.ach.map((item, i) => (
                <li key={`${item}-${i}`} className="flex items-center justify-between gap-3 py-2.5">
                  <span className="text-slate-800 dark:text-slate-200">{item}</span>
                  <button
                    type="button"
                    onClick={() => onRemoveAchievement(i)}
                    className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/40 dark:hover:text-rose-400 print-hidden"
                    aria-label={`Remove achievement ${item}`}
                  >
                    <X className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-slate-500 dark:text-slate-400">No achievements listed yet.</p>
          )}
          <form onSubmit={handleAchSubmit} className="mt-4 flex gap-2 print-hidden">
            <input
              type="text"
              value={achInput}
              onChange={(e) => setAchInput(e.target.value)}
              placeholder="Add achievement"
              required
              className="flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-2 focus:outline-sky-500/30 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Plus className="h-4 w-4" />
              <span>Add</span>
            </button>
          </form>
        </section>
      </div>

      {/* Add / Edit Skill Form */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726] print-hidden">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          {editingId ? 'Edit skill' : 'Add a skill'}
        </h2>
        <form onSubmit={handleSkillSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label htmlFor="sk-name" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Skill name
              </label>
              <input
                id="sk-name"
                type="text"
                required
                minLength={2}
                value={skillName}
                onChange={(e) => setSkillName(e.target.value)}
                placeholder="e.g. TypeScript"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-2 focus:outline-sky-500/30 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="sk-cat" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Category
              </label>
              <select
                id="sk-cat"
                value={skillCat}
                onChange={(e) => setSkillCat(e.target.value as SkillCategory)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-2 focus:outline-sky-500/30 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100"
              >
                <option value="Technical">Technical</option>
                <option value="Soft">Soft</option>
              </select>
            </div>
            <div>
              <label htmlFor="sk-lvl" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Proficiency
              </label>
              <select
                id="sk-lvl"
                value={skillLevel}
                onChange={(e) => setSkillLevel(Number(e.target.value) as SkillLevel)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-2 focus:outline-sky-500/30 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100"
              >
                {LEVEL_OPTIONS.map((lv) => (
                  <option key={lv} value={lv}>
                    {LEVEL_LABELS[lv]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="sk-desc" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Short description
              </label>
              <input
                id="sk-desc"
                type="text"
                value={skillDesc}
                onChange={(e) => setSkillDesc(e.target.value)}
                placeholder="e.g. Built typed React components"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-2 focus:outline-sky-500/30 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="sk-ev" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Evidence or project
              </label>
              <input
                id="sk-ev"
                type="text"
                value={skillEv}
                onChange={(e) => setSkillEv(e.target.value)}
                placeholder="e.g. Personal portfolio repo"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-2 focus:outline-sky-500/30 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100"
              />
            </div>
          </div>

          {skillError && <p className="text-sm text-rose-600 dark:text-rose-400">{skillError}</p>}

          <div className="flex items-center gap-2.5">
            <button
              type="submit"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-500"
            >
              <Save className="h-4 w-4" />
              <span>{editingId ? 'Update Skill' : 'Add Skill'}</span>
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetSkillForm}
                className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>
    </div>
  );
};
