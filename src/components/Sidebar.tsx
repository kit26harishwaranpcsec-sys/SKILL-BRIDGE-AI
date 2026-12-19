import React from 'react';
import {
  BadgeCheck,
  Code2,
  Compass,
  FolderKanban,
  GitMerge,
  LayoutDashboard,
  LogOut,
  Map,
  Settings,
  Sparkles,
  Target,
  User,
  X,
} from 'lucide-react';
import type { PageId } from '../types';

export interface NavItem {
  id: PageId;
  label: string;
  group: 'Workspace' | 'Career' | 'Account';
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'dash', label: 'Dashboard', group: 'Workspace', icon: LayoutDashboard },
  { id: 'proof', label: 'SkillProof AI', group: 'Workspace', icon: Sparkles },
  { id: 'pass', label: 'Skill Passport', group: 'Workspace', icon: BadgeCheck },
  { id: 'gap', label: 'Skill Gap Detector', group: 'Career', icon: Target },
  { id: 'car', label: 'Career Explorer', group: 'Career', icon: Compass },
  { id: 'road', label: 'Learning Roadmap', group: 'Career', icon: Map },
  { id: 'code', label: 'Coding Progress', group: 'Career', icon: Code2 },
  { id: 'proj', label: 'My Projects', group: 'Account', icon: FolderKanban },
  { id: 'prof', label: 'Profile', group: 'Account', icon: User },
  { id: 'set', label: 'Settings', group: 'Account', icon: Settings },
];

interface SidebarProps {
  activePage: PageId;
  mobileOpen: boolean;
  userName: string;
  userEmail: string;
  onSelect: (page: PageId) => void;
  onCloseMobile: () => void;
  onRequestLogout: () => void;
}

const GROUPS: Array<NavItem['group']> = ['Workspace', 'Career', 'Account'];

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  mobileOpen,
  userName,
  userEmail,
  onSelect,
  onCloseMobile,
  onRequestLogout,
}) => {
  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/60 backdrop-blur-xs lg:hidden print-hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white transition-transform duration-200 ease-out dark:border-slate-800/80 dark:bg-[#0D1320] lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 print-hidden ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
        aria-label="Primary navigation"
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5 dark:border-slate-800/80">
          <button
            type="button"
            onClick={() => onSelect('dash')}
            className="flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 rounded-md"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-600 text-white">
              <GitMerge className="h-4 w-4" />
            </span>
            <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
              SkillBridge AI
            </span>
          </button>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100 lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
          {GROUPS.map((group) => (
            <div key={group}>
              <p className="px-3 pb-2 text-xs font-medium text-slate-500 dark:text-slate-400">{group}</p>
              <div className="space-y-1">
                {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                  const Icon = item.icon;
                  const active = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onSelect(item.id)}
                      aria-current={active ? 'page' : undefined}
                      className={`flex w-full min-h-[40px] items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 whitespace-nowrap ${
                        active
                          ? 'bg-sky-50 text-sky-700 dark:bg-sky-500/12 dark:text-sky-300'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800/70 dark:hover:text-slate-100'
                      }`}
                    >
                      <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-sky-600 dark:text-sky-400' : 'text-slate-400 dark:text-slate-500'}`} />
                      <span className="truncate">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="border-t border-slate-200 px-4 py-4 dark:border-slate-800/80 space-y-3">
          <div className="min-w-0 px-1">
            <p className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{userName}</p>
            <p className="truncate text-xs text-slate-500 dark:text-slate-400">{userEmail}</p>
          </div>
          <button
            type="button"
            onClick={onRequestLogout}
            className="flex w-full min-h-[38px] items-center gap-2.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-800 dark:text-slate-300 dark:hover:border-rose-500/40 dark:hover:bg-rose-950/30 dark:hover:text-rose-300"
          >
            <LogOut className="h-4 w-4 shrink-0" />
            <span>Sign out</span>
          </button>
          <p className="px-1 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
            SDG 10 · Reduced Inequalities
          </p>
        </div>
      </aside>
    </>
  );
};
