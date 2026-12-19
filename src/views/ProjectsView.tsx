import React, { useState } from 'react';
import { ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { safeExternalUrl } from '../data/catalog';
import type { AppState, Project } from '../types';

interface ProjectsViewProps {
  state: AppState;
  onAddProject: (project: { name: string; desc: string; url: string; skillsCsv: string }) => void;
  onUpdateProject: (id: string, project: { name: string; desc: string; url: string; skillsCsv: string }) => void;
  onDeleteProject: (id: string) => void;
}

export const ProjectsView: React.FC<ProjectsViewProps> = ({
  state,
  onAddProject,
  onUpdateProject,
  onDeleteProject,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [url, setUrl] = useState('');
  const [skillsCsv, setSkillsCsv] = useState('');
  const [error, setError] = useState('');

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setDesc('');
    setUrl('');
    setSkillsCsv('');
    setError('');
  };

  const handleEdit = (proj: Project) => {
    setEditingId(proj.id);
    setName(proj.name);
    setDesc(proj.desc);
    setUrl(proj.url || '');
    setSkillsCsv((proj.skills || []).join(', '));
    setError('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = name.trim();
    const cleanDesc = desc.trim();
    if (cleanName.length < 2) {
      setError('Enter a project name with at least 2 characters.');
      return;
    }
    if (!cleanDesc) {
      setError('Enter a short description of what you built.');
      return;
    }
    if (url.trim() && !safeExternalUrl(url)) {
      setError('Enter a valid http:// or https:// link, or leave the link blank.');
      return;
    }
    if (editingId) {
      onUpdateProject(editingId, { name: cleanName, desc: cleanDesc, url: url.trim(), skillsCsv });
    } else {
      onAddProject({ name: cleanName, desc: cleanDesc, url: url.trim(), skillsCsv });
    }
    resetForm();
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">
          My Projects
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          Document coursework, personal builds, and hackathons. Listed skills sync automatically to your Skill Passport.
        </p>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726]">
        <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
          {editingId ? 'Edit project' : 'Add a project'}
        </h2>
        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="proj-name" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Project name
              </label>
              <input
                id="proj-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Campus Study Planner"
                required
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-2 focus:outline-sky-500/30 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="proj-url" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Repository or demo URL (optional)
              </label>
              <input
                id="proj-url"
                type="url"
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="https://github.com/..."
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-2 focus:outline-sky-500/30 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="proj-desc" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Description
            </label>
            <textarea
              id="proj-desc"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              rows={3}
              required
              placeholder="Summarize the problem solved, your role, and the outcome."
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-2 focus:outline-sky-500/30 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="proj-skills" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Skills used (comma separated, optional)
            </label>
            <input
              id="proj-skills"
              type="text"
              value={skillsCsv}
              onChange={(e) => setSkillsCsv(e.target.value)}
              placeholder="e.g. React, APIs, Git, CSS"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-2 focus:outline-sky-500/30 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100"
            />
          </div>

          {error && <p className="text-sm text-rose-600 dark:text-rose-400">{error}</p>}

          <div className="flex items-center gap-2.5">
            <button
              type="submit"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-500"
            >
              <Plus className="h-4 w-4" />
              <span>{editingId ? 'Save Changes' : 'Add Project'}</span>
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex min-h-[40px] items-center rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="space-y-4">
        {state.projects.length > 0 ? (
          state.projects.map((proj) => {
            const safeLink = safeExternalUrl(proj.url);
            return (
              <article
                key={proj.id}
                className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-6 sm:flex-row sm:items-start sm:justify-between dark:border-slate-800/90 dark:bg-[#101726]"
              >
                <div className="min-w-0 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                      {proj.name}
                    </h3>
                    {safeLink && (
                      <a
                        href={safeLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-sky-600 hover:text-sky-500 dark:text-sky-400"
                      >
                        <span>View link</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                  <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">{proj.desc}</p>
                  {(proj.skills?.length || proj.date) && (
                    <p className="pt-1 text-xs text-slate-500 dark:text-slate-400">
                      {[
                        proj.skills?.length ? proj.skills.join(' · ') : null,
                        proj.date ? `Added ${proj.date}` : null,
                      ]
                        .filter(Boolean)
                        .join(' / ')}
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleEdit(proj)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:border-sky-400 hover:text-sky-700 dark:border-slate-700 dark:text-slate-300 dark:hover:border-sky-500 dark:hover:text-sky-300"
                    aria-label={`Edit ${proj.name}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteProject(proj.id)}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 text-rose-600 transition-colors hover:border-rose-400 hover:bg-rose-50 dark:border-slate-700 dark:text-rose-400 dark:hover:bg-rose-950/40"
                    aria-label={`Delete ${proj.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </article>
            );
          })
        ) : (
          <div className="rounded-xl border border-slate-200 bg-white p-10 text-center dark:border-slate-800 dark:bg-[#101726]">
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No projects saved yet. Add your first project above to build proof for your Skill Passport.
            </p>
          </div>
        )}
      </section>
    </div>
  );
};
