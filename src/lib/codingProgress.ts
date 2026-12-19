import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import { todayIso } from '../data/catalog';
import type {
  CodeChefStats,
  CodingHistoryPoint,
  CodingProgressState,
  LeetCodeStats,
} from '../types';

function clampInt(val: unknown, max = 100000): number {
  const n = Math.round(Number(val) || 0);
  return Math.max(0, Math.min(max, n));
}

function nullableNumber(val: unknown, max = 10000): number | null {
  if (val === null || val === undefined || val === '') return null;
  const n = Number(val);
  if (!Number.isFinite(n)) return null;
  return Math.max(0, Math.min(max, Math.round(n)));
}

function sanitizeLeetCode(raw: LeetCodeStats | null): LeetCodeStats | null {
  if (!raw || !raw.username) return null;
  return {
    username: String(raw.username).trim().slice(0, 40),
    totalSolved: raw.totalSolved === null ? null : clampInt(raw.totalSolved),
    easySolved: raw.easySolved === null ? null : clampInt(raw.easySolved),
    mediumSolved: raw.mediumSolved === null ? null : clampInt(raw.mediumSolved),
    hardSolved: raw.hardSolved === null ? null : clampInt(raw.hardSolved),
    contestRating: nullableNumber(raw.contestRating),
    maxContestRating: nullableNumber(raw.maxContestRating),
    contestsAttended: raw.contestsAttended === null ? null : clampInt(raw.contestsAttended, 10000),
    streak: raw.streak === null ? null : clampInt(raw.streak, 10000),
    totalActiveDays: raw.totalActiveDays === null ? null : clampInt(raw.totalActiveDays, 10000),
    ranking: raw.ranking === null ? null : clampInt(raw.ranking, 10000000),
    recentActivity: Array.isArray(raw.recentActivity)
      ? raw.recentActivity
          .slice(-90)
          .map((d) => ({
            date: String(d.date ?? '').slice(0, 12),
            count: clampInt(d.count, 10000),
          }))
          .filter((d) => d.date.length >= 8)
      : [],
    profileUrl: String(raw.profileUrl || `https://leetcode.com/u/${encodeURIComponent(raw.username)}/`).slice(0, 200),
    fetchedAt: String(raw.fetchedAt || new Date().toISOString()).slice(0, 40),
  };
}

function sanitizeCodeChef(raw: CodeChefStats | null): CodeChefStats | null {
  if (!raw || !raw.username) return null;
  return {
    username: String(raw.username).trim().slice(0, 40),
    totalSolved: raw.totalSolved === null ? null : clampInt(raw.totalSolved),
    currentRating: nullableNumber(raw.currentRating),
    highestRating: nullableNumber(raw.highestRating),
    stars: raw.stars ? String(raw.stars).slice(0, 20) : null,
    contestsParticipated:
      raw.contestsParticipated === null ? null : clampInt(raw.contestsParticipated, 10000),
    globalRank: raw.globalRank === null ? null : clampInt(raw.globalRank, 10000000),
    countryRank: raw.countryRank === null ? null : clampInt(raw.countryRank, 10000000),
    profileUrl: String(
      raw.profileUrl || `https://www.codechef.com/users/${encodeURIComponent(raw.username)}`,
    ).slice(0, 200),
    fetchedAt: String(raw.fetchedAt || new Date().toISOString()).slice(0, 40),
  };
}

export function createEmptyCodingProgress(): CodingProgressState {
  return {
    leetcodeUsername: '',
    codechefUsername: '',
    leetcode: null,
    codechef: null,
    lastUpdated: null,
    history: [],
  };
}

