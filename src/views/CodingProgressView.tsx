import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Calendar,
  CheckCircle2,
  Code2,
  ExternalLink,
  Flame,
  Loader2,
  RefreshCw,
  Star,
  TrendingUp,
  Trophy,
} from 'lucide-react';
import { ProgressBar } from '../components/Charts';
import {
  createEmptyCodingProgress,
  loadCodingProgress,
  saveCodingProgress,
} from '../lib/codingProgress';
import type {
  CodeChefStats,
  CodingActivityDay,
  CodingHistoryPoint,
  CodingProgressState,
  LeetCodeStats,
} from '../types';

interface CodingProgressViewProps {
  userId: string;
  onToast: (message: string) => void;
}

const LC_USER_RE = /^[a-zA-Z0-9_-]{1,40}$/;
const CC_USER_RE = /^[a-zA-Z0-9_]{1,40}$/;

function formatNumber(val: number | null | undefined): string {
  if (val === null || val === undefined || !Number.isFinite(val)) return '—';
  return val.toLocaleString();
}

function formatTimestamp(iso: string | null): string {
  if (!iso) return 'Not synced yet';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Not synced yet';
  return date.toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
}

function shortDateLabel(isoDate: string): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(Number.isNaN)) return isoDate;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

interface ProgressChartProps {
  points: CodingHistoryPoint[];
  range: 'weekly' | 'monthly';
}

