import React from 'react';
import { Menu, Moon, Sparkles, Sun } from 'lucide-react';
import type { PageId } from '../types';
import { NAV_ITEMS } from './Sidebar';

interface TopBarProps {
  activePage: PageId;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenMenu: () => void;
  onNavigate: (page: PageId) => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  activePage,
  theme,
  onToggleTheme,
  onOpenMenu,
  onNavigate,
}) => {
  const current = NAV_ITEMS.find((n) => n.id === activePage) ?? NAV_ITEMS[0];

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-sm dark:border-slate-800/80 dark:bg-[#090D16]/95 sm:px-6 lg:px-8 print-hidden">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:border-slate-800 dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100 lg:hidden shrink-0"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="flex min-w-0 items-center gap-2 text-sm">
          <span className="hidden text-slate-500 dark:text-slate-400 sm:inline whitespace-nowrap">SkillBridge AI</span>
          <span className="hidden text-slate-300 dark:text-slate-700 sm:inline" aria-hidden="true">
            /
          </span>
          <span className="truncate font-display font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
            {current.label}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onToggleTheme}
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 dark:border-slate-800 dark:bg-[#101726] dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>
        {activePage !== 'proof' && (
          <button
            type="button"
            onClick={() => onNavigate('proof')}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-500 whitespace-nowrap shrink-0"
          >
            <Sparkles className="h-4 w-4" />
            <span>Analyze Skills</span>
          </button>
        )}
      </div>
    </header>
  );
};
