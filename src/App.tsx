import { useCallback, useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, sendEmailVerification, signOut, type User } from 'firebase/auth';
import { Loader2 } from 'lucide-react';
import {
  CAREERS,
  createDemoState,
  createEmptyState,
  createId,
  findSkill,
  getSkillCategory,
  todayIso,
} from './data/catalog';
import { auth, testConnection } from './lib/firebase';
import {
  deleteProjectDoc,
  deleteSkillDoc,
  loadOrBootstrapUserWorkspace,
  replaceUserWorkspace,
  saveAnalysisDoc,
  saveInterviewSessionDoc,
  saveStudyPlanDoc,
  saveUserProfileDoc,
  upsertProjectDoc,
  upsertSkillDoc,
} from './lib/userData';
import type {
  AnalysisMode,
  AnalysisResult,
  AppState,
  CareerId,
  InterviewSession,
  PageId,
  Profile,
  Skill,
  SkillCategory,
  SkillLevel,
  SkillProofForm,
  StudyPlan,
} from './types';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { ConfirmDialog } from './components/ConfirmDialog';
import { AuthView } from './views/AuthView';
import { DashboardView } from './views/DashboardView';
import { SkillProofView } from './views/SkillProofView';
import { SkillPassportView } from './views/SkillPassportView';
import { GapDetectorView } from './views/GapDetectorView';
import { CareerExplorerView } from './views/CareerExplorerView';
import { RoadmapView } from './views/RoadmapView';
import { CodingProgressView } from './views/CodingProgressView';
import { ProjectsView } from './views/ProjectsView';
import { ProfileView } from './views/ProfileView';
import { SettingsView } from './views/SettingsView';
import { clearStudioState } from './utils/storage';

const THEME_KEY = 'skillbridge_theme';

function loadInitialTheme(): 'dark' | 'light' {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage read errors
  }
  return 'dark';
}

