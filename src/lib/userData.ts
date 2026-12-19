import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  AnalysisResult,
  AppState,
  InterviewSession,
  Project,
  Skill,
  StudyPlan,
} from '../types';
import { createEmptyState, LEGACY_STORAGE_KEY, STORAGE_KEY, todayIso } from '../data/catalog';

const MAX_STR = (v: unknown, max: number): string => String(v ?? '').trim().slice(0, max);

const MAX_STR_ARRAY = (arr: unknown, maxLen: number, maxItem = 200): string[] => {
  if (!Array.isArray(arr)) return [];
  return arr
    .map((x) => MAX_STR(x, maxItem))
    .filter(Boolean)
    .slice(0, maxLen);
};

export function sanitizePlanDocId(key: string): string {
  return key.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120) || 'plan';
}

function sanitizeSkillPayload(uid: string, skill: Skill) {
  return {
    ownerId: uid,
    name: MAX_STR(skill.name, 100) || 'Skill',
    cat: skill.cat === 'Soft' ? 'Soft' : 'Technical',
    level: Math.min(4, Math.max(1, Math.round(Number(skill.level) || 1))),
    desc: MAX_STR(skill.desc, 400),
    ev: MAX_STR(skill.ev, 500),
    date: MAX_STR(skill.date || todayIso(), 20),
  };
}

function sanitizeProjectPayload(uid: string, proj: Project) {
  return {
    ownerId: uid,
    name: MAX_STR(proj.name, 150) || 'Project',
    desc: MAX_STR(proj.desc, 1500),
    url: MAX_STR(proj.url || '', 500),
    skills: MAX_STR_ARRAY(proj.skills, 20, 80),
    date: MAX_STR(proj.date || todayIso(), 20),
  };
}

function sanitizeProfileFields(state: AppState, emailOverride?: string) {
  const safeForm: Record<string, string> = {};
  Object.entries(state.form || {}).forEach(([k, v]) => {
    if (k && k.length <= 40) {
      safeForm[k] = MAX_STR(v, 1500);
    }
  });
  const safeDone: Record<string, number> = {};
  Object.entries(state.done || {})
    .slice(0, 100)
    .forEach(([k, v]) => {
      if (v && k.length <= 120) safeDone[k] = 1;
    });

  return {
    name: MAX_STR(state.p.name, 120) || 'Learner',
    email: MAX_STR(emailOverride ?? '', 200),
    edu: MAX_STR(state.p.edu, 200),
    goal: state.career,
    career: state.career,
    interests: MAX_STR(state.p.interests, 500),
    exp: MAX_STR(state.p.exp, 1000),
    summary: MAX_STR(state.p.summary, 2000),
    analysisMode: state.analysisMode === 'rule' ? 'rule' : 'gemini',
    certs: MAX_STR_ARRAY(state.certs, 50, 200),
    ach: MAX_STR_ARRAY(state.ach, 50, 250),
    log: MAX_STR_ARRAY(state.log, 20, 200),
    done: safeDone,
    form: safeForm,
  };
}

function readLegacyLocalState(): AppState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    if (!parsed || typeof parsed !== 'object') return null;
    const base = createEmptyState();
    return {
      ...base,
      ...parsed,
      p: { ...base.p, ...(parsed.p || {}) },
      form: { ...base.form, ...(parsed.form || {}) },
      skills: Array.isArray(parsed.skills) ? parsed.skills.slice(0, 80) : [],
      projects: Array.isArray(parsed.projects) ? parsed.projects.slice(0, 40) : [],
      certs: Array.isArray(parsed.certs) ? parsed.certs.slice(0, 50) : [],
      ach: Array.isArray(parsed.ach) ? parsed.ach.slice(0, 50) : [],
      done: parsed.done && typeof parsed.done === 'object' ? parsed.done : {},
      log: Array.isArray(parsed.log) ? parsed.log.slice(0, 12) : [],
      studyPlans: parsed.studyPlans && typeof parsed.studyPlans === 'object' ? parsed.studyPlans : {},
      interviews: [],
    };
  } catch {
    return null;
  }
}

export interface LoadedUserWorkspace {
  state: AppState;
  migratedLocalData: boolean;
}

