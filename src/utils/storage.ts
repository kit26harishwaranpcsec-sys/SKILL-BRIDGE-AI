import {
  ROADMAP_STUDIO_VERSION,
  type CertificateRecord,
  type RoadmapStudioState,
  type StageProgress,
  type StreakState,
} from '../types/roadmap';
import type { CareerId } from '../types';

const STORAGE_PREFIX = 'skillbridge_roadmap_studio_v1';

function storageKeyForUser(userId: string): string {
  const safeId = (userId || 'local').replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${STORAGE_PREFIX}:${safeId}`;
}

export function getLocalIsoDate(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function addDays(isoDate: string, deltaDays: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + deltaDays);
  return getLocalIsoDate(dt);
}

function computeLongestStreak(sortedUniqueDates: string[]): number {
  if (sortedUniqueDates.length === 0) return 0;
  let longest = 1;
  let run = 1;
  for (let i = 1; i < sortedUniqueDates.length; i += 1) {
    if (addDays(sortedUniqueDates[i - 1], 1) === sortedUniqueDates[i]) {
      run += 1;
      if (run > longest) longest = run;
    } else {
      run = 1;
    }
  }
  return longest;
}

function computeCurrentStreak(activeSet: Set<string>, today: string): number {
  const yesterday = addDays(today, -1);
  let cursor = activeSet.has(today) ? today : activeSet.has(yesterday) ? yesterday : null;
  if (!cursor) return 0;
  let streak = 0;
  while (activeSet.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export function createEmptyStreak(): StreakState {
  return {
    currentStreak: 0,
    longestStreak: 0,
    totalActiveDays: 0,
    activeDates: [],
    lastActiveDate: null,
  };
}

export function createDefaultStudioState(userId: string): RoadmapStudioState {
  return {
    version: ROADMAP_STUDIO_VERSION,
    userId,
    stages: {},
    streak: createEmptyStreak(),
    certificates: {},
  };
}

export function normalizeStreak(streak: StreakState | undefined, today: string = getLocalIsoDate()): StreakState {
  if (!streak || !Array.isArray(streak.activeDates)) {
    return createEmptyStreak();
  }
  const uniqueSorted = Array.from(
    new Set(streak.activeDates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d)))),
  )
    .sort()
    .slice(-365);

  const activeSet = new Set(uniqueSorted);
  const computedLongest = computeLongestStreak(uniqueSorted);
  return {
    currentStreak: computeCurrentStreak(activeSet, today),
    longestStreak: Math.max(computedLongest, Number(streak.longestStreak) || 0),
    totalActiveDays: uniqueSorted.length,
    activeDates: uniqueSorted,
    lastActiveDate: uniqueSorted.length > 0 ? uniqueSorted[uniqueSorted.length - 1] : null,
  };
}

export function recordDailyActivity(
  streak: StreakState,
  isoDate: string = getLocalIsoDate(),
): StreakState {
  const set = new Set(streak.activeDates.filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)));
  set.add(isoDate);
  const uniqueSorted = Array.from(set).sort().slice(-365);
  return normalizeStreak(
    {
      ...streak,
      activeDates: uniqueSorted,
      lastActiveDate: uniqueSorted[uniqueSorted.length - 1] || null,
    },
    isoDate,
  );
}

export interface ActivityDay {
  date: string;
  dayShort: string;
  dayNumber: string;
  active: boolean;
  isToday: boolean;
}

export function getLastNDaysActivity(
  streak: StreakState,
  days = 14,
  today: string = getLocalIsoDate(),
): ActivityDay[] {
  const activeSet = new Set(streak.activeDates);
  const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const items: ActivityDay[] = [];

  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const iso = addDays(today, -offset);
    const [y, m, d] = iso.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    items.push({
      date: iso,
      dayShort: weekdays[dt.getDay()],
      dayNumber: String(d),
      active: activeSet.has(iso),
      isToday: offset === 0,
    });
  }
  return items;
}

export function loadStudioState(userId: string): RoadmapStudioState {
  if (!userId) return createDefaultStudioState('local');
  try {
    const raw = localStorage.getItem(storageKeyForUser(userId));
    if (!raw) return createDefaultStudioState(userId);
    const parsed = JSON.parse(raw) as Partial<RoadmapStudioState>;
    if (!parsed || typeof parsed !== 'object') {
      return createDefaultStudioState(userId);
    }

    const stages: Record<string, StageProgress> = {};
    if (parsed.stages && typeof parsed.stages === 'object') {
      Object.entries(parsed.stages).forEach(([id, entry]) => {
        if (!entry || typeof entry !== 'object') return;
        stages[id] = {
          stageId: id,
          skill: String(entry.skill ?? ''),
          problemPassed: Boolean(entry.problemPassed),
          quizPassed: Boolean(entry.quizPassed),
          bestQuizScore: Math.max(0, Math.min(100, Number(entry.bestQuizScore) || 0)),
          codeDraft: String(entry.codeDraft ?? ''),
          attempts: Math.max(0, Number(entry.attempts) || 0),
          completedAt: entry.completedAt ? String(entry.completedAt) : undefined,
          updatedAt: String(entry.updatedAt ?? getLocalIsoDate()),
        };
      });
    }

    const certificates: Record<string, CertificateRecord> = {};
    if (parsed.certificates && typeof parsed.certificates === 'object') {
      Object.entries(parsed.certificates).forEach(([careerKey, cert]) => {
        if (!cert || typeof cert !== 'object' || !cert.certificateCode) return;
        certificates[careerKey] = {
          id: String(cert.id ?? careerKey),
          certificateCode: String(cert.certificateCode),
          careerId: cert.careerId as CareerId,
          careerTitle: String(cert.careerTitle ?? ''),
          learnerName: String(cert.learnerName ?? 'Learner'),
          issuedAt: String(cert.issuedAt ?? getLocalIsoDate()),
          completedStages: Number(cert.completedStages) || 0,
          totalStages: Number(cert.totalStages) || 0,
          averageQuizScore: Number(cert.averageQuizScore) || 0,
        };
      });
    }

    return {
      version: ROADMAP_STUDIO_VERSION,
      userId,
      stages,
      streak: normalizeStreak(parsed.streak),
      certificates,
    };
  } catch {
    return createDefaultStudioState(userId);
  }
}

export function saveStudioState(state: RoadmapStudioState): void {
  try {
    localStorage.setItem(storageKeyForUser(state.userId), JSON.stringify(state));
  } catch {
    // Gracefully ignore storage quota or privacy-mode errors
  }
}

export function clearStudioState(userId: string): void {
  try {
    localStorage.removeItem(storageKeyForUser(userId));
  } catch {
    // Ignore storage removal errors
  }
}

export function generateCertificateCode(careerId: CareerId, learnerName: string): string {
  const seed = `${careerId}:${learnerName}:${Date.now()}`;
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  const code = hash.toString(36).toUpperCase().padStart(6, '0').slice(-6);
  return `SB-${careerId.toUpperCase()}-${code}`;
}

export function buildStageKey(careerId: CareerId, skill: string): string {
  return `${careerId}:${skill}`;
}
