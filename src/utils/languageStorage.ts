import { LANGUAGE_TRACKS, type LanguageId } from '../data/languageTracks';
import { getLocalIsoDate, loadStudioState, recordDailyActivity, saveStudioState } from './storage';

export interface LanguageLessonProgress {
  lessonId: string;
  completedAt: string;
  bestAccuracy: number;
  completions: number;
}

export interface LanguageLearnerState {
  version: number;
  userId: string;
  enrolledLanguages: LanguageId[];
  activeLanguageId: LanguageId;
  totalXp: number;
  dailyGoalXp: number;
  dailyXpByDate: Record<string, number>;
  hearts: number;
  maxHearts: number;
  completedLessons: Record<string, LanguageLessonProgress>;
  xpByLanguage: Partial<Record<LanguageId, number>>;
}

const STORAGE_PREFIX = 'skillbridge_spoken_lang_v1';
const VALID_LANG_IDS = new Set<string>(LANGUAGE_TRACKS.map((l) => l.id));
export const MAX_HEARTS = 5;

function keyForUser(userId: string): string {
  const safe = (userId || 'local').replace(/[^a-zA-Z0-9_-]/g, '_');
  return `${STORAGE_PREFIX}:${safe}`;
}

export function createDefaultLanguageState(userId: string): LanguageLearnerState {
  return {
    version: 2,
    userId,
    enrolledLanguages: ['tamil', 'german'],
    activeLanguageId: 'tamil',
    totalXp: 0,
    dailyGoalXp: 50,
    dailyXpByDate: {},
    hearts: MAX_HEARTS,
    maxHearts: MAX_HEARTS,
    completedLessons: {},
    xpByLanguage: {},
  };
}

export function loadLanguageState(userId: string): LanguageLearnerState {
  if (!userId) return createDefaultLanguageState('local');
  try {
    const raw = localStorage.getItem(keyForUser(userId));
    if (!raw) return createDefaultLanguageState(userId);
    const parsed = JSON.parse(raw) as Partial<LanguageLearnerState>;
    const filtered = Array.isArray(parsed.enrolledLanguages)
      ? (Array.from(new Set(parsed.enrolledLanguages.filter((id) => VALID_LANG_IDS.has(String(id))))) as LanguageId[])
      : [];
    const enrolled: LanguageId[] = filtered.length > 0 ? filtered : ['tamil', 'german'];
    const active =
      parsed.activeLanguageId && enrolled.includes(parsed.activeLanguageId)
        ? parsed.activeLanguageId
        : enrolled[0];

    return {
      version: 2,
      userId,
      enrolledLanguages: enrolled,
      activeLanguageId: active,
      totalXp: Math.max(0, Number(parsed.totalXp) || 0),
      dailyGoalXp: Math.max(20, Math.min(200, Number(parsed.dailyGoalXp) || 50)),
      dailyXpByDate:
        parsed.dailyXpByDate && typeof parsed.dailyXpByDate === 'object'
          ? parsed.dailyXpByDate
          : {},
      hearts: Math.max(0, Math.min(MAX_HEARTS, Number(parsed.hearts ?? MAX_HEARTS))),
      maxHearts: MAX_HEARTS,
      completedLessons:
        parsed.completedLessons && typeof parsed.completedLessons === 'object'
          ? parsed.completedLessons
          : {},
      xpByLanguage:
        parsed.xpByLanguage && typeof parsed.xpByLanguage === 'object'
          ? parsed.xpByLanguage
          : {},
    };
  } catch {
    return createDefaultLanguageState(userId);
  }
}

export function saveLanguageState(state: LanguageLearnerState): void {
  try {
    localStorage.setItem(keyForUser(state.userId), JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function getTodayXp(state: LanguageLearnerState): number {
  return state.dailyXpByDate[getLocalIsoDate()] ?? 0;
}

export function syncUnifiedDailyStreak(userId: string): number {
  const studio = loadStudioState(userId);
  const nextStreak = recordDailyActivity(studio.streak);
  saveStudioState({ ...studio, streak: nextStreak });
  return nextStreak.currentStreak;
}

export function getUnifiedCurrentStreak(userId: string): number {
  return loadStudioState(userId).streak.currentStreak;
}

export function getRankForXp(xp: number): { label: string; nextAt: number } {
  if (xp < 50) return { label: 'Newcomer', nextAt: 50 };
  if (xp < 150) return { label: 'Explorer', nextAt: 150 };
  if (xp < 300) return { label: 'Builder', nextAt: 300 };
  if (xp < 550) return { label: 'Specialist', nextAt: 550 };
  return { label: 'Master', nextAt: 1000 };
}