const ProgressHistoryChart: React.FC<ProgressChartProps> = ({ points, range }) => {
  const days = range === 'weekly' ? 7 : 30;
  const cutoff = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - (days - 1));
    return d.toISOString().slice(0, 10);
  }, [days]);

  const filtered = useMemo(
    () => points.filter((p) => p.date >= cutoff).sort((a, b) => a.date.localeCompare(b.date)),
    [cutoff, points],
  );

  if (filtered.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-10 text-center dark:border-slate-700/80 dark:bg-slate-900/40">
        <TrendingUp className="h-6 w-6 text-slate-400 dark:text-slate-500" />
        <p className="mt-3 text-sm font-medium text-slate-800 dark:text-slate-200">
          No historical snapshots in the last {days} days yet
        </p>
        <p className="mt-1 max-w-md text-xs text-slate-500 dark:text-slate-400">
          Fetch your LeetCode or CodeChef profile to record your first real snapshot. Future refreshes build your{' '}
          {range === 'weekly' ? 'weekly' : 'monthly'} chart automatically.
        </p>
      </div>
    );
  }

  const maxTotal = Math.max(...filtered.map((p) => p.totalSolved), 1);
  const first = filtered[0];
  const last = filtered[filtered.length - 1];
  const deltaTotal = last.totalSolved - first.totalSolved;

  const svgWidth = 640;
  const svgHeight = 220;
  const padLeft = 44;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 34;
  const chartW = svgWidth - padLeft - padRight;
  const chartH = svgHeight - padTop - padBottom;
  const slotW = chartW / Math.max(filtered.length, 1);
  const barW = Math.max(10, Math.min(44, slotW * 0.56));
  const labelEvery = filtered.length > 10 ? Math.ceil(filtered.length / 7) : 1;
  const yTicks = [0, 0.25, 0.5, 0.75, 1];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-4 text-xs text-slate-600 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-sky-500" />
            LeetCode
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-amber-500" />
            CodeChef
          </span>
        </div>
        <div className="text-xs font-medium text-slate-600 dark:text-slate-300">
          {filtered.length >= 2 ? (
            <span>
              Change over period:{' '}
              <span
                className={`font-mono font-semibold tabular-nums ${
                  deltaTotal > 0
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-800 dark:text-slate-100'
                }`}
              >
                {deltaTotal >= 0 ? `+${deltaTotal}` : deltaTotal} solved
              </span>
            </span>
          ) : (
            <span className="text-slate-500 dark:text-slate-400">
              1 snapshot recorded — refresh on future days to see trends
            </span>
          )}
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="h-56 w-full min-w-[340px]"
          role="img"
          aria-label={`${range === 'weekly' ? 'Weekly' : 'Monthly'} solved problems progress chart`}
        >
          {yTicks.map((ratio) => {
            const y = padTop + chartH - ratio * chartH;
            const val = Math.round(ratio * maxTotal);
            return (
              <g key={ratio}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={svgWidth - padRight}
                  y2={y}
                  className="stroke-slate-200 dark:stroke-slate-800"
                  strokeDasharray={ratio === 0 ? undefined : '3 3'}
                />
                <text
                  x={padLeft - 8}
                  y={y + 4}
                  textAnchor="end"
                  className="fill-slate-500 text-[10px] font-mono dark:fill-slate-400"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {filtered.map((point, idx) => {
            const cx = padLeft + slotW * idx + slotW / 2;
            const x = cx - barW / 2;
            const lcH = (point.leetcodeSolved / maxTotal) * chartH;
            const ccH = (point.codechefSolved / maxTotal) * chartH;
            const lcY = padTop + chartH - lcH;
            const ccY = lcY - ccH;
            const showLabel = idx % labelEvery === 0 || idx === filtered.length - 1;

            return (
              <g key={point.date}>
                <title>
                  {`${point.date}: ${point.totalSolved} total (${point.leetcodeSolved} LeetCode, ${point.codechefSolved} CodeChef)`}
                </title>
                {lcH > 0 && (
                  <rect
                    x={x}
                    y={lcY}
                    width={barW}
                    height={Math.max(2, lcH)}
                    rx={ccH > 0 ? 0 : 3}
                    className="fill-sky-500 transition-all duration-300"
                  />
                )}
                {ccH > 0 && (
                  <rect
                    x={x}
                    y={ccY}
                    width={barW}
                    height={Math.max(2, ccH)}
                    rx={3}
                    className="fill-amber-500 transition-all duration-300"
                  />
                )}
                {filtered.length <= 12 && (
                  <text
                    x={cx}
                    y={Math.max(12, Math.min(lcY, ccY) - 5)}
                    textAnchor="middle"
                    className="fill-slate-700 text-[10px] font-mono font-medium dark:fill-slate-300"
                  >
                    {point.totalSolved}
                  </text>
                )}
                {showLabel && (
                  <text
                    x={cx}
                    y={svgHeight - 10}
                    textAnchor="middle"
                    className="fill-slate-500 text-[10px] dark:fill-slate-400"
                  >
                    {shortDateLabel(point.date)}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

interface ActivityGridProps {
  activity: CodingActivityDay[];
}

const ActivityHeatmap: React.FC<ActivityGridProps> = ({ activity }) => {
  const cells = useMemo(() => {
    const map = new Map<string, number>();
    activity.forEach((a) => map.set(a.date, a.count));
    const list: Array<{ date: string; count: number }> = [];
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    for (let i = 83; i >= 0; i -= 1) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = d.toISOString().slice(0, 10);
      list.push({ date: iso, count: map.get(iso) || 0 });
    }
    return list;
  }, [activity]);

  const maxCount = Math.max(...cells.map((c) => c.count), 1);

  const cellClass = (count: number): string => {
    if (count <= 0) return 'bg-slate-200/80 dark:bg-slate-800';
    const ratio = count / maxCount;
    if (ratio < 0.34) return 'bg-emerald-300 dark:bg-emerald-900';
    if (ratio < 0.67) return 'bg-emerald-500 dark:bg-emerald-600';
    return 'bg-emerald-600 dark:bg-emerald-400';
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
        <span>Submission activity (last 12 weeks)</span>
        <span className="font-mono tabular-nums">
          {activity.reduce((sum, a) => sum + a.count, 0).toLocaleString()} submissions
        </span>
      </div>
      <div className="grid grid-cols-12 gap-1 sm:grid-cols-[repeat(14,minmax(0,1fr))] lg:grid-cols-12">
        {cells.map((cell) => (
          <div
            key={cell.date}
            title={`${cell.date}: ${cell.count} submission${cell.count === 1 ? '' : 's'}`}
            className={`aspect-square rounded-[3px] ${cellClass(cell.count)}`}
          />
        ))}
      </div>
    </div>
  );
};

export const CodingProgressView: React.FC<CodingProgressViewProps> = ({ userId, onToast }) => {
  const [data, setData] = useState<CodingProgressState>(() => createEmptyCodingProgress());
  const [lcInput, setLcInput] = useState('');
  const [ccInput, setCcInput] = useState('');
  const [loadingInitial, setLoadingInitial] = useState(true);
  const [fetching, setFetching] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [lcError, setLcError] = useState<string | null>(null);
  const [ccError, setCcError] = useState<string | null>(null);
  const [chartRange, setChartRange] = useState<'weekly' | 'monthly'>('weekly');

  useEffect(() => {
    let cancelled = false;
    setLoadingInitial(true);
    setLoadError(null);
    loadCodingProgress(userId)
      .then((loaded) => {
        if (cancelled) return;
        setData(loaded);
        setLcInput(loaded.leetcodeUsername);
        setCcInput(loaded.codechefUsername);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Failed to load coding progress:', err);
        setLoadError('Could not load your saved coding progress from Firestore right now.');
      })
      .finally(() => {
        if (!cancelled) setLoadingInitial(false);
      });
    return () => {
      cancelled = true;
    };
  }, [userId]);

  const fetchAndSync = useCallback(
    async (rawLc: string, rawCc: string, isManualRefresh: boolean) => {
      const lcUser = rawLc.trim();
      const ccUser = rawCc.trim();

      setLcError(null);
      setCcError(null);

      let hasValidationError = false;
      if (lcUser && !LC_USER_RE.test(lcUser)) {
        setLcError('Invalid LeetCode username. Use 1–40 letters, numbers, underscores, or hyphens.');
        hasValidationError = true;
      }
      if (ccUser && !CC_USER_RE.test(ccUser)) {
        setCcError('Invalid CodeChef username. Use 1–40 letters, numbers, or underscores.');
        hasValidationError = true;
      }
      if (!lcUser && !ccUser) {
        setLcError('Enter a LeetCode username, a CodeChef username, or both to fetch statistics.');
        return;
      }
      if (hasValidationError) return;

      setFetching(true);

      let nextLc: LeetCodeStats | null =
        lcUser && data.leetcode && data.leetcode.username.toLowerCase() === lcUser.toLowerCase()
          ? data.leetcode
          : null;
      let nextCc: CodeChefStats | null =
        ccUser && data.codechef && data.codechef.username.toLowerCase() === ccUser.toLowerCase()
          ? data.codechef
          : null;

      let lcSucceeded = false;
      let ccSucceeded = false;
      let lcErrMsg: string | null = null;
      let ccErrMsg: string | null = null;

      const tasks: Promise<void>[] = [];

      if (lcUser) {
        tasks.push(
          fetch(`/api/coding-stats/leetcode?username=${encodeURIComponent(lcUser)}`)
            .then(async (res) => {
              const payload = (await res.json().catch(() => ({}))) as LeetCodeStats & { error?: string };
              if (!res.ok) {
                lcErrMsg = payload.error || 'Could not fetch public LeetCode statistics.';
                if (res.status === 404 || res.status === 400) {
                  nextLc = null;
                }
                return;
              }
              nextLc = payload;
              lcSucceeded = true;
            })
            .catch(() => {
              lcErrMsg = 'Network error while contacting LeetCode. Please try again.';
            }),
        );
      } else {
        nextLc = null;
      }

      if (ccUser) {
        tasks.push(
          fetch(`/api/coding-stats/codechef?username=${encodeURIComponent(ccUser)}`)
            .then(async (res) => {
              const payload = (await res.json().catch(() => ({}))) as CodeChefStats & { error?: string };
              if (!res.ok) {
                ccErrMsg = payload.error || 'Could not fetch public CodeChef statistics.';
                if (res.status === 404 || res.status === 400) {
                  nextCc = null;
                }
                return;
              }
              nextCc = payload;
              ccSucceeded = true;
            })
            .catch(() => {
              ccErrMsg = 'Network error while contacting CodeChef. Please try again.';
            }),
        );
      } else {
        nextCc = null;
      }

      await Promise.allSettled(tasks);

      setLcError(lcErrMsg);
      setCcError(ccErrMsg);

      const updatedAtIso = lcSucceeded || ccSucceeded ? new Date().toISOString() : data.lastUpdated;
      const nextSummary = {
        leetcodeUsername: lcUser,
        codechefUsername: ccUser,
        leetcode: nextLc,
        codechef: nextCc,
        lastUpdated: updatedAtIso,
      };

      try {
        const snapshot = await saveCodingProgress(userId, nextSummary, lcSucceeded || ccSucceeded);
        setData((prev) => {
          const nextHistory = snapshot
            ? [...prev.history.filter((h) => h.date !== snapshot.date), snapshot].sort((a, b) =>
                a.date.localeCompare(b.date),
              )
            : prev.history;
          return {
            ...nextSummary,
            history: nextHistory,
          };
        });

        if (lcSucceeded && ccSucceeded) {
          onToast('LeetCode and CodeChef statistics refreshed.');
        } else if (lcSucceeded || ccSucceeded) {
          const name = lcSucceeded ? 'LeetCode' : 'CodeChef';
          onToast(isManualRefresh ? `${name} refreshed (check error message for the other platform).` : `${name} statistics saved.`);
        } else if (lcErrMsg || ccErrMsg) {
          onToast('Usernames saved, but live statistics could not be fetched.');
        }
      } catch (err) {
        console.error('Failed to persist coding progress:', err);
        setLoadError('Fetched statistics could not be saved to Firestore. Please try again.');
      } finally {
        setFetching(false);
      }
    },
    [data.codechef, data.lastUpdated, data.leetcode, onToast, userId],
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchAndSync(lcInput, ccInput, false);
  };

  const handleManualRefresh = () => {
    const lc = lcInput.trim() || data.leetcodeUsername;
    const cc = ccInput.trim() || data.codechefUsername;
    fetchAndSync(lc, cc, true);
  };

  const lcSolved = data.leetcode?.totalSolved ?? null;
  const ccSolved = data.codechef?.totalSolved ?? null;
  const combinedSolved =
    lcSolved !== null || ccSolved !== null ? (lcSolved ?? 0) + (ccSolved ?? 0) : null;

  const combinedContests =
    data.leetcode?.contestsAttended !== null && data.leetcode?.contestsAttended !== undefined
      ? data.leetcode.contestsAttended + (data.codechef?.contestsParticipated ?? 0)
      : data.codechef?.contestsParticipated ?? null;

  const easyTotal = lcSolved && lcSolved > 0 ? lcSolved : Math.max(data.leetcode?.easySolved ?? 0, 1);
  const mediumTotal = lcSolved && lcSolved > 0 ? lcSolved : Math.max(data.leetcode?.mediumSolved ?? 0, 1);
  const hardTotal = lcSolved && lcSolved > 0 ? lcSolved : Math.max(data.leetcode?.hardSolved ?? 0, 1);

  if (loadingInitial) {
    return (
      <div className="flex min-h-[320px] flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-8 dark:border-slate-800/90 dark:bg-[#101726]">
        <Loader2 className="h-7 w-7 animate-spin text-sky-600 dark:text-sky-400" />
        <p className="mt-3 text-sm text-slate-600 dark:text-slate-400">
          Loading your coding progress tracker...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-50">
            Coding Progress
          </h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Track live public problem-solving stats, ratings, and historical progress across LeetCode and CodeChef.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Calendar className="h-3.5 w-3.5" />
            <span>Last updated: {formatTimestamp(data.lastUpdated)}</span>
          </div>
          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={fetching || (!lcInput.trim() && !ccInput.trim() && !data.leetcodeUsername && !data.codechefUsername)}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-sky-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-sky-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RefreshCw className={`h-4 w-4 ${fetching ? 'animate-spin' : ''}`} />
            <span>{fetching ? 'Refreshing...' : 'Refresh Statistics'}</span>
          </button>
        </div>
      </div>

      {loadError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-200"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{loadError}</span>
        </div>
      )}

      {/* Account connection form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6 dark:border-slate-800/90 dark:bg-[#101726]"
      >
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end">
          <div className="flex-1 space-y-1.5">
            <label
              htmlFor="leetcode-username"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              LeetCode Username
            </label>
            <input
              id="leetcode-username"
              type="text"
              value={lcInput}
              onChange={(e) => {
                setLcInput(e.target.value);
                if (lcError) setLcError(null);
              }}
              placeholder="e.g. tourist"
              maxLength={40}
              autoComplete="off"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100"
            />
          </div>
          <div className="flex-1 space-y-1.5">
            <label
              htmlFor="codechef-username"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              CodeChef Username
            </label>
            <input
              id="codechef-username"
              type="text"
              value={ccInput}
              onChange={(e) => {
                setCcInput(e.target.value);
                if (ccError) setCcError(null);
              }}
              placeholder="e.g. gennady.korotkevich"
              maxLength={40}
              autoComplete="off"
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-sky-500 focus:outline-none focus:ring-2 focus:ring-sky-500/20 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-100"
            />
          </div>
          <button
            type="submit"
            disabled={fetching}
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-slate-900 px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50 dark:border-sky-500/40 dark:bg-sky-600/20 dark:text-sky-200 dark:hover:bg-sky-600/30"
          >
            {fetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
            <span>{fetching ? 'Fetching...' : 'Save & Fetch'}</span>
          </button>
        </div>

        {(lcError || ccError) && (
          <div className="mt-4 space-y-2">
            {lcError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800 dark:border-rose-500/30 dark:bg-rose-950/30 dark:text-rose-200"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  <strong className="font-semibold">LeetCode:</strong> {lcError}
                </span>
              </div>
            )}
            {ccError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900 dark:border-amber-500/30 dark:bg-amber-950/30 dark:text-amber-200"
              >
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  <strong className="font-semibold">CodeChef:</strong> {ccError}
                </span>
              </div>
            )}
          </div>
        )}
      </form>

      {/* Combined KPI strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/90 dark:bg-[#101726]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Combined Solved</span>
            <Code2 className="h-4 w-4 text-sky-600 dark:text-sky-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-slate-50">
            {formatNumber(combinedSolved)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {lcSolved !== null || ccSolved !== null
              ? `${formatNumber(lcSolved)} LC · ${formatNumber(ccSolved)} CC`
              : 'Connect a profile to start'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/90 dark:bg-[#101726]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>LeetCode Streak</span>
            <Flame className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-slate-50">
            {data.leetcode?.streak !== null && data.leetcode?.streak !== undefined
              ? `${data.leetcode.streak}d`
              : '—'}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {data.leetcode?.totalActiveDays !== null && data.leetcode?.totalActiveDays !== undefined
              ? `${data.leetcode.totalActiveDays} active days`
              : 'Not available'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/90 dark:bg-[#101726]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>CodeChef Rating</span>
            <Star className="h-4 w-4 text-amber-500 dark:text-amber-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-slate-50">
            {formatNumber(data.codechef?.currentRating)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {data.codechef?.stars
              ? `${data.codechef.stars} level`
              : data.codechef
                ? 'Star level unavailable'
                : 'Not connected'}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/90 dark:bg-[#101726]">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Contests Tracked</span>
            <Trophy className="h-4 w-4 text-sky-600 dark:text-sky-400" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 tabular-nums dark:text-slate-50">
            {formatNumber(combinedContests)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            LeetCode &amp; CodeChef combined
          </p>
        </div>
      </div>

      {/* Platform cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* LeetCode Card */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726] flex flex-col gap-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
                LeetCode
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {data.leetcode ? `@${data.leetcode.username}` : 'No profile linked yet'}
              </p>
            </div>
            {data.leetcode && (
              <a
                href={data.leetcode.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <span>View Profile</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>

          {!data.leetcode ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-10 text-center dark:border-slate-700/80 dark:bg-slate-900/40">
              <Code2 className="h-6 w-6 text-slate-400 dark:text-slate-500" />
              <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-200">
                Connect your LeetCode username above
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                We fetch real public totals, Easy/Medium/Hard splits, contest ratings, streak, and recent activity.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-900/60">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Total Solved</p>
                  <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums dark:text-slate-50">
                    {formatNumber(data.leetcode.totalSolved)}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-900/60">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Contest Rating</p>
                  <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums dark:text-slate-50">
                    {formatNumber(data.leetcode.contestRating)}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-900/60">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Max Rating</p>
                  <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums dark:text-slate-50">
                    {formatNumber(data.leetcode.maxContestRating)}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-emerald-700 dark:text-emerald-400">Easy</span>
                    <span className="font-mono font-semibold text-slate-800 tabular-nums dark:text-slate-100">
                      {formatNumber(data.leetcode.easySolved)}
                    </span>
                  </div>
                  <ProgressBar value={data.leetcode.easySolved ?? 0} max={easyTotal} status="G" />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-amber-700 dark:text-amber-400">Medium</span>
                    <span className="font-mono font-semibold text-slate-800 tabular-nums dark:text-slate-100">
                      {formatNumber(data.leetcode.mediumSolved)}
                    </span>
                  </div>
                  <ProgressBar value={data.leetcode.mediumSolved ?? 0} max={mediumTotal} status="Y" />
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-rose-700 dark:text-rose-400">Hard</span>
                    <span className="font-mono font-semibold text-slate-800 tabular-nums dark:text-slate-100">
                      {formatNumber(data.leetcode.hardSolved)}
                    </span>
                  </div>
                  <ProgressBar value={data.leetcode.hardSolved ?? 0} max={hardTotal} status="R" />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 border-t border-slate-200 pt-4 text-xs dark:border-slate-800">
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Streak</p>
                  <p className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                    {data.leetcode.streak !== null ? `${data.leetcode.streak} days` : 'N/A'}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Active Days</p>
                  <p className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                    {formatNumber(data.leetcode.totalActiveDays)}
                  </p>
                </div>
                <div>
                  <p className="text-slate-500 dark:text-slate-400">Global Rank</p>
                  <p className="mt-0.5 font-mono font-semibold text-slate-900 tabular-nums dark:text-slate-100">
                    {data.leetcode.ranking !== null ? `#${data.leetcode.ranking.toLocaleString()}` : 'N/A'}
                  </p>
                </div>
              </div>

              {data.leetcode.recentActivity.length > 0 ? (
                <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
                  <ActivityHeatmap activity={data.leetcode.recentActivity} />
                </div>
              ) : (
                <p className="border-t border-slate-200 pt-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
                  Recent submission calendar is not publicly available for this account.
                </p>
              )}
            </>
          )}
        </section>

        {/* CodeChef Card */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726] flex flex-col gap-5">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
                CodeChef
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                {data.codechef ? `@${data.codechef.username}` : 'No profile linked yet'}
              </p>
            </div>
            {data.codechef && (
              <a
                href={data.codechef.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <span>View Profile</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>

          {!data.codechef ? (
            <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50/70 px-6 py-10 text-center dark:border-slate-700/80 dark:bg-slate-900/40">
              <Trophy className="h-6 w-6 text-slate-400 dark:text-slate-500" />
              <p className="mt-3 text-sm font-medium text-slate-700 dark:text-slate-200">
                Connect your CodeChef username above
              </p>
              <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                We fetch real public problems solved, current &amp; highest rating, star level, and contest count.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-3 gap-3">
                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-900/60">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Total Solved</p>
                  <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums dark:text-slate-50">
                    {formatNumber(data.codechef.totalSolved)}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-900/60">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Current Rating</p>
                  <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums dark:text-slate-50">
                    {formatNumber(data.codechef.currentRating)}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-900/60">
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">Highest Rating</p>
                  <p className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums dark:text-slate-50">
                    {formatNumber(data.codechef.highestRating)}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-2">
                <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Star Level</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-amber-600 dark:text-amber-400">
                    {data.codechef.stars ?? 'Not available'}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Contests Participated</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums dark:text-slate-50">
                    {formatNumber(data.codechef.contestsParticipated)}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Global Rank</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums dark:text-slate-50">
                    {data.codechef.globalRank !== null
                      ? `#${data.codechef.globalRank.toLocaleString()}`
                      : 'Not available'}
                  </p>
                </div>
                <div className="rounded-lg border border-slate-200 p-4 dark:border-slate-800">
                  <p className="text-xs text-slate-500 dark:text-slate-400">Country Rank</p>
                  <p className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums dark:text-slate-50">
                    {data.codechef.countryRank !== null
                      ? `#${data.codechef.countryRank.toLocaleString()}`
                      : 'Not available'}
                  </p>
                </div>
              </div>

              {(data.codechef.totalSolved === null ||
                data.codechef.currentRating === null ||
                data.codechef.contestsParticipated === null) && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Some fields are marked unavailable because CodeChef did not include them on the public profile page.
                </p>
              )}
            </>
          )}
        </section>
      </div>

      {/* Weekly & Monthly progress charts */}
      <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726]">
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-50">
              Progress Over Time
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Built strictly from real daily snapshots saved when you refresh your statistics.
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-1 dark:border-slate-800 dark:bg-slate-900/60">
            <button
              type="button"
              onClick={() => setChartRange('weekly')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                chartRange === 'weekly'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              Weekly (7d)
            </button>
            <button
              type="button"
              onClick={() => setChartRange('monthly')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                chartRange === 'monthly'
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-800 dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              Monthly (30d)
            </button>
          </div>
        </div>

        <ProgressHistoryChart points={data.history} range={chartRange} />
      </section>
    </div>
  );
};