function AppContent() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [loadingWorkspace, setLoadingWorkspace] = useState(false);
  const [state, setState] = useState<AppState>(() => createEmptyState());
  const [page, setPage] = useState<PageId>('dash');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [theme, setTheme] = useState<'dark' | 'light'>(loadInitialTheme);
  const [aiAvailable, setAiAvailable] = useState<boolean | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [confirmKind, setConfirmKind] = useState<'reset' | 'clear' | 'logout' | null>(null);
  const pendingSignupMetaRef = useRef<{ displayName?: string; edu?: string } | null>(null);

  const showToast = useCallback((message: string) => {
    setToast(message);
  }, []);

  // Validate Firestore connectivity once on startup
  useEffect(() => {
    testConnection();
  }, []);

  // Apply light/dark theme class
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Ignore storage write errors
    }
  }, [theme]);

  // Check Gemini AI server health
  useEffect(() => {
    let cancelled = false;
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data && typeof data.aiConfigured === 'boolean') {
          setAiAvailable(data.aiConfigured);
        }
      })
      .catch(() => {
        if (!cancelled) setAiAvailable(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Firebase Auth state gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      setUser(currentUser);
      if (!currentUser) {
        setState(createEmptyState());
        setLoadingWorkspace(false);
        setAuthReady(true);
        return;
      }

      setLoadingWorkspace(true);
      try {
        const extra = pendingSignupMetaRef.current;
        pendingSignupMetaRef.current = null;
        const { state: loaded, migratedLocalData } = await loadOrBootstrapUserWorkspace({
          uid: currentUser.uid,
          email: currentUser.email || '',
          displayName: extra?.displayName || currentUser.displayName,
          signupEdu: extra?.edu,
        });
        setState(loaded);
        if (migratedLocalData) {
          showToast('Signed in — your existing local skills and projects were preserved.');
        }
      } catch (err) {
        console.error('Failed to load workspace:', err);
        showToast('Could not sync your cloud workspace. Check your connection or permissions.');
      } finally {
        setLoadingWorkspace(false);
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, [showToast]);

  // Auto-dismiss toast
  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3200);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const appendLog = (prevLog: string[], entry: string): string[] => {
    return [`${entry} · ${todayIso()}`, ...prevLog].slice(0, 12);
  };

  const syncProfile = useCallback(
    (nextState: AppState) => {
      if (!user) return;
      saveUserProfileDoc(user.uid, user.email || '', nextState).catch((err) => {
        console.error(err);
        showToast('Failed to save changes to your account.');
      });
    },
    [showToast, user],
  );

  const navigate = (next: PageId) => {
    setPage(next);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLaunchDemo = () => {
    setConfirmKind('reset');
  };

  const handleSelectCareerForGap = (career: CareerId) => {
    setState((prev) => {
      const next = { ...prev, career, p: { ...prev.p, goal: career } };
      syncProfile(next);
      return next;
    });
    navigate('gap');
  };

  const handleSetTargetCareer = (career: CareerId) => {
    setState((prev) => {
      const next = {
        ...prev,
        career,
        p: { ...prev.p, goal: career },
        log: appendLog(prev.log, `Set target goal to ${CAREERS[career].title}`),
      };
      syncProfile(next);
      return next;
    });
    showToast(`Target career set to ${CAREERS[career].title}`);
  };

  const handleSetAnalysisMode = (analysisMode: AnalysisMode) => {
    setState((prev) => {
      const next = { ...prev, analysisMode };
      syncProfile(next);
      return next;
    });
  };

  const handleSaveForm = (form: SkillProofForm) => {
    setState((prev) => {
      const next = { ...prev, form };
      syncProfile(next);
      return next;
    });
  };

  const handleSetAnalysis = (analysis: AnalysisResult | null) => {
    setState((prev) => {
      const next = {
        ...prev,
        analysis,
        log: analysis
          ? appendLog(prev.log, `Ran SkillProof (${analysis.source === 'gemini' ? 'Gemini AI' : 'Offline'})`)
          : prev.log,
      };
      syncProfile(next);
      return next;
    });
    if (user && analysis) {
      saveAnalysisDoc(user.uid, analysis).catch((err) => {
        console.error(err);
      });
    }
  };

  const handleUpdateAnalysisLevel = (index: number, level: SkillLevel) => {
    setState((prev) => {
      if (!prev.analysis) return prev;
      const items = prev.analysis.items.map((item, i) => (i === index ? { ...item, level } : item));
      const nextAnalysis = { ...prev.analysis, items };
      if (user) {
        saveAnalysisDoc(user.uid, nextAnalysis).catch((err) => console.error(err));
      }
      return { ...prev, analysis: nextAnalysis };
    });
  };

  const handleRemoveAnalysisItem = (index: number) => {
    setState((prev) => {
      if (!prev.analysis) return prev;
      const items = prev.analysis.items.filter((_, i) => i !== index);
      const nextAnalysis = { ...prev.analysis, items };
      if (user) {
        saveAnalysisDoc(user.uid, nextAnalysis).catch((err) => console.error(err));
      }
      return { ...prev, analysis: nextAnalysis };
    });
  };

  const handleSaveAnalysisToPassport = () => {
    if (!state.analysis || state.analysis.items.length === 0 || !user) return;
    const toUpsert: Array<{ skill: Skill; isNew: boolean }> = [];

    setState((prev) => {
      if (!prev.analysis) return prev;
      const nextSkills = [...prev.skills];
      prev.analysis.items.forEach((item) => {
        const existingIdx = nextSkills.findIndex(
          (s) => s.name.trim().toLowerCase() === item.name.trim().toLowerCase(),
        );
        if (existingIdx >= 0) {
          const updated: Skill = {
            ...nextSkills[existingIdx],
            level: Math.max(nextSkills[existingIdx].level, item.level) as SkillLevel,
            ev: item.ev || nextSkills[existingIdx].ev,
          };
          nextSkills[existingIdx] = updated;
          toUpsert.push({ skill: updated, isNew: false });
        } else {
          const created: Skill = {
            id: createId(),
            name: item.name,
            cat: item.cat,
            level: item.level,
            desc:
              prev.analysis?.source === 'gemini'
                ? 'Estimated by Gemini AI (not verified)'
                : 'Rule-based estimate (not verified)',
            ev: item.ev,
            date: todayIso(),
          };
          nextSkills.push(created);
          toUpsert.push({ skill: created, isNew: true });
        }
      });
      const next = {
        ...prev,
        skills: nextSkills,
        log: appendLog(prev.log, `Saved ${prev.analysis.items.length} analyzed skills`),
      };
      syncProfile(next);
      return next;
    });

    toUpsert.forEach(({ skill, isNew }) => {
      upsertSkillDoc(user.uid, skill, isNew).catch((err) => console.error(err));
    });

    showToast('Saved analyzed skills to your Skill Passport');
    navigate('pass');
  };

  const handleSaveSkill = (input: {
    id?: string;
    name: string;
    cat: SkillCategory;
    level: SkillLevel;
    desc: string;
    ev: string;
  }): string | null => {
    const cleanName = input.name.trim();
    if (cleanName.length < 2) {
      return 'Enter a skill name with at least 2 characters.';
    }

    if (input.id) {
      const target = state.skills.find((s) => s.id === input.id);
      if (!target) return 'Skill not found.';
      const updated: Skill = {
        ...target,
        name: cleanName,
        cat: input.cat,
        level: input.level,
        desc: input.desc.trim(),
        ev: input.ev.trim(),
      };
      setState((prev) => {
        const next = {
          ...prev,
          skills: prev.skills.map((s) => (s.id === input.id ? updated : s)),
          log: appendLog(prev.log, `Updated skill ${cleanName}`),
        };
        syncProfile(next);
        return next;
      });
      if (user) {
        upsertSkillDoc(user.uid, updated, false).catch((err) => console.error(err));
      }
      showToast(`Updated ${cleanName}`);
      return null;
    }

    if (findSkill(state.skills, cleanName)) {
      return `"${cleanName}" is already in your Skill Passport.`;
    }

    const created: Skill = {
      id: createId(),
      name: cleanName,
      cat: input.cat,
      level: input.level,
      desc: input.desc.trim(),
      ev: input.ev.trim(),
      date: todayIso(),
    };

    setState((prev) => {
      const next = {
        ...prev,
        skills: [...prev.skills, created],
        log: appendLog(prev.log, `Added skill ${cleanName}`),
      };
      syncProfile(next);
      return next;
    });
    if (user) {
      upsertSkillDoc(user.uid, created, true).catch((err) => console.error(err));
    }
    showToast(`Added ${cleanName} to your Skill Passport`);
    return null;
  };

  const handleDeleteSkill = (id: string) => {
    setState((prev) => {
      const target = prev.skills.find((s) => s.id === id);
      const next = {
        ...prev,
        skills: prev.skills.filter((s) => s.id !== id),
        log: target ? appendLog(prev.log, `Removed skill ${target.name}`) : prev.log,
      };
      syncProfile(next);
      return next;
    });
    if (user) {
      deleteSkillDoc(user.uid, id).catch((err) => console.error(err));
    }
    showToast('Skill removed');
  };

  const handleAddCert = (cert: string) => {
    setState((prev) => {
      const next = {
        ...prev,
        certs: [...prev.certs, cert],
        log: appendLog(prev.log, `Added certificate ${cert}`),
      };
      syncProfile(next);
      return next;
    });
    showToast('Certificate added');
  };

  const handleRemoveCert = (index: number) => {
    setState((prev) => {
      const next = { ...prev, certs: prev.certs.filter((_, i) => i !== index) };
      syncProfile(next);
      return next;
    });
    showToast('Certificate removed');
  };

  const handleAddAchievement = (ach: string) => {
    setState((prev) => {
      const next = {
        ...prev,
        ach: [...prev.ach, ach],
        log: appendLog(prev.log, 'Added achievement'),
      };
      syncProfile(next);
      return next;
    });
    showToast('Achievement added');
  };

  const handleRemoveAchievement = (index: number) => {
    setState((prev) => {
      const next = { ...prev, ach: prev.ach.filter((_, i) => i !== index) };
      syncProfile(next);
      return next;
    });
    showToast('Achievement removed');
  };

  const handleToggleRoadmapSkill = (skillName: string, checked: boolean) => {
    let upserted: { skill: Skill; isNew: boolean } | null = null;
    setState((prev) => {
      const key = `${prev.career}:${skillName}`;
      const nextDone = { ...prev.done };
      let nextSkills = prev.skills;
      let nextLog = prev.log;

      if (checked) {
        nextDone[key] = 1;
        const existing = findSkill(prev.skills, skillName);
        if (existing) {
          const updated: Skill = { ...existing, level: Math.max(existing.level, 2) as SkillLevel };
          nextSkills = prev.skills.map((s) => (s.id === existing.id ? updated : s));
          upserted = { skill: updated, isNew: false };
        } else {
          const created: Skill = {
            id: createId(),
            name: skillName,
            cat: getSkillCategory(skillName),
            level: 2,
            desc: 'Added from learning roadmap',
            ev: 'Completed roadmap milestone',
            date: todayIso(),
          };
          nextSkills = [...prev.skills, created];
          upserted = { skill: created, isNew: true };
        }
        nextLog = appendLog(prev.log, `Completed roadmap skill: ${skillName}`);
      } else {
        delete nextDone[key];
      }

      const next = { ...prev, done: nextDone, skills: nextSkills, log: nextLog };
      syncProfile(next);
      return next;
    });

    if (user && upserted) {
      const { skill, isNew } = upserted as { skill: Skill; isNew: boolean };
      upsertSkillDoc(user.uid, skill, isNew).catch((err) => console.error(err));
    }
    showToast(checked ? `Marked ${skillName} complete & updated Passport` : `Unmarked ${skillName}`);
  };

  const handleSaveStudyPlan = (key: string, plan: StudyPlan) => {
    const [career, ...rest] = key.split(':');
    const skill = rest.join(':');
    setState((prev) => ({
      ...prev,
      studyPlans: { ...prev.studyPlans, [key]: plan },
    }));
    if (user && career && skill) {
      saveStudyPlanDoc(user.uid, career, skill, plan).catch((err) => console.error(err));
    }
  };

  const handleSaveInterviewSession = (session: InterviewSession, isNew: boolean) => {
    setState((prev) => {
      const exists = prev.interviews.some((i) => i.id === session.id);
      const interviews = exists
        ? prev.interviews.map((i) => (i.id === session.id ? session : i))
        : [session, ...prev.interviews];
      return { ...prev, interviews };
    });
    if (user) {
      saveInterviewSessionDoc(user.uid, session, isNew).catch((err) => console.error(err));
    }
  };

  const handleAddProject = (input: { name: string; desc: string; url: string; skillsCsv: string }) => {
    const skillList = input.skillsCsv
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const createdProject = {
      id: createId(),
      name: input.name,
      desc: input.desc,
      url: input.url || undefined,
      skills: skillList,
      date: todayIso(),
    };
    const newSkills: Skill[] = [];

    setState((prev) => {
      const nextSkills = [...prev.skills];
      skillList.forEach((n) => {
        if (!findSkill(nextSkills, n)) {
          const sk: Skill = {
            id: createId(),
            name: n,
            cat: getSkillCategory(n),
            level: 1,
            desc: 'Synced from project',
            ev: input.name,
            date: todayIso(),
          };
          nextSkills.push(sk);
          newSkills.push(sk);
        }
      });

      const next = {
        ...prev,
        projects: [createdProject, ...prev.projects],
        skills: nextSkills,
        log: appendLog(prev.log, `Added project ${input.name}`),
      };
      syncProfile(next);
      return next;
    });

    if (user) {
      upsertProjectDoc(user.uid, createdProject, true).catch((err) => console.error(err));
      newSkills.forEach((sk) => {
        upsertSkillDoc(user.uid, sk, true).catch((err) => console.error(err));
      });
    }
    showToast('Project saved');
  };

  const handleUpdateProject = (
    id: string,
    input: { name: string; desc: string; url: string; skillsCsv: string },
  ) => {
    const skillList = input.skillsCsv
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    const target = state.projects.find((p) => p.id === id);
    if (!target) return;
    const updated = {
      ...target,
      name: input.name,
      desc: input.desc,
      url: input.url || undefined,
      skills: skillList,
    };

    setState((prev) => {
      const next = {
        ...prev,
        projects: prev.projects.map((p) => (p.id === id ? updated : p)),
        log: appendLog(prev.log, `Updated project ${input.name}`),
      };
      syncProfile(next);
      return next;
    });
    if (user) {
      upsertProjectDoc(user.uid, updated, false).catch((err) => console.error(err));
    }
    showToast('Project updated');
  };

  const handleDeleteProject = (id: string) => {
    setState((prev) => ({
      ...prev,
      projects: prev.projects.filter((p) => p.id !== id),
    }));
    if (user) {
      deleteProjectDoc(user.uid, id).catch((err) => console.error(err));
    }
    showToast('Project deleted');
  };

  const handleSaveProfile = (profile: Profile) => {
    setState((prev) => {
      const next = {
        ...prev,
        p: profile,
        career: profile.goal,
        log: appendLog(prev.log, 'Updated profile details'),
      };
      syncProfile(next);
      return next;
    });
    showToast('Profile saved');
  };

  const handleResendVerification = async () => {
    if (!user) return;
    try {
      await sendEmailVerification(user);
      showToast('Verification email sent. Check your inbox.');
    } catch {
      showToast('Could not send verification email right now. Try again shortly.');
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `skillbridge-passport-${todayIso()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Backup exported as JSON');
  };

  const handleImportJson = (file: File) => {
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as Partial<AppState>;
        if (!parsed || !Array.isArray(parsed.skills) || !parsed.p) {
          showToast('Invalid SkillBridge backup file.');
          return;
        }
        const validCareer = parsed.career && parsed.career in CAREERS ? parsed.career : 'fs';
        const imported: AppState = {
          ...createEmptyState(),
          ...parsed,
          career: validCareer,
          v: 2,
          studyPlans: parsed.studyPlans && typeof parsed.studyPlans === 'object' ? parsed.studyPlans : {},
          interviews: Array.isArray(parsed.interviews) ? parsed.interviews : [],
          analysisMode: parsed.analysisMode === 'rule' ? 'rule' : 'gemini',
        };
        setState(imported);
        if (user) {
          await replaceUserWorkspace(user.uid, user.email || '', imported);
        }
        showToast('Backup imported successfully');
        navigate('dash');
      } catch {
        showToast('Could not import backup JSON file.');
      }
    };
    reader.readAsText(file);
  };

  const handleConfirmAction = async () => {
    if (confirmKind === 'logout') {
      setConfirmKind(null);
      try {
        await signOut(auth);
        setPage('dash');
        showToast('You have been signed out.');
      } catch {
        showToast('Could not sign out right now.');
      }
      return;
    }

    if (confirmKind === 'reset') {
      const demo = createDemoState();
      // Preserve real authenticated account identity
      demo.p.name = user?.displayName || state.p.name || demo.p.name;
      setState(demo);
      if (user) {
        await replaceUserWorkspace(user.uid, user.email || '', demo).catch((err) => console.error(err));
      }
      showToast('Demo data loaded into your account');
      navigate('dash');
    } else if (confirmKind === 'clear') {
      const cleared = createEmptyState();
      cleared.p.name = user?.displayName || state.p.name || 'Learner';
      setState(cleared);
      if (user) {
        clearStudioState(user.uid);
        await replaceUserWorkspace(user.uid, user.email || '', cleared).catch((err) => console.error(err));
      }
      showToast('All account data cleared');
      navigate('prof');
    }
    setConfirmKind(null);
  };

  // Loading gate while Firebase Auth initializes
  if (!authReady || loadingWorkspace) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#050b1c] text-slate-200">
        <Loader2 className="h-8 w-8 animate-spin text-cyan-400" />
        <p className="mt-3 text-sm text-slate-300">
          {authReady ? 'Loading your SkillBridge workspace...' : 'Checking authentication session...'}
        </p>
      </div>
    );
  }

  // Protected route gate: unauthenticated users only see AuthView
  if (!user) {
    return (
      <AuthView
        onAuthComplete={(extra) => {
          if (extra) pendingSignupMetaRef.current = extra;
        }}
      />
    );
  }

  const displayName = state.p.name || user.displayName || user.email?.split('@')[0] || 'Learner';
  const userEmail = user.email || '';

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-[#090D16] dark:text-slate-100">
      <Sidebar
        activePage={page}
        mobileOpen={mobileMenuOpen}
        userName={displayName}
        userEmail={userEmail}
        onSelect={navigate}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onRequestLogout={() => setConfirmKind('logout')}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar
          activePage={page}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onOpenMenu={() => setMobileMenuOpen(true)}
          onNavigate={navigate}
        />

        <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8 print-main">
          {page === 'dash' && (
            <DashboardView
              userId={user.uid}
              state={{ ...state, p: { ...state.p, name: displayName } }}
              onNavigate={navigate}
              onSelectCareerForGap={handleSelectCareerForGap}
              onLaunchDemo={handleLaunchDemo}
            />
          )}
          {page === 'proof' && (
            <SkillProofView
              state={state}
              aiAvailable={aiAvailable}
              onSaveForm={handleSaveForm}
              onSetAnalysis={handleSetAnalysis}
              onSetMode={handleSetAnalysisMode}
              onUpdateAnalysisLevel={handleUpdateAnalysisLevel}
              onRemoveAnalysisItem={handleRemoveAnalysisItem}
              onSaveAnalysisToPassport={handleSaveAnalysisToPassport}
            />
          )}
          {page === 'pass' && (
            <SkillPassportView
              state={{ ...state, p: { ...state.p, name: displayName } }}
              userEmail={userEmail}
              onSaveSkill={handleSaveSkill}
              onDeleteSkill={handleDeleteSkill}
              onAddCert={handleAddCert}
              onRemoveCert={handleRemoveCert}
              onAddAchievement={handleAddAchievement}
              onRemoveAchievement={handleRemoveAchievement}
            />
          )}
          {page === 'gap' && (
            <GapDetectorView
              state={state}
              onChangeCareer={handleSetTargetCareer}
              onNavigate={navigate}
            />
          )}
          {page === 'car' && (
            <CareerExplorerView
              userId={user.uid}
              state={state}
              onSelectCareerForGap={handleSelectCareerForGap}
              onSetTargetCareer={handleSetTargetCareer}
              onSaveSkill={handleSaveSkill}
              onToast={showToast}
            />
          )}
          {page === 'road' && (
            <RoadmapView
              userId={user.uid}
              state={state}
              onToggleSkill={handleToggleRoadmapSkill}
              onSaveStudyPlan={handleSaveStudyPlan}
              onSaveInterviewSession={handleSaveInterviewSession}
              onAddCert={handleAddCert}
              onToast={showToast}
            />
          )}
          {page === 'code' && (
            <CodingProgressView
              userId={user.uid}
              onToast={showToast}
            />
          )}
          {page === 'proj' && (
            <ProjectsView
              state={state}
              onAddProject={handleAddProject}
              onUpdateProject={handleUpdateProject}
              onDeleteProject={handleDeleteProject}
            />
          )}
          {page === 'prof' && (
            <ProfileView
              state={state}
              userEmail={userEmail}
              emailVerified={user.emailVerified}
              onResendVerification={handleResendVerification}
              onSaveProfile={handleSaveProfile}
            />
          )}
          {page === 'set' && (
            <SettingsView
              state={state}
              theme={theme}
              aiAvailable={aiAvailable}
              onSetTheme={setTheme}
              onSetMode={handleSetAnalysisMode}
              onExportJson={handleExportJson}
              onImportJson={handleImportJson}
              onRequestReset={() => setConfirmKind('reset')}
              onRequestClear={() => setConfirmKind('clear')}
            />
          )}
        </main>
      </div>

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-lg border border-slate-700 bg-slate-900 px-4 py-2.5 text-sm font-medium text-white shadow-lg dark:border-sky-500/40 dark:bg-[#101726] print-hidden"
        >
          {toast}
        </div>
      )}

      <ConfirmDialog
        open={confirmKind !== null}
        title={
          confirmKind === 'logout'
            ? 'Sign out of SkillBridge AI?'
            : confirmKind === 'reset'
              ? 'Load sample demo data?'
              : 'Clear all account data?'
        }
        description={
          confirmKind === 'logout'
            ? 'Your skills, projects, certificates, and roadmap progress stay safely saved to your account.'
            : confirmKind === 'reset'
              ? 'This replaces your current skills, projects, and roadmap progress with the sample student profile while keeping your account name and email.'
              : 'This permanently deletes your saved skills, projects, certificates, achievements, and interview sessions from your account.'
        }
        confirmLabel={
          confirmKind === 'logout'
            ? 'Sign Out'
            : confirmKind === 'reset'
              ? 'Load Demo Data'
              : 'Clear All Data'
        }
        destructive={confirmKind === 'clear'}
        onConfirm={handleConfirmAction}
        onCancel={() => setConfirmKind(null)}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}
