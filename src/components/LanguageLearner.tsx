import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  BookOpen,
  Check,
  CheckCircle2,
  Flame,
  Heart,
  Lock,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
  Volume2,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import {
  LANGUAGE_TRACKS,
  getLanguageTrack,
  type LanguageExercise,
  type LanguageId,
  type LanguageLesson,
  type LanguageTrack,
} from '../data/languageTracks';
import {
  MAX_HEARTS,
  getRankForXp,
  getTodayXp,
  getUnifiedCurrentStreak,
  loadLanguageState,
  saveLanguageState,
  syncUnifiedDailyStreak,
  type LanguageLearnerState,
} from '../utils/languageStorage';
import { getLocalIsoDate } from '../utils/storage';
import type { Skill, SkillCategory, SkillLevel } from '../types';

interface LanguageLearnerProps {
  userId: string;
  existingSkills: Skill[];
  onSyncSkillToPassport: (input: {
    name: string;
    cat: SkillCategory;
    level: SkillLevel;
    desc: string;
    ev: string;
  }) => string | null;
  onToast: (message: string) => void;
}

function deterministicShuffle(items: string[], seedStr: string): string[] {
  const arr = [...items];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i += 1) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  for (let i = arr.length - 1; i > 0; i -= 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

function speakPhrase(text: string, locale: string, rate: number, onUnavailable: () => void): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onUnavailable();
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = locale;
    utterance.rate = rate;
    const voices = window.speechSynthesis.getVoices();
    const langPrefix = locale.split('-')[0].toLowerCase();
    const matchingVoice =
      voices.find((v) => v.lang.toLowerCase() === locale.toLowerCase()) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix));
    if (matchingVoice) {
      utterance.voice = matchingVoice;
    }
    window.speechSynthesis.speak(utterance);
  } catch {
    onUnavailable();
  }
}

interface ActiveSessionSummary {
  lesson: LanguageLesson;
  track: LanguageTrack;
  xpEarned: number;
  accuracy: number;
  streak: number;
  trackCompleted: boolean;
}

