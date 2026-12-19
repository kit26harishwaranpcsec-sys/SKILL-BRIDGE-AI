import type { CareerId } from '../types';

export type ProblemLanguage = 'javascript' | 'sql' | 'html' | 'python';

export type ProblemDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export interface ProblemTestCase {
  id: string;
  label: string;
  /** Arguments passed to the entry function for JavaScript runtime execution */
  args?: unknown[];
  /** Expected return value for JavaScript runtime execution */
  expected?: unknown;
  /** Regex / substring rule for declarative validators (SQL, HTML, Python) */
  pattern?: string;
  /** Case sensitivity flag for regex patterns (defaults to case-insensitive) */
  caseSensitive?: boolean;
  /** Optional explanation shown when a test fails */
  hint?: string;
}

export interface WorkingProblem {
  id: string;
  title: string;
  difficulty: ProblemDifficulty;
  language: ProblemLanguage;
  /** Function name invoked when executing JavaScript test cases */
  entryFunction?: string;
  prompt: string;
  starterCode: string;
  hints: string[];
  testCases: ProblemTestCase[];
  sampleSolution: string;
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface RoadmapStage {
  id: string;
  careerId: CareerId;
  skill: string;
  title: string;
  overview: string;
  durationMinutes: number;
  objectives: string[];
  resourceLabel: string;
  resourceUrl: string;
  problem: WorkingProblem;
  quiz: QuizQuestion[];
}

export interface StageProgress {
  stageId: string;
  skill: string;
  problemPassed: boolean;
  quizPassed: boolean;
  bestQuizScore: number;
  codeDraft: string;
  attempts: number;
  completedAt?: string;
  updatedAt: string;
}

export interface StreakState {
  currentStreak: number;
  longestStreak: number;
  totalActiveDays: number;
  activeDates: string[];
  lastActiveDate: string | null;
}

export interface CertificateRecord {
  id: string;
  certificateCode: string;
  careerId: CareerId;
  careerTitle: string;
  learnerName: string;
  issuedAt: string;
  completedStages: number;
  totalStages: number;
  averageQuizScore: number;
}

export interface RoadmapStudioState {
  version: number;
  userId: string;
  stages: Record<string, StageProgress>;
  streak: StreakState;
  certificates: Record<string, CertificateRecord>;
}

export interface TestCaseResult {
  id: string;
  label: string;
  passed: boolean;
  expected: string;
  actual: string;
  error?: string;
}

export interface CodeRunResult {
  passed: boolean;
  passedCount: number;
  totalCount: number;
  results: TestCaseResult[];
  logs: string[];
  error?: string;
  durationMs: number;
}

export const QUIZ_PASS_THRESHOLD = 70;
export const ROADMAP_STUDIO_VERSION = 1;