export async function loadCodingProgress(uid: string): Promise<CodingProgressState> {
  const summaryPath = `users/${uid}/codingProgress/summary`;
  const historyPath = `users/${uid}/codingHistory`;

  const [summarySnap, historySnap] = await Promise.all([
    getDoc(doc(db, 'users', uid, 'codingProgress', 'summary')).catch((err) =>
      handleFirestoreError(err, OperationType.GET, summaryPath),
    ),
    getDocs(
      query(collection(db, 'users', uid, 'codingHistory'), where('ownerId', '==', uid), limit(90)),
    ).catch((err) => handleFirestoreError(err, OperationType.LIST, historyPath)),
  ]);

  const history: CodingHistoryPoint[] = historySnap.docs
    .map((d) => {
      const data = d.data();
      return {
        id: d.id,
        date: String(data.date ?? d.id),
        totalSolved: clampInt(data.totalSolved),
        leetcodeSolved: clampInt(data.leetcodeSolved),
        codechefSolved: clampInt(data.codechefSolved),
        leetcodeRating:
          data.leetcodeRating === null || data.leetcodeRating === undefined
            ? null
            : nullableNumber(data.leetcodeRating),
        codechefRating:
          data.codechefRating === null || data.codechefRating === undefined
            ? null
            : nullableNumber(data.codechefRating),
      };
    })
    .sort((a, b) => a.date.localeCompare(b.date));

  if (!summarySnap.exists()) {
    return { ...createEmptyCodingProgress(), history };
  }

  const data = summarySnap.data();
  return {
    leetcodeUsername: String(data.leetcodeUsername ?? '').slice(0, 40),
    codechefUsername: String(data.codechefUsername ?? '').slice(0, 40),
    leetcode: sanitizeLeetCode((data.leetcode as LeetCodeStats | null) ?? null),
    codechef: sanitizeCodeChef((data.codechef as CodeChefStats | null) ?? null),
    lastUpdated: data.lastUpdated ? String(data.lastUpdated).slice(0, 40) : null,
    history,
  };
}

export async function saveCodingProgress(
  uid: string,
  state: Omit<CodingProgressState, 'history'>,
  recordHistorySnapshot = false,
): Promise<CodingHistoryPoint | null> {
  const safeLeetCode = sanitizeLeetCode(state.leetcode);
  const safeCodeChef = sanitizeCodeChef(state.codechef);
  const safeLcUser = state.leetcodeUsername.trim().slice(0, 40);
  const safeCcUser = state.codechefUsername.trim().slice(0, 40);
  const safeLastUpdated = state.lastUpdated ? String(state.lastUpdated).slice(0, 40) : null;

  const summaryPath = `users/${uid}/codingProgress/summary`;
  try {
    await setDoc(doc(db, 'users', uid, 'codingProgress', 'summary'), {
      ownerId: uid,
      leetcodeUsername: safeLcUser,
      codechefUsername: safeCcUser,
      leetcode: safeLeetCode,
      codechef: safeCodeChef,
      lastUpdated: safeLastUpdated,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, summaryPath);
  }

  const hasRealStats = Boolean(
    (safeLeetCode && safeLeetCode.totalSolved !== null) ||
      (safeCodeChef && safeCodeChef.totalSolved !== null),
  );

  if (!recordHistorySnapshot || !hasRealStats) {
    return null;
  }

  const date = todayIso();
  const leetcodeSolved = safeLeetCode?.totalSolved !== null && safeLeetCode?.totalSolved !== undefined
    ? clampInt(safeLeetCode.totalSolved)
    : 0;
  const codechefSolved = safeCodeChef?.totalSolved !== null && safeCodeChef?.totalSolved !== undefined
    ? clampInt(safeCodeChef.totalSolved)
    : 0;
  const totalSolved = clampInt(leetcodeSolved + codechefSolved, 100000);
  const leetcodeRating = safeLeetCode ? nullableNumber(safeLeetCode.contestRating) : null;
  const codechefRating = safeCodeChef ? nullableNumber(safeCodeChef.currentRating) : null;

  const historyPath = `users/${uid}/codingHistory/${date}`;
  try {
    await setDoc(doc(db, 'users', uid, 'codingHistory', date), {
      ownerId: uid,
      date,
      totalSolved,
      leetcodeSolved,
      codechefSolved,
      leetcodeRating,
      codechefRating,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, historyPath);
  }

  return {
    id: date,
    date,
    totalSolved,
    leetcodeSolved,
    codechefSolved,
    leetcodeRating,
    codechefRating,
  };
}
