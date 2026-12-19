import React, { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { CAREER_LIST } from '../data/catalog';
import type { AppState, CareerId, Profile } from '../types';

interface ProfileViewProps {
  state: AppState;
  userEmail: string;
  emailVerified: boolean;
  onResendVerification: () => void;
  onSaveProfile: (profile: Profile) => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  state,
  userEmail,
  emailVerified,
  onResendVerification,
  onSaveProfile,
}) => {
  const [name, setName] = useState(state.p.name);
  const [edu, setEdu] = useState(state.p.edu);
  const [goal, setGoal] = useState<CareerId>(state.career);
  const [interests, setInterests] = useState(state.p.interests);
  const [exp, setExp] = useState(state.p.exp);
  const [summary, setSummary] = useState(state.p.summary);

  useEffect(() => {
    setName(state.p.name);
    setEdu(state.p.edu);
    setGoal(state.career);
    setInterests(state.p.interests);
    setExp(state.p.exp);
    setSummary(state.p.summary);
  }, [state.career, state.p]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveProfile({
      name: name.trim(),
      edu: edu.trim(),
      goal,
      interests: interests.trim(),
      exp: exp.trim(),
      summary: summary.trim(),
    });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50 sm:text-3xl">
          Profile
        </h1>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          These details appear on your Dashboard, Career Explorer ranking, and printable Skill Passport.
        </p>
      </div>

      <section className="max-w-3xl rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726]">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-4 dark:border-slate-800">
          <div>
            <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Account email</p>
            <p className="mt-0.5 text-sm font-medium text-slate-900 dark:text-slate-100">{userEmail}</p>
          </div>
          {emailVerified ? (
            <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">Email verified</span>
          ) : (
            <button
              type="button"
              onClick={onResendVerification}
              className="rounded-lg border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 dark:border-amber-500/40 dark:bg-amber-950/30 dark:text-amber-300"
            >
              Resend verification email
            </button>
          )}
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="prof-name" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Full name
              </label>
              <input
                id="prof-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-2 focus:outline-sky-500/30 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100"
              />
            </div>
            <div>
              <label htmlFor="prof-edu" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Education
              </label>
              <input
                id="prof-edu"
                type="text"
                required
                value={edu}
                onChange={(e) => setEdu(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-2 focus:outline-sky-500/30 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="prof-goal" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Target career goal
              </label>
              <select
                id="prof-goal"
                value={goal}
                onChange={(e) => setGoal(e.target.value as CareerId)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-2 focus:outline-sky-500/30 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100"
              >
                {CAREER_LIST.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.title}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="prof-interests" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                Interests
              </label>
              <input
                id="prof-interests"
                type="text"
                value={interests}
                onChange={(e) => setInterests(e.target.value)}
                placeholder="e.g. web apps, analytics, design"
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-2 focus:outline-sky-500/30 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100"
              />
            </div>
          </div>

          <div>
            <label htmlFor="prof-exp" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Experience summary
            </label>
            <input
              id="prof-exp"
              type="text"
              value={exp}
              onChange={(e) => setExp(e.target.value)}
              placeholder="e.g. Teaching assistant, student developer club"
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-2 focus:outline-sky-500/30 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="prof-summary" className="block text-sm font-medium text-slate-700 dark:text-slate-300">
              Portfolio bio
            </label>
            <textarea
              id="prof-summary"
              rows={4}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Write a concise 2-3 sentence introduction for employers or mentors."
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-2 focus:outline-sky-500/30 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100"
            />
          </div>

          <div className="pt-2">
            <button
              type="submit"
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-sky-600 px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-500"
            >
              <Save className="h-4 w-4" />
              <span>Save Profile</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
};