export const LanguageLearner: React.FC<LanguageLearnerProps> = ({
  userId,
  existingSkills,
  onSyncSkillToPassport,
  onToast,
}) => {
  const [langState, setLangState] = useState<LanguageLearnerState>(() =>
    loadLanguageState(userId),
  );
  const [streakCount, setStreakCount] = useState<number>(() =>
    getUnifiedCurrentStreak(userId),
  );
  const [catalogOpen, setCatalogOpen] = useState(false);
  const [catalogSearch, setCatalogSearch] = useState('');
  const [hubTab, setHubTab] = useState<'path' | 'phrasebook'>('path');

  // Active lesson runner state
  const [activeLesson, setActiveLesson] = useState<LanguageLesson | null>(null);
  const [exerciseIdx, setExerciseIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [selectedBlankToken, setSelectedBlankToken] = useState<string | null>(null);
  const [pickedOrderIndexes, setPickedOrderIndexes] = useState<number[]>([]);
  const [feedback, setFeedback] = useState<{ correct: boolean; message: string; answerText?: string } | null>(null);
  const [correctCount, setCorrectCount] = useState(0);
  const [summary, setSummary] = useState<ActiveSessionSummary | null>(null);

  useEffect(() => {
    setLangState(loadLanguageState(userId));
    setStreakCount(getUnifiedCurrentStreak(userId));
  }, [userId]);

  const updateLangState = (updater: (prev: LanguageLearnerState) => LanguageLearnerState) => {
    setLangState((prev) => {
      const next = updater(prev);
      saveLanguageState(next);
      return next;
    });
  };

  const activeTrack = useMemo(
    () => getLanguageTrack(langState.activeLanguageId),
    [langState.activeLanguageId],
  );

  const filteredCatalog = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    if (!q) return LANGUAGE_TRACKS;
    return LANGUAGE_TRACKS.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.nativeName.toLowerCase().includes(q) ||
        t.region.toLowerCase().includes(q),
    );
  }, [catalogSearch]);

  const todayXp = getTodayXp(langState);
  const dailyGoalPct = Math.min(100, Math.round((todayXp / langState.dailyGoalXp) * 100));
  const rank = getRankForXp(langState.totalXp);

  const completedInTrack = activeTrack.lessons.filter((l) =>
    Boolean(langState.completedLessons[l.id]),
  ).length;
  const trackPct = Math.round((completedInTrack / activeTrack.lessons.length) * 100);
  const hasPassportSkill = existingSkills.some(
    (s) => s.name.trim().toLowerCase() === activeTrack.passportSkillName.toLowerCase(),
  );

  const units = useMemo(() => {
    const map = new Map<string, LanguageLesson[]>();
    activeTrack.lessons.forEach((lesson) => {
      const list = map.get(lesson.unit) ?? [];
      list.push(lesson);
      map.set(lesson.unit, list);
    });
    return Array.from(map.entries());
  }, [activeTrack]);

  const lessonIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    activeTrack.lessons.forEach((l, i) => map.set(l.id, i));
    return map;
  }, [activeTrack]);

  const currentExercise: LanguageExercise | null = activeLesson
    ? activeLesson.exercises[exerciseIdx] ?? null
    : null;

  const orderBankTokens = useMemo(() => {
    if (!currentExercise || currentExercise.kind !== 'order') return [];
    return deterministicShuffle(
      [...currentExercise.answerTokens, ...(currentExercise.distractors ?? [])],
      currentExercise.id,
    );
  }, [currentExercise]);

  const handleSpeak = (text: string, slow = false) => {
    speakPhrase(text, activeTrack.speechLocale, slow ? 0.65 : 0.95, () => {
      onToast(`Audio pronunciation is not available for ${activeTrack.name} on this browser.`);
    });
  };

  const resetExerciseInput = () => {
    setSelectedOption(null);
    setSelectedBlankToken(null);
    setPickedOrderIndexes([]);
    setFeedback(null);
  };

  const handleEnrollLanguage = (id: LanguageId) => {
    updateLangState((prev) => {
      const enrolled = prev.enrolledLanguages.includes(id)
        ? prev.enrolledLanguages
        : [...prev.enrolledLanguages, id];
      return { ...prev, enrolledLanguages: enrolled, activeLanguageId: id };
    });
    setCatalogOpen(false);
    setCatalogSearch('');
    setActiveLesson(null);
    setSummary(null);
    setHubTab('path');
    onToast(`Switched to ${getLanguageTrack(id).name}`);
  };

  const handleRemoveLanguage = (id: LanguageId) => {
    if (langState.enrolledLanguages.length <= 1) {
      onToast('Keep at least one active learning language.');
      return;
    }
    updateLangState((prev) => {
      const nextList = prev.enrolledLanguages.filter((l) => l !== id);
      return {
        ...prev,
        enrolledLanguages: nextList,
        activeLanguageId: prev.activeLanguageId === id ? nextList[0] : prev.activeLanguageId,
      };
    });
  };

  const handleStartLesson = (lesson: LanguageLesson) => {
    if (langState.hearts <= 0) {
      updateLangState((prev) => ({ ...prev, hearts: MAX_HEARTS }));
      onToast('Hearts refilled — let’s keep practicing!');
    }
    setActiveLesson(lesson);
    setExerciseIdx(0);
    setCorrectCount(0);
    setSummary(null);
    resetExerciseInput();
  };

  const handleRefillHearts = () => {
    updateLangState((prev) => ({ ...prev, hearts: MAX_HEARTS }));
    onToast('Hearts refilled to 5/5');
  };

  const isAnswerReady = (() => {
    if (!currentExercise) return false;
    if (currentExercise.kind === 'choice') return selectedOption !== null;
    if (currentExercise.kind === 'blank') return selectedBlankToken !== null;
    return pickedOrderIndexes.length > 0;
  })();

  const handleCheckAnswer = () => {
    if (!currentExercise || feedback) return;

    let correct = false;
    let answerText: string | undefined;

    if (currentExercise.kind === 'choice') {
      correct = selectedOption === currentExercise.correctIndex;
      answerText = currentExercise.options[currentExercise.correctIndex];
    } else if (currentExercise.kind === 'blank') {
      correct = selectedBlankToken === currentExercise.answer;
      answerText = currentExercise.answer;
    } else {
      const built = pickedOrderIndexes.map((idx) => orderBankTokens[idx]);
      correct =
        built.length === currentExercise.answerTokens.length &&
        built.every((tok, idx) => tok === currentExercise.answerTokens[idx]);
      answerText = currentExercise.answerTokens.join(' ');
    }

    if (correct) {
      setCorrectCount((c) => c + 1);
      setFeedback({ correct: true, message: currentExercise.explanation });
    } else {
      setFeedback({
        correct: false,
        message: currentExercise.explanation,
        answerText,
      });
      updateLangState((prev) => ({
        ...prev,
        hearts: Math.max(0, prev.hearts - 1),
      }));
    }
  };

  const handleContinue = () => {
    if (!activeLesson) return;

    if (exerciseIdx + 1 < activeLesson.exercises.length) {
      setExerciseIdx((idx) => idx + 1);
      resetExerciseInput();
      return;
    }

    const accuracy = Math.round((correctCount / activeLesson.exercises.length) * 100);
    const alreadyDone = Boolean(langState.completedLessons[activeLesson.id]);
    const xpEarned = alreadyDone ? Math.round(activeLesson.xpReward * 0.5) : activeLesson.xpReward;
    const today = getLocalIsoDate();
    const updatedStreak = syncUnifiedDailyStreak(userId);
    setStreakCount(updatedStreak);

    let trackNowCompleted = false;
    updateLangState((prev) => {
      const prevEntry = prev.completedLessons[activeLesson.id];
      const nextCompleted = {
        ...prev.completedLessons,
        [activeLesson.id]: {
          lessonId: activeLesson.id,
          completedAt: prevEntry?.completedAt || today,
          bestAccuracy: Math.max(prevEntry?.bestAccuracy ?? 0, accuracy),
          completions: (prevEntry?.completions ?? 0) + 1,
        },
      };
      trackNowCompleted = activeTrack.lessons.every((l) => Boolean(nextCompleted[l.id]));
      return {
        ...prev,
        totalXp: prev.totalXp + xpEarned,
        dailyXpByDate: {
          ...prev.dailyXpByDate,
          [today]: (prev.dailyXpByDate[today] ?? 0) + xpEarned,
        },
        completedLessons: nextCompleted,
        xpByLanguage: {
          ...prev.xpByLanguage,
          [activeTrack.id]: (prev.xpByLanguage[activeTrack.id] ?? 0) + xpEarned,
        },
      };
    });

    setSummary({
      lesson: activeLesson,
      track: activeTrack,
      xpEarned,
      accuracy,
      streak: updatedStreak,
      trackCompleted: trackNowCompleted,
    });
    setActiveLesson(null);
    resetExerciseInput();
  };

  const handleSyncLanguageToPassport = (track: LanguageTrack, doneAll: boolean) => {
    const err = onSyncSkillToPassport({
      name: track.passportSkillName,
      cat: track.passportCategory,
      level: doneAll ? 2 : 1,
      desc: `Studied ${track.name} (${track.nativeName}) via SkillBridge Language Practice`,
      ev: `${track.name} Speaking Track`,
    });
    if (err) {
      onToast(`${track.passportSkillName} is already tracked in your Skill Passport.`);
    }
  };

  // Lesson completion celebration card
  if (summary) {
    return (
      <section className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#101726]">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-500/15 text-emerald-500">
          <Trophy className="h-8 w-8" />
        </div>
        <h2 className="mt-5 font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
          Lesson complete!
        </h2>
        <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-400">
          {summary.track.name} ({summary.track.nativeName}) · {summary.lesson.title}
        </p>

        <div className="mt-6 grid grid-cols-3 gap-3">
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-4">
            <p className="text-[11px] font-medium uppercase tracking-wide text-amber-700 dark:text-amber-400">
              XP Earned
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-amber-600 dark:text-amber-300 tabular-nums">
              +{summary.xpEarned}
            </p>
          </div>
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4">
            <p className="text-[11px] font-medium uppercase tracking-wide text-emerald-700 dark:text-emerald-400">
              Accuracy
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-300 tabular-nums">
              {summary.accuracy}%
            </p>
          </div>
          <div className="rounded-xl border border-sky-500/30 bg-sky-500/10 p-4">
            <p className="text-[11px] font-medium uppercase tracking-wide text-sky-700 dark:text-sky-400">
              Streak
            </p>
            <p className="mt-1 font-mono text-2xl font-bold text-sky-600 dark:text-sky-300 tabular-nums">
              {summary.streak}d
            </p>
          </div>
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          {summary.trackCompleted && !hasPassportSkill && (
            <button
              type="button"
              onClick={() => handleSyncLanguageToPassport(summary.track, true)}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-sm font-semibold text-emerald-700 hover:bg-emerald-500/20 dark:text-emerald-300"
            >
              <BadgeCheck className="h-4 w-4" />
              <span>Add {summary.track.passportSkillName} to Passport</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setSummary(null)}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-sky-600 px-6 py-2 text-sm font-semibold text-white hover:bg-sky-500"
          >
            <span>Continue Path</span>
          </button>
        </div>
      </section>
    );
  }

  // Active Duolingo-style interactive spoken language lesson
  if (activeLesson && currentExercise) {
    const progressPct = Math.round(
      ((exerciseIdx + (feedback ? 1 : 0)) / activeLesson.exercises.length) * 100,
    );

    return (
      <section className="mx-auto max-w-3xl overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#101726]">
        {/* Top HUD Bar */}
        <div className="flex items-center gap-4 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <button
            type="button"
            onClick={() => {
              setActiveLesson(null);
              resetExerciseInput();
            }}
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 hover:text-slate-900 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
            aria-label="Exit lesson"
          >
            <ArrowLeft className="h-4 w-4" />
          </button>

          <div className="flex-1">
            <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                style={{ width: `${Math.max(8, progressPct)}%` }}
              />
            </div>
          </div>

          <div className="inline-flex items-center gap-1.5 font-mono text-sm font-bold text-rose-500 tabular-nums shrink-0">
            <Heart className="h-4 w-4 fill-rose-500" />
            <span>{langState.hearts}</span>
          </div>
        </div>

        {/* Exercise Body */}
        <div className="space-y-6 p-6 sm:p-8">
          <div>
            <p className="font-mono text-xs font-medium text-sky-600 dark:text-sky-400">
              {activeTrack.name} ({activeTrack.nativeName}) · {activeLesson.title} · {exerciseIdx + 1}/
              {activeLesson.exercises.length}
            </p>
            <h2 className="mt-2 font-display text-xl font-bold leading-snug text-slate-900 dark:text-slate-50 sm:text-2xl">
              {currentExercise.prompt}
            </h2>
          </div>

          {/* Audio Listen Strip */}
          {currentExercise.speechText && (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleSpeak(currentExercise.speechText!, false)}
                className="inline-flex items-center gap-2 rounded-xl bg-sky-600 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-sky-500"
              >
                <Volume2 className="h-4 w-4" />
                <span>Listen</span>
              </button>
              <button
                type="button"
                onClick={() => handleSpeak(currentExercise.speechText!, true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <span>Slow</span>
              </button>
            </div>
          )}

          {/* MULTIPLE CHOICE */}
          {currentExercise.kind === 'choice' && (
            <div className="space-y-5">
              {currentExercise.phraseNative && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 dark:border-slate-800 dark:bg-[#090D16]">
                  <p className="text-2xl font-bold text-slate-900 dark:text-slate-50 sm:text-3xl">
                    {currentExercise.phraseNative}
                  </p>
                  {currentExercise.phrasePronunciation && (
                    <p className="mt-1 text-sm italic text-slate-500 dark:text-slate-400">
                      {currentExercise.phrasePronunciation}
                    </p>
                  )}
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {currentExercise.options.map((opt, idx) => {
                  const chosen = selectedOption === idx;
                  const isAnswer = idx === currentExercise.correctIndex;
                  let cls =
                    'border-slate-200 bg-white text-slate-800 hover:border-sky-400 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100 dark:hover:border-sky-500';
                  if (feedback) {
                    if (isAnswer) {
                      cls =
                        'border-emerald-500 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-200';
                    } else if (chosen && !feedback.correct) {
                      cls =
                        'border-rose-500 bg-rose-50 text-rose-900 dark:bg-rose-950/40 dark:text-rose-200';
                    } else {
                      cls =
                        'border-slate-200 bg-white/50 text-slate-400 dark:border-slate-800 dark:bg-[#090D16]/50 dark:text-slate-500';
                    }
                  } else if (chosen) {
                    cls =
                      'border-sky-500 bg-sky-50 text-sky-900 shadow-xs dark:border-sky-400 dark:bg-sky-500/15 dark:text-sky-100';
                  }

                  return (
                    <button
                      key={`${currentExercise.id}-${idx}`}
                      type="button"
                      disabled={Boolean(feedback)}
                      onClick={() => setSelectedOption(idx)}
                      className={`flex min-h-[54px] items-center gap-3 rounded-xl border-2 px-4 py-3 text-left text-sm font-semibold transition-all ${cls}`}
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-current/25 font-mono text-xs">
                        {idx + 1}
                      </span>
                      <span>{opt}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* FILL IN THE BLANK */}
          {currentExercise.kind === 'blank' && (
            <div className="space-y-5">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-5 text-lg font-semibold leading-relaxed text-slate-900 dark:border-slate-800 dark:bg-[#090D16] dark:text-slate-50 sm:text-xl">
                {currentExercise.template.split('____').map((part, i, arr) => (
                  <React.Fragment key={i}>
                    <span>{part}</span>
                    {i < arr.length - 1 && (
                      <span
                        className={`mx-1.5 inline-flex min-w-[84px] items-center justify-center rounded-lg border-2 border-dashed px-3 py-0.5 text-center font-bold ${
                          selectedBlankToken
                            ? feedback
                              ? feedback.correct
                                ? 'border-emerald-500 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                : 'border-rose-500 bg-rose-500/15 text-rose-700 dark:text-rose-300'
                              : 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-200'
                            : 'border-slate-400 text-slate-400 dark:border-slate-600'
                        }`}
                      >
                        {selectedBlankToken || '____'}
                      </span>
                    )}
                  </React.Fragment>
                ))}
              </div>

              <div className="flex flex-wrap gap-2.5">
                {currentExercise.tokens.map((tok) => {
                  const active = selectedBlankToken === tok;
                  return (
                    <button
                      key={tok}
                      type="button"
                      disabled={Boolean(feedback)}
                      onClick={() => setSelectedBlankToken(tok)}
                      className={`rounded-xl border-2 px-4 py-2.5 text-base font-semibold transition-all ${
                        active
                          ? 'border-sky-500 bg-sky-500/15 text-sky-700 dark:text-sky-200'
                          : 'border-slate-200 bg-white text-slate-800 hover:border-sky-400 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100'
                      }`}
                    >
                      {tok}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAP-TO-ORDER SENTENCE BUILDER */}
          {currentExercise.kind === 'order' && (
            <div className="space-y-5">
              <p className="text-sm font-medium text-slate-600 dark:text-slate-300">
                Meaning:{' '}
                <span className="font-semibold text-slate-900 dark:text-slate-100">
                  &ldquo;{currentExercise.englishMeaning}&rdquo;
                </span>
              </p>

              <div className="min-h-[76px] rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 dark:border-slate-700 dark:bg-[#090D16]">
                {pickedOrderIndexes.length === 0 ? (
                  <p className="text-sm text-slate-400 dark:text-slate-500">
                    Tap the words below in order to translate...
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {pickedOrderIndexes.map((tokenIdx, pos) => (
                      <button
                        key={`${tokenIdx}-${pos}`}
                        type="button"
                        disabled={Boolean(feedback)}
                        onClick={() =>
                          setPickedOrderIndexes((prev) => prev.filter((_, i) => i !== pos))
                        }
                        className="rounded-lg border-2 border-sky-500/50 bg-sky-50 px-3.5 py-1.5 text-base font-semibold text-sky-900 hover:bg-sky-100 dark:bg-sky-500/20 dark:text-sky-100"
                      >
                        {orderBankTokens[tokenIdx]}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap gap-2.5">
                {orderBankTokens.map((tok, idx) => {
                  const used = pickedOrderIndexes.includes(idx);
                  return (
                    <button
                      key={`${tok}-${idx}`}
                      type="button"
                      disabled={used || Boolean(feedback)}
                      onClick={() => setPickedOrderIndexes((prev) => [...prev, idx])}
                      className={`rounded-xl border-2 px-4 py-2 text-base font-semibold transition-all ${
                        used
                          ? 'border-slate-200 bg-slate-100 text-transparent dark:border-slate-800 dark:bg-slate-900'
                          : 'border-slate-200 bg-white text-slate-800 hover:border-sky-400 hover:-translate-y-0.5 dark:border-slate-700 dark:bg-[#101726] dark:text-slate-100'
                      }`}
                    >
                      {tok}
                    </button>
                  );
                })}
              </div>

              {pickedOrderIndexes.length > 0 && !feedback && (
                <button
                  type="button"
                  onClick={() => setPickedOrderIndexes([])}
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Clear words
                </button>
              )}
            </div>
          )}
        </div>

        {/* Bottom Check / Feedback Footer */}
        <div
          className={`flex flex-col gap-4 border-t px-6 py-4 sm:flex-row sm:items-center sm:justify-between ${
            feedback
              ? feedback.correct
                ? 'border-emerald-500/30 bg-emerald-50 dark:bg-emerald-950/30'
                : 'border-rose-500/30 bg-rose-50 dark:bg-rose-950/30'
              : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-[#090D16]'
          }`}
        >
          <div className="min-w-0">
            {feedback ? (
              <div className="flex items-start gap-2.5">
                {feedback.correct ? (
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
                ) : (
                  <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600 dark:text-rose-400" />
                )}
                <div className="text-sm">
                  <p
                    className={`font-bold ${
                      feedback.correct
                        ? 'text-emerald-800 dark:text-emerald-300'
                        : 'text-rose-800 dark:text-rose-300'
                    }`}
                  >
                    {feedback.correct ? 'Great pronunciation & recall!' : 'Not quite right'}
                  </p>
                  {!feedback.correct && feedback.answerText && (
                    <p className="mt-0.5 text-xs font-semibold text-rose-700 dark:text-rose-300">
                      Correct answer: {feedback.answerText}
                    </p>
                  )}
                  <p className="mt-0.5 text-xs text-slate-700 dark:text-slate-300">
                    {feedback.message}
                  </p>
                </div>
              </div>
            ) : (
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Complete the prompt to earn XP and build your daily streak.
              </span>
            )}
          </div>

          {!feedback ? (
            <button
              type="button"
              disabled={!isAnswerReady}
              onClick={handleCheckAnswer}
              className="inline-flex min-h-[42px] shrink-0 items-center justify-center rounded-xl bg-emerald-600 px-6 py-2 text-sm font-semibold text-white transition-colors hover:bg-emerald-500 disabled:opacity-40"
            >
              Check
            </button>
          ) : (
            <button
              type="button"
              onClick={handleContinue}
              className={`inline-flex min-h-[42px] shrink-0 items-center justify-center rounded-xl px-6 py-2 text-sm font-semibold text-white transition-colors ${
                feedback.correct
                  ? 'bg-emerald-600 hover:bg-emerald-500'
                  : 'bg-rose-600 hover:bg-rose-500'
              }`}
            >
              Continue
            </button>
          )}
        </div>
      </section>
    );
  }

  // Main Speaking Language Hub
  return (
    <div className="space-y-6">
      {/* Enrolled Language Switcher + Add Language */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/90 dark:bg-[#101726]">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            {langState.enrolledLanguages.map((id) => {
              const t = getLanguageTrack(id);
              const doneCount = t.lessons.filter((l) => Boolean(langState.completedLessons[l.id])).length;
              const isSelected = id === activeTrack.id;
              return (
                <div
                  key={id}
                  className={`group inline-flex items-center rounded-xl border transition-all ${
                    isSelected
                      ? 'border-sky-500 bg-sky-50 dark:bg-sky-500/15'
                      : 'border-slate-200 bg-slate-50 hover:border-slate-300 dark:border-slate-800 dark:bg-[#090D16] dark:hover:border-slate-700'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() =>
                      updateLangState((prev) => ({ ...prev, activeLanguageId: id }))
                    }
                    className="flex items-center gap-2.5 px-3.5 py-2 text-left"
                  >
                    <span
                      className="flex h-7 w-7 items-center justify-center rounded-lg font-mono text-[11px] font-bold text-white shrink-0"
                      style={{ backgroundColor: t.accentHex }}
                    >
                      {t.shortCode}
                    </span>
                    <div>
                      <p className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-tight">
                        {t.name}{' '}
                        <span className="font-normal text-slate-500 dark:text-slate-400">
                          {t.nativeName}
                        </span>
                      </p>
                      <p className="font-mono text-[10px] text-slate-500 dark:text-slate-400 tabular-nums">
                        {doneCount}/{t.lessons.length} lessons
                      </p>
                    </div>
                  </button>
                  {langState.enrolledLanguages.length > 1 && (
                    <button
                      type="button"
                      onClick={() => handleRemoveLanguage(id)}
                      className="mr-1.5 rounded-md p-1 text-slate-400 opacity-60 hover:bg-slate-200 hover:text-rose-600 group-hover:opacity-100 dark:hover:bg-slate-800"
                      aria-label={`Remove ${t.name}`}
                      title={`Remove ${t.name}`}
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              );
            })}

            <button
              type="button"
              onClick={() => setCatalogOpen((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border-2 border-dashed border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-600 transition-colors hover:border-sky-400 hover:text-sky-600 dark:border-slate-700 dark:text-slate-300 dark:hover:border-sky-500"
            >
              <Plus className="h-4 w-4" />
              <span>Add Language</span>
            </button>
          </div>

          {/* Gamified HUD */}
          <div className="flex flex-wrap items-center gap-4 text-sm shrink-0">
            <div className="flex items-center gap-1.5" title="Daily Streak">
              <Flame className="h-4 w-4 text-amber-500" />
              <span className="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {streakCount}
              </span>
            </div>

            <div className="flex items-center gap-1.5" title={`${rank.label} Rank`}>
              <Zap className="h-4 w-4 text-sky-500" />
              <span className="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {langState.totalXp} XP
              </span>
            </div>

            <button
              type="button"
              onClick={langState.hearts < MAX_HEARTS ? handleRefillHearts : undefined}
              title={langState.hearts < MAX_HEARTS ? 'Click to refill hearts' : 'Hearts full'}
              className={`flex items-center gap-1.5 ${
                langState.hearts < MAX_HEARTS ? 'cursor-pointer hover:opacity-80' : 'cursor-default'
              }`}
            >
              <Heart className="h-4 w-4 fill-rose-500 text-rose-500" />
              <span className="font-mono font-bold text-slate-900 dark:text-slate-100 tabular-nums">
                {langState.hearts}/{MAX_HEARTS}
              </span>
            </button>
          </div>
        </div>

        {/* Add Speaking Language Catalog */}
        {catalogOpen && (
          <div className="mt-5 border-t border-slate-200 pt-5 dark:border-slate-800 space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Choose a speaking language ({LANGUAGE_TRACKS.length} available)
              </h3>
              <div className="flex items-center gap-3">
                <div className="relative flex-1 sm:w-56">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="Search Tamil, German..."
                    aria-label="Search speaking languages"
                    className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 focus:border-sky-500 focus:outline-2 focus:outline-sky-500/30 dark:border-slate-700 dark:bg-[#090D16] dark:text-slate-100"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setCatalogOpen(false)}
                  className="text-xs font-medium text-slate-500 hover:text-slate-800 dark:text-slate-400"
                >
                  Close
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {filteredCatalog.map((track) => {
                const enrolled = langState.enrolledLanguages.includes(track.id);
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => handleEnrollLanguage(track.id)}
                    className={`flex flex-col items-start rounded-xl border p-4 text-left transition-all ${
                      enrolled
                        ? 'border-sky-500/50 bg-sky-50/60 dark:bg-sky-500/10'
                        : 'border-slate-200 bg-slate-50/60 hover:border-sky-400 dark:border-slate-800 dark:bg-[#090D16] dark:hover:border-sky-500'
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className="flex h-8 w-8 items-center justify-center rounded-lg font-mono text-xs font-bold text-white"
                        style={{ backgroundColor: track.accentHex }}
                      >
                        {track.shortCode}
                      </span>
                      {enrolled && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-600 dark:text-sky-400">
                          <Check className="h-3.5 w-3.5" />
                          Added
                        </span>
                      )}
                    </div>
                    <p className="mt-3 font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                      {track.name}{' '}
                      <span className="font-normal text-slate-500 dark:text-slate-400">
                        · {track.nativeName}
                      </span>
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {track.tagline}
                    </p>
                    <span className="mt-2 font-mono text-[10px] text-slate-400">
                      {track.region}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </section>

      {/* Main Split: Winding Lesson Path / Phrasebook + Daily Goal Sidebar */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="rounded-xl border border-slate-200 bg-white p-6 dark:border-slate-800/90 dark:bg-[#101726] lg:col-span-8">
          <div className="flex flex-col gap-4 border-b border-slate-200 pb-5 dark:border-slate-800 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3.5">
              <span
                className="flex h-12 w-12 items-center justify-center rounded-xl font-mono text-base font-bold text-white shrink-0"
                style={{ backgroundColor: activeTrack.accentHex }}
              >
                {activeTrack.shortCode}
              </span>
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
                  {activeTrack.name}{' '}
                  <span className="font-normal text-slate-400 dark:text-slate-500">
                    {activeTrack.nativeName}
                  </span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">{activeTrack.region}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-800 dark:bg-[#090D16]">
                <button
                  type="button"
                  onClick={() => setHubTab('path')}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    hubTab === 'path'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-sky-600 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  Lesson Path
                </button>
                <button
                  type="button"
                  onClick={() => setHubTab('phrasebook')}
                  className={`inline-flex items-center gap-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    hubTab === 'phrasebook'
                      ? 'bg-white text-slate-900 shadow-xs dark:bg-sky-600 dark:text-white'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <BookOpen className="h-3 w-3" />
                  <span>Phrasebook</span>
                </button>
              </div>

              {!hasPassportSkill && completedInTrack > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    handleSyncLanguageToPassport(
                      activeTrack,
                      completedInTrack === activeTrack.lessons.length,
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-emerald-400 hover:text-emerald-700 dark:border-slate-700 dark:text-slate-200 whitespace-nowrap"
                >
                  <BadgeCheck className="h-3.5 w-3.5 text-emerald-500" />
                  Sync to Passport
                </button>
              )}
            </div>
          </div>

          {hubTab === 'phrasebook' ? (
            <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {activeTrack.phrasebook.map((phrase) => (
                <div
                  key={phrase.id}
                  className="flex flex-col justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-800 dark:bg-[#090D16]"
                >
                  <div>
                    <p className="text-[11px] font-medium text-sky-600 dark:text-sky-400">
                      {phrase.category}
                    </p>
                    <p className="mt-1.5 text-lg font-bold text-slate-900 dark:text-slate-50">
                      {phrase.native}
                    </p>
                    <p className="mt-0.5 text-xs italic text-slate-500 dark:text-slate-400">
                      {phrase.pronunciation}
                    </p>
                    <p className="mt-2 text-sm text-slate-700 dark:text-slate-300">
                      {phrase.english}
                    </p>
                  </div>
                  <div className="mt-3 flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => handleSpeak(phrase.native, false)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-500"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>Listen</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSpeak(phrase.native, true)}
                      className="inline-flex items-center rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-white dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                    >
                      Slow
                    </button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="mt-6 space-y-8">
              {units.map(([unitTitle, lessons]) => (
                <div key={unitTitle}>
                  <div className="mb-5 flex items-center gap-3">
                    <span className="font-mono text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                      {unitTitle}
                    </span>
                    <div className="h-px flex-1 bg-slate-200 dark:bg-slate-800" />
                  </div>

                  <div className="flex flex-col items-center space-y-4">
                    {lessons.map((lesson, idxInUnit) => {
                      const globalIdx = lessonIndexMap.get(lesson.id) ?? 0;
                      const done = Boolean(langState.completedLessons[lesson.id]);
                      const prevDone =
                        globalIdx === 0 ||
                        Boolean(
                          langState.completedLessons[activeTrack.lessons[globalIdx - 1].id],
                        );
                      const unlocked = done || prevDone;
                      const isCurrent = unlocked && !done;
                      const offsetClass =
                        idxInUnit % 3 === 1
                          ? 'sm:translate-x-12'
                          : idxInUnit % 3 === 2
                            ? 'sm:-translate-x-12'
                            : '';
                      const entry = langState.completedLessons[lesson.id];

                      return (
                        <button
                          key={lesson.id}
                          type="button"
                          disabled={!unlocked}
                          onClick={() => handleStartLesson(lesson)}
                          className={`group flex w-full max-w-md items-center gap-4 rounded-2xl border-2 p-4 text-left transition-all ${offsetClass} ${
                            done
                              ? 'border-emerald-500/40 bg-emerald-50/50 hover:border-emerald-500 dark:bg-emerald-950/20'
                              : isCurrent
                                ? 'border-sky-500 bg-sky-50/70 shadow-sm hover:-translate-y-0.5 dark:bg-sky-500/12'
                                : 'cursor-not-allowed border-slate-200 bg-slate-50/60 opacity-60 dark:border-slate-800 dark:bg-[#090D16]/70'
                          }`}
                        >
                          <div
                            className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white transition-transform ${
                              done
                                ? 'bg-emerald-500'
                                : isCurrent
                                  ? 'bg-sky-600 group-hover:scale-105'
                                  : 'bg-slate-400 dark:bg-slate-700'
                            }`}
                          >
                            {done ? (
                              <CheckCircle2 className="h-6 w-6" />
                            ) : isCurrent ? (
                              <Play className="h-5 w-5 fill-white ml-0.5" />
                            ) : (
                              <Lock className="h-5 w-5" />
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <p className="font-display text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                                {lesson.title}
                              </p>
                              <span className="font-mono text-[11px] font-semibold text-amber-600 dark:text-amber-400 shrink-0 tabular-nums">
                                +{lesson.xpReward} XP
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                              {done && entry
                                ? `Completed · Best ${entry.bestAccuracy}% · Tap to practice`
                                : isCurrent
                                  ? `${lesson.subtitle} · ${lesson.exercises.length} steps`
                                  : 'Complete the previous lesson to unlock'}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Daily Goal & Rank Sidebar */}
        <aside className="space-y-4 lg:col-span-4">
          <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/90 dark:bg-[#101726]">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Daily XP Goal
              </h3>
              <span className="font-mono text-xs font-semibold text-sky-600 dark:text-sky-400 tabular-nums">
                {todayXp} / {langState.dailyGoalXp} XP
              </span>
            </div>
            <div className="mt-3 h-3 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
              <div
                className="h-full rounded-full bg-amber-500 transition-all duration-300"
                style={{ width: `${dailyGoalPct}%` }}
              />
            </div>
            <p className="mt-2.5 text-xs text-slate-500 dark:text-slate-400">
              {todayXp >= langState.dailyGoalXp
                ? 'Daily goal crushed! Extra XP boosts your rank.'
                : `${langState.dailyGoalXp - todayXp} XP left to hit today’s goal.`}
            </p>
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-5 dark:border-slate-800/90 dark:bg-[#101726]">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-sky-500" />
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Learner Rank
              </h3>
            </div>
            <p className="mt-2 font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
              {rank.label}
            </p>
            <p className="mt-1 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {langState.totalXp} XP total · Next tier at {rank.nextAt} XP
            </p>
            <div className="mt-4 space-y-2 border-t border-slate-200 pt-4 text-xs dark:border-slate-800">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Active languages</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {langState.enrolledLanguages.length} / {LANGUAGE_TRACKS.length}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">{activeTrack.name} progress</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {trackPct}%
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Total lessons done</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-slate-100 tabular-nums">
                  {Object.keys(langState.completedLessons).length}
                </span>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
};