export async function loadOrBootstrapUserWorkspace(params: {
  uid: string;
  email: string;
  displayName?: string | null;
  signupEdu?: string;
}): Promise<LoadedUserWorkspace> {
  const { uid, email, displayName, signupEdu } = params;
  const userDocRef = doc(db, 'users', uid);

  let userSnap;
  try {
    userSnap = await getDoc(userDocRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `users/${uid}`);
  }

  // Existing user: read their persisted subcollections cleanly
  if (userSnap.exists()) {
    const data = userSnap.data();
    const base = createEmptyState();

    const [skillsSnap, projectsSnap, plansSnap, analysisSnap, interviewsSnap] = await Promise.all([
      getDocs(query(collection(db, 'users', uid, 'skills'), where('ownerId', '==', uid), limit(100))).catch((err) =>
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/skills`),
      ),
      getDocs(query(collection(db, 'users', uid, 'projects'), where('ownerId', '==', uid), limit(60))).catch((err) =>
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/projects`),
      ),
      getDocs(query(collection(db, 'users', uid, 'studyPlans'), where('ownerId', '==', uid), limit(60))).catch((err) =>
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/studyPlans`),
      ),
      getDoc(doc(db, 'users', uid, 'analyses', 'latest')).catch((err) =>
        handleFirestoreError(err, OperationType.GET, `users/${uid}/analyses/latest`),
      ),
      getDocs(query(collection(db, 'users', uid, 'interviews'), where('ownerId', '==', uid), limit(30))).catch((err) =>
        handleFirestoreError(err, OperationType.LIST, `users/${uid}/interviews`),
      ),
    ]);

    const skills: Skill[] = skillsSnap.docs.map((d) => {
      const s = d.data();
      return {
        id: d.id,
        name: String(s.name ?? ''),
        cat: s.cat === 'Soft' ? 'Soft' : 'Technical',
        level: Math.min(4, Math.max(1, Number(s.level) || 1)) as 1 | 2 | 3 | 4,
        desc: String(s.desc ?? ''),
        ev: String(s.ev ?? ''),
        date: String(s.date ?? todayIso()),
      };
    });

    const projects: Project[] = projectsSnap.docs.map((d) => {
      const p = d.data();
      return {
        id: d.id,
        name: String(p.name ?? ''),
        desc: String(p.desc ?? ''),
        url: p.url ? String(p.url) : undefined,
        skills: Array.isArray(p.skills) ? p.skills.map(String) : [],
        date: String(p.date ?? todayIso()),
      };
    });

    const studyPlans: Record<string, StudyPlan> = {};
    plansSnap.docs.forEach((d) => {
      const p = d.data();
      const key = `${String(p.career)}:${String(p.skill)}`;
      studyPlans[key] = {
        whyItMatters: String(p.whyItMatters ?? ''),
        steps: Array.isArray(p.steps) ? p.steps.map(String) : [],
        practiceTask: String(p.practiceTask ?? ''),
        miniProject: String(p.miniProject ?? ''),
      };
    });

    const analysis: AnalysisResult | null = analysisSnap.exists()
      ? {
          source: analysisSnap.data().source === 'gemini' ? 'gemini' : 'rule',
          summary: analysisSnap.data().summary ? String(analysisSnap.data().summary) : undefined,
          recommendations: Array.isArray(analysisSnap.data().recommendations)
            ? analysisSnap.data().recommendations.map(String)
            : [],
          items: Array.isArray(analysisSnap.data().items) ? analysisSnap.data().items : [],
          ts: String(analysisSnap.data().ts ?? todayIso()),
        }
      : null;

    const interviews: InterviewSession[] = interviewsSnap.docs
      .map((d) => {
        const iv = d.data();
        return {
          id: d.id,
          career: iv.career,
          careerTitle: String(iv.careerTitle ?? ''),
          difficulty: iv.difficulty === 'Beginner' || iv.difficulty === 'Advanced' ? iv.difficulty : 'Intermediate',
          focusSkill: String(iv.focusSkill ?? 'General'),
          questions: Array.isArray(iv.questions) ? iv.questions : [],
          completedCount: Number(iv.completedCount) || 0,
          averageScore: Number(iv.averageScore) || 0,
          date: String(iv.date ?? todayIso()),
        } as InterviewSession;
      })
      .sort((a, b) => b.date.localeCompare(a.date));

    const career = data.career || data.goal || 'fs';

    return {
      migratedLocalData: false,
      state: {
        v: 2,
        p: {
          name: String(data.name || displayName || email.split('@')[0] || 'Learner'),
          edu: String(data.edu ?? ''),
          goal: career,
          interests: String(data.interests ?? ''),
          exp: String(data.exp ?? ''),
          summary: String(data.summary ?? ''),
        },
        skills,
        projects,
        certs: Array.isArray(data.certs) ? data.certs.map(String) : [],
        ach: Array.isArray(data.ach) ? data.ach.map(String) : [],
        form: { ...base.form, ...(data.form || {}) },
        analysis,
        done: data.done && typeof data.done === 'object' ? data.done : {},
        career,
        log: Array.isArray(data.log) ? data.log.map(String) : [],
        studyPlans,
        interviews,
        analysisMode: data.analysisMode === 'rule' ? 'rule' : 'gemini',
      },
    };
  }

  // Brand-new account: preserve any existing local SkillBridge data without overwriting
  const legacy = readLegacyLocalState();
  const hasLocalContent =
    legacy !== null &&
    (legacy.skills.length > 0 || legacy.projects.length > 0 || legacy.certs.length > 0 || legacy.ach.length > 0);

  const initial: AppState = hasLocalContent
    ? {
        ...legacy,
        p: {
          ...legacy.p,
          name: displayName?.trim() || legacy.p.name || email.split('@')[0] || 'Learner',
          edu: signupEdu?.trim() || legacy.p.edu,
        },
        log: [`Account connected & existing local data preserved · ${todayIso()}`, ...legacy.log].slice(0, 12),
        interviews: [],
      }
    : {
        ...createEmptyState(),
        p: {
          name: displayName?.trim() || email.split('@')[0] || 'Learner',
          edu: signupEdu?.trim() || '',
          goal: 'fs',
          interests: '',
          exp: '',
          summary: '',
        },
        log: [`Account created · ${todayIso()}`],
        interviews: [],
      };

  const batch = writeBatch(db);
  batch.set(userDocRef, {
    ownerId: uid,
    ...sanitizeProfileFields(initial, email),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  if (hasLocalContent) {
    initial.skills.slice(0, 50).forEach((skill) => {
      const safeId = skill.id.replace(/[^a-zA-Z0-9_-]/g, '') || `sk_${Math.random().toString(36).slice(2, 9)}`;
      batch.set(doc(db, 'users', uid, 'skills', safeId), {
        ...sanitizeSkillPayload(uid, skill),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    initial.projects.slice(0, 30).forEach((proj) => {
      const safeId = proj.id.replace(/[^a-zA-Z0-9_-]/g, '') || `pr_${Math.random().toString(36).slice(2, 9)}`;
      batch.set(doc(db, 'users', uid, 'projects', safeId), {
        ...sanitizeProjectPayload(uid, proj),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
  }

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
  }

  return { state: initial, migratedLocalData: hasLocalContent };
}

export async function saveUserProfileDoc(uid: string, email: string, state: AppState): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...sanitizeProfileFields(state, email),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function upsertSkillDoc(uid: string, skill: Skill, isNew: boolean): Promise<void> {
  const safeId = skill.id.replace(/[^a-zA-Z0-9_-]/g, '') || 'skill';
  const path = `users/${uid}/skills/${safeId}`;
  const ref = doc(db, 'users', uid, 'skills', safeId);
  try {
    const payload = sanitizeSkillPayload(uid, skill);
    if (isNew) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: payload.name,
        cat: payload.cat,
        level: payload.level,
        desc: payload.desc,
        ev: payload.ev,
        date: payload.date,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteSkillDoc(uid: string, skillId: string): Promise<void> {
  const safeId = skillId.replace(/[^a-zA-Z0-9_-]/g, '');
  const path = `users/${uid}/skills/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'skills', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function upsertProjectDoc(uid: string, project: Project, isNew: boolean): Promise<void> {
  const safeId = project.id.replace(/[^a-zA-Z0-9_-]/g, '') || 'project';
  const path = `users/${uid}/projects/${safeId}`;
  const ref = doc(db, 'users', uid, 'projects', safeId);
  try {
    const payload = sanitizeProjectPayload(uid, project);
    if (isNew) {
      await setDoc(ref, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: payload.name,
        desc: payload.desc,
        url: payload.url,
        skills: payload.skills,
        date: payload.date,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteProjectDoc(uid: string, projectId: string): Promise<void> {
  const safeId = projectId.replace(/[^a-zA-Z0-9_-]/g, '');
  const path = `users/${uid}/projects/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'projects', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, path);
  }
}

export async function saveStudyPlanDoc(uid: string, career: string, skill: string, plan: StudyPlan): Promise<void> {
  const planId = sanitizePlanDocId(`${career}_${skill}`);
  const path = `users/${uid}/studyPlans/${planId}`;
  try {
    await setDoc(doc(db, 'users', uid, 'studyPlans', planId), {
      ownerId: uid,
      career,
      skill: MAX_STR(skill, 100),
      whyItMatters: MAX_STR(plan.whyItMatters, 1000),
      steps: MAX_STR_ARRAY(plan.steps, 8, 400),
      practiceTask: MAX_STR(plan.practiceTask, 800),
      miniProject: MAX_STR(plan.miniProject, 800),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveAnalysisDoc(uid: string, analysis: AnalysisResult): Promise<void> {
  const path = `users/${uid}/analyses/latest`;
  try {
    await setDoc(doc(db, 'users', uid, 'analyses', 'latest'), {
      ownerId: uid,
      source: analysis.source === 'gemini' ? 'gemini' : 'rule',
      summary: MAX_STR(analysis.summary || '', 1500),
      recommendations: MAX_STR_ARRAY(analysis.recommendations, 8, 400),
      items: (analysis.items || []).slice(0, 30).map((item) => ({
        name: MAX_STR(item.name, 100),
        cat: item.cat === 'Soft' ? 'Soft' : 'Technical',
        level: Math.min(4, Math.max(1, Number(item.level) || 1)),
        conf: Math.min(95, Math.max(30, Number(item.conf) || 60)),
        ev: MAX_STR(item.ev, 400),
      })),
      ts: MAX_STR(analysis.ts || todayIso(), 20),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}

export async function saveInterviewSessionDoc(uid: string, session: InterviewSession, isNew: boolean): Promise<void> {
  const safeId = session.id.replace(/[^a-zA-Z0-9_-]/g, '') || 'interview';
  const path = `users/${uid}/interviews/${safeId}`;
  const ref = doc(db, 'users', uid, 'interviews', safeId);
  const basePayload = {
    ownerId: uid,
    career: session.career,
    careerTitle: MAX_STR(session.careerTitle, 120),
    difficulty: session.difficulty,
    focusSkill: MAX_STR(session.focusSkill, 100),
    questions: (session.questions || []).slice(0, 8),
    completedCount: Math.max(0, Math.min(8, Math.round(session.completedCount || 0))),
    averageScore: Math.max(0, Math.min(10, Number(session.averageScore) || 0)),
    date: MAX_STR(session.date || todayIso(), 20),
  };

  try {
    if (isNew) {
      await setDoc(ref, {
        ...basePayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        career: basePayload.career,
        careerTitle: basePayload.careerTitle,
        difficulty: basePayload.difficulty,
        focusSkill: basePayload.focusSkill,
        questions: basePayload.questions,
        completedCount: basePayload.completedCount,
        averageScore: basePayload.averageScore,
        date: basePayload.date,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function replaceUserWorkspace(uid: string, email: string, nextState: AppState): Promise<void> {
  const path = `users/${uid}`;
  const [skillsSnap, projectsSnap, interviewsSnap] = await Promise.all([
    getDocs(query(collection(db, 'users', uid, 'skills'), where('ownerId', '==', uid), limit(100))),
    getDocs(query(collection(db, 'users', uid, 'projects'), where('ownerId', '==', uid), limit(60))),
    getDocs(query(collection(db, 'users', uid, 'interviews'), where('ownerId', '==', uid), limit(30))),
  ]);

  const batch = writeBatch(db);
  skillsSnap.docs.forEach((d) => batch.delete(d.ref));
  projectsSnap.docs.forEach((d) => batch.delete(d.ref));
  interviewsSnap.docs.forEach((d) => batch.delete(d.ref));

  batch.update(doc(db, 'users', uid), {
    ...sanitizeProfileFields(nextState, email),
    updatedAt: serverTimestamp(),
  });

  nextState.skills.slice(0, 50).forEach((s) => {
    const safeId = s.id.replace(/[^a-zA-Z0-9_-]/g, '') || 'skill';
    batch.set(doc(db, 'users', uid, 'skills', safeId), {
      ...sanitizeSkillPayload(uid, s),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  nextState.projects.slice(0, 30).forEach((p) => {
    const safeId = p.id.replace(/[^a-zA-Z0-9_-]/g, '') || 'proj';
    batch.set(doc(db, 'users', uid, 'projects', safeId), {
      ...sanitizeProjectPayload(uid, p),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  });

  try {
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, path);
  }
}
