export type PageId =
  | 'dash'
  | 'proof'
  | 'pass'
  | 'gap'
  | 'car'
  | 'road'
  | 'code'
  | 'proj'
  | 'prof'
  | 'set';

export type CareerId = 'fe' | 'be' | 'fs' | 'py' | 'da' | 'ml' | 'cy' | 'cl' | 'ux';

export type SkillCategory = 'Technical' | 'Soft';

export type SkillLevel = 1 | 2 | 3 | 4;

export type GapStatus = 'G' | 'Y' | 'R';

export type AnalysisMode = 'gemini' | 'rule';

export interface Skill {
  id: string;
  name: string;
  cat: SkillCategory;
  level: SkillLevel;
  desc: string;
  ev: string;
  date: string;
}

export interface Project {
  id: string;
  name: string;
  desc: string;
  url?: string;
  skills?: string[];
  date?: string;
}

export interface Profile {
  name: string;
  edu: string;
  goal: CareerId;
  interests: string;
  exp: string;
  summary: string;
}

export interface SkillProofForm {
  edu: string;
  course: string;
  interests: string;
  projects: string;
  exp: string;
  langs: string;
  tools: string;
  certs: string;
  ach: string;
  self: string;
  goal: string;
}

export interface AnalysisItem {
  name: string;
  cat: SkillCategory;
  level: SkillLevel;
  conf: number;
  ev: string;
}

export interface AnalysisResult {
  source: AnalysisMode;
  summary?: string;
  recommendations?: string[];
  items: AnalysisItem[];
  ts: string;
}

export interface StudyPlan {
  whyItMatters: string;
  steps: string[];
  practiceTask: string;
  miniProject: string;
}

export type InterviewDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export interface InterviewEvaluation {
  score: number;
  verdict: string;
  strengths: string[];
  improvements: string[];
  modelAnswer: string;
}

export interface InterviewQuestion {
  id: string;
  question: string;
  category: 'Technical' | 'Scenario' | 'Behavioral';
  difficulty: InterviewDifficulty;
  skill: string;
  hint: string;
  sampleOutline: string;
  userAnswer?: string;
  evaluation?: InterviewEvaluation;
}

export interface InterviewSession {
  id: string;
  career: CareerId;
  careerTitle: string;
  difficulty: InterviewDifficulty;
  focusSkill: string;
  questions: InterviewQuestion[];
  completedCount: number;
  averageScore: number;
  date: string;
}

export interface AppState {
  v: number;
  p: Profile;
  skills: Skill[];
  projects: Project[];
  certs: string[];
  ach: string[];
  form: SkillProofForm;
  analysis: AnalysisResult | null;
  done: Record<string, number>;
  career: CareerId;
  log: string[];
  studyPlans: Record<string, StudyPlan>;
  interviews: InterviewSession[];
  analysisMode: AnalysisMode;
}

export interface CareerDefinition {
  id: CareerId;
  title: string;
  tagline: string;
  requiredSkills: string[];
  keywords: string[];
}

export interface GapRow {
  skill: string;
  level: number;
  status: GapStatus;
}

export interface CodingActivityDay {
  date: string;
  count: number;
}

export interface LeetCodeStats {
  username: string;
  totalSolved: number | null;
  easySolved: number | null;
  mediumSolved: number | null;
  hardSolved: number | null;
  contestRating: number | null;
  maxContestRating: number | null;
  contestsAttended: number | null;
  streak: number | null;
  totalActiveDays: number | null;
  ranking: number | null;
  recentActivity: CodingActivityDay[];
  profileUrl: string;
  fetchedAt: string;
}

export interface CodeChefStats {
  username: string;
  totalSolved: number | null;
  currentRating: number | null;
  highestRating: number | null;
  stars: string | null;
  contestsParticipated: number | null;
  globalRank: number | null;
  countryRank: number | null;
  profileUrl: string;
  fetchedAt: string;
}

export interface CodingHistoryPoint {
  id: string;
  date: string;
  totalSolved: number;
  leetcodeSolved: number;
  codechefSolved: number;
  leetcodeRating: number | null;
  codechefRating: number | null;
}

export interface CodingProgressState {
  leetcodeUsername: string;
  codechefUsername: string;
  leetcode: LeetCodeStats | null;
  codechef: CodeChefStats | null;
  lastUpdated: string | null;
  history: CodingHistoryPoint[];
}
