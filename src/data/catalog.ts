import type {
  AnalysisItem,
  AppState,
  CareerDefinition,
  CareerId,
  GapRow,
  Skill,
  SkillCategory,
  SkillLevel,
  SkillProofForm,
} from '../types';

export const STORAGE_KEY = 'skillbridge_v2';
export const LEGACY_STORAGE_KEY = 'skillbridge_v1';

export const LEVEL_LABELS: Record<SkillLevel, string> = {
  1: 'Beginner',
  2: 'Intermediate',
  3: 'Advanced',
  4: 'Expert',
};

export const LEVEL_OPTIONS: SkillLevel[] = [1, 2, 3, 4];

export const SKILL_DICTIONARY: Array<[string, SkillCategory, string[]]> = [
  ['Python', 'Technical', ['python']],
  ['Java', 'Technical', ['java']],
  ['JavaScript', 'Technical', ['javascript', 'js', 'typescript']],
  ['HTML', 'Technical', ['html']],
  ['CSS', 'Technical', ['css', 'tailwind', 'bootstrap']],
  ['React', 'Technical', ['react', 'next.js']],
  ['Node.js', 'Technical', ['node', 'nodejs', 'express']],
  ['SQL', 'Technical', ['sql', 'mysql', 'postgres', 'database', 'dbms']],
  ['Git', 'Technical', ['git', 'github']],
  ['APIs', 'Technical', ['api', 'rest']],
  ['Data Analysis', 'Technical', ['data analysis', 'pandas', 'analytics', 'statistics', 'power bi', 'tableau']],
  ['Excel', 'Technical', ['excel', 'spreadsheet']],
  ['Machine Learning', 'Technical', ['machine learning', 'ml', 'tensorflow', 'deep learning', 'ai model']],
  ['Networking', 'Technical', ['network', 'tcp', 'cisco']],
  ['Cybersecurity', 'Technical', ['security', 'cyber', 'ethical hacking', 'encryption']],
  ['Cloud', 'Technical', ['cloud', 'aws', 'azure', 'gcp', 'firebase']],
  ['Docker', 'Technical', ['docker', 'kubernetes', 'devops']],
  ['Linux', 'Technical', ['linux', 'ubuntu', 'bash', 'shell']],
  ['UI Design', 'Technical', ['figma', 'ui', 'ux', 'wireframe', 'design']],
  ['C++', 'Technical', ['c++']],
  ['Communication', 'Soft', ['communication', 'presentation', 'public speaking', 'debate', 'writing']],
  ['Teamwork', 'Soft', ['team', 'group project', 'collaborat', 'volunteer']],
  ['Leadership', 'Soft', ['lead', 'captain', 'organized', 'organised', 'coordinator']],
  ['Problem Solving', 'Soft', ['problem solving', 'hackathon', 'coding contest', 'puzzle', 'algorithm']],
  ['Time Management', 'Soft', ['time management', 'deadline', 'planning']],
  ['Creativity', 'Soft', ['creative', 'art', 'drawing', 'music', 'content']],
];

export const CAREERS: Record<CareerId, CareerDefinition> = {
  fe: {
    id: 'fe',
    title: 'Frontend Developer',
    tagline: 'Builds accessible, responsive web interfaces and interactive user journeys.',
    requiredSkills: ['HTML', 'CSS', 'JavaScript', 'React', 'Git', 'UI Design', 'APIs'],
    keywords: ['frontend', 'web', 'design', 'apps', 'ui'],
  },
  be: {
    id: 'be',
    title: 'Backend Developer',
    tagline: 'Designs server logic, APIs, databases, and reliable service architecture.',
    requiredSkills: ['SQL', 'Node.js', 'APIs', 'Git', 'Linux', 'Problem Solving'],
    keywords: ['server', 'database', 'backend', 'api'],
  },
  fs: {
    id: 'fs',
    title: 'Full Stack Developer',
    tagline: 'Delivers end-to-end web applications across interface, API, and data layers.',
    requiredSkills: ['HTML', 'CSS', 'JavaScript', 'React', 'Node.js', 'SQL', 'Git', 'APIs'],
    keywords: ['web', 'apps', 'full stack', 'websites'],
  },
  py: {
    id: 'py',
    title: 'Python Developer',
    tagline: 'Creates backend services, automation scripts, and data-driven software in Python.',
    requiredSkills: ['Python', 'SQL', 'APIs', 'Git', 'Linux', 'Problem Solving'],
    keywords: ['python', 'automation', 'scripting'],
  },
  da: {
    id: 'da',
    title: 'Data Analyst',
    tagline: 'Transforms raw datasets into clear insights, reports, and business decisions.',
    requiredSkills: ['Excel', 'SQL', 'Python', 'Data Analysis', 'Communication', 'Problem Solving'],
    keywords: ['data', 'charts', 'analytics', 'statistics'],
  },
  ml: {
    id: 'ml',
    title: 'AI/ML Engineer',
    tagline: 'Trains, evaluates, and deploys machine learning models into real applications.',
    requiredSkills: ['Python', 'Machine Learning', 'Data Analysis', 'SQL', 'Git', 'Problem Solving'],
    keywords: ['ai', 'ml', 'robots', 'models'],
  },
  cy: {
    id: 'cy',
    title: 'Cybersecurity Analyst',
    tagline: 'Protects networks, software, and user privacy against emerging threats.',
    requiredSkills: ['Networking', 'Cybersecurity', 'Linux', 'Python', 'Problem Solving', 'Communication'],
    keywords: ['security', 'hacking', 'privacy', 'cyber'],
  },
  cl: {
    id: 'cl',
    title: 'Cloud Engineer',
    tagline: 'Automates cloud infrastructure, containers, and resilient deployment pipelines.',
    requiredSkills: ['Cloud', 'Linux', 'Networking', 'Docker', 'Git', 'Python'],
    keywords: ['cloud', 'servers', 'devops'],
  },
  ux: {
    id: 'ux',
    title: 'UI/UX Designer',
    tagline: 'Crafts intuitive product flows, wireframes, and clear visual design systems.',
    requiredSkills: ['UI Design', 'Creativity', 'HTML', 'CSS', 'Communication', 'Teamwork'],
    keywords: ['design', 'art', 'creative', 'user experience', 'figma'],
  },
};

export const CAREER_LIST: CareerDefinition[] = Object.values(CAREERS);

export const LEARNING_RESOURCES: Record<string, { label: string; url: string }> = {
  Python: { label: 'Python Official Tutorial', url: 'https://docs.python.org/3/tutorial/' },
  HTML: { label: 'MDN Web Development Guide', url: 'https://developer.mozilla.org/en-US/docs/Learn' },
  CSS: { label: 'MDN CSS Foundations', url: 'https://developer.mozilla.org/en-US/docs/Learn' },
  JavaScript: { label: 'MDN JavaScript Guide', url: 'https://developer.mozilla.org/en-US/docs/Learn' },
  React: { label: 'React Official Learn Guide', url: 'https://react.dev/learn' },
  'Node.js': { label: 'Node.js Learn Docs', url: 'https://nodejs.org/en/learn' },
  SQL: { label: 'SQLBolt Interactive Lessons', url: 'https://sqlbolt.com' },
  Git: { label: 'Pro Git Book (Free)', url: 'https://git-scm.com/book' },
  APIs: { label: 'MDN HTTP & APIs Overview', url: 'https://developer.mozilla.org/en-US/docs/Web/API' },
  Linux: { label: 'Linux Journey', url: 'https://linuxjourney.com' },
  'Machine Learning': { label: 'Kaggle Learn Courses', url: 'https://www.kaggle.com/learn' },
  'Data Analysis': { label: 'Kaggle Data Analysis Track', url: 'https://www.kaggle.com/learn' },
  Docker: { label: 'Docker Get Started Guide', url: 'https://docs.docker.com/get-started/' },
  Cloud: { label: 'freeCodeCamp Cloud Tutorials', url: 'https://www.freecodecamp.org' },
  'UI Design': { label: 'Figma Help & Learn', url: 'https://help.figma.com/hc/en-us' },
};

export function createId(): string {
  return Math.random().toString(36).slice(2, 10);
}

export function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function createDemoState(): AppState {
  const d = todayIso();
  return {
    v: 2,
    p: {
      name: 'Alex Student',
      edu: 'Computer Science Student',
      goal: 'fs',
      interests: 'web apps, building websites, teamwork',
      exp: 'Helped classmates with coding labs and peer reviews',
      summary: 'Curious CS student focused on building practical web and Python projects.',
    },
    skills: [
      { id: createId(), name: 'Python', cat: 'Technical', level: 2, desc: 'Scripting and CLI utilities', ev: 'Built a command-line calculator', date: d },
      { id: createId(), name: 'HTML', cat: 'Technical', level: 2, desc: 'Semantic page markup', ev: 'Student portfolio website', date: d },
      { id: createId(), name: 'CSS', cat: 'Technical', level: 2, desc: 'Responsive layouts and styling', ev: 'Student portfolio website styling', date: d },
      { id: createId(), name: 'Java', cat: 'Technical', level: 1, desc: 'Object-oriented fundamentals', ev: 'College coursework', date: d },
      { id: createId(), name: 'Communication', cat: 'Soft', level: 2, desc: 'Technical explanations and speaking', ev: 'Class project presentations', date: d },
    ],
    projects: [
      {
        id: createId(),
        name: 'Student Portfolio Website',
        desc: 'Personal responsive site built with semantic HTML and CSS.',
        skills: ['HTML', 'CSS'],
        date: d,
      },
      {
        id: createId(),
        name: 'Python Calculator',
        desc: 'Command-line calculator supporting chained arithmetic in Python.',
        skills: ['Python'],
        date: d,
      },
    ],
    certs: [],
    ach: ['Won class coding quiz'],
    form: {
      edu: 'Computer Science Student',
      course: 'BSc Computer Science',
      interests: 'web apps, building websites',
      projects: 'Student Portfolio Website (HTML, CSS, JavaScript basics); Python Calculator',
      exp: 'Helped classmates in group coding labs',
      langs: 'Python, Java, HTML, CSS',
      tools: 'VS Code, GitHub',
      certs: '',
      ach: 'Won class coding quiz',
      self: 'Communication, teamwork',
      goal: 'Full Stack Developer',
    },
    analysis: null,
    done: {},
    career: 'fs',
    log: [`Demo profile loaded · ${d}`],
    studyPlans: {},
    interviews: [],
    analysisMode: 'gemini',
  };
}

export function createEmptyState(): AppState {
  return {
    v: 2,
    p: {
      name: 'New Learner',
      edu: '',
      goal: 'fs',
      interests: '',
      exp: '',
      summary: '',
    },
    skills: [],
    projects: [],
    certs: [],
    ach: [],
    form: {
      edu: '',
      course: '',
      interests: '',
      projects: '',
      exp: '',
      langs: '',
      tools: '',
      certs: '',
      ach: '',
      self: '',
      goal: 'Full Stack Developer',
    },
    analysis: null,
    done: {},
    career: 'fs',
    log: [`Started fresh workspace · ${todayIso()}`],
    studyPlans: {},
    interviews: [],
    analysisMode: 'gemini',
  };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return createDemoState();
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const base = createDemoState();
    const validCareer = parsed.career && parsed.career in CAREERS ? parsed.career : 'fs';
    return {
      v: 2,
      p: { ...base.p, ...(parsed.p || {}), goal: parsed.p?.goal && parsed.p.goal in CAREERS ? parsed.p.goal : validCareer },
      skills: Array.isArray(parsed.skills) ? parsed.skills : [],
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      certs: Array.isArray(parsed.certs) ? parsed.certs : [],
      ach: Array.isArray(parsed.ach) ? parsed.ach : [],
      form: { ...base.form, ...(parsed.form || {}) },
      analysis: parsed.analysis && Array.isArray(parsed.analysis.items)
        ? {
            source: parsed.analysis.source === 'gemini' ? 'gemini' : 'rule',
            summary: parsed.analysis.summary,
            recommendations: parsed.analysis.recommendations,
            items: parsed.analysis.items,
            ts: parsed.analysis.ts || todayIso(),
          }
        : null,
      done: parsed.done && typeof parsed.done === 'object' ? parsed.done : {},
      career: validCareer,
      log: Array.isArray(parsed.log) ? parsed.log.slice(0, 12) : [],
      studyPlans: parsed.studyPlans && typeof parsed.studyPlans === 'object' ? parsed.studyPlans : {},
      interviews: Array.isArray(parsed.interviews) ? parsed.interviews : [],
      analysisMode: parsed.analysisMode === 'rule' ? 'rule' : 'gemini',
    };
  } catch {
    return createDemoState();
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function findSkill(skills: Skill[], name: string): Skill | undefined {
  const target = name.trim().toLowerCase();
  return skills.find((s) => s.name.trim().toLowerCase() === target);
}

export function computeReadiness(skills: Skill[], careerId: CareerId): { rows: GapRow[]; pct: number } {
  const career = CAREERS[careerId];
  const rows: GapRow[] = career.requiredSkills.map((skillName) => {
    const match = findSkill(skills, skillName);
    const level = match ? match.level : 0;
    const status = !match ? 'R' : match.level >= 2 ? 'G' : 'Y';
    return { skill: skillName, level, status };
  });
  const score = rows.reduce((acc, r) => acc + (r.status === 'G' ? 1 : r.status === 'Y' ? 0.5 : 0), 0);
  const pct = rows.length ? Math.round((score / rows.length) * 100) : 0;
  return { rows, pct };
}

export function computeRoadmapProgress(done: Record<string, number>, careerId: CareerId): {
  done: number;
  total: number;
  pct: number;
} {
  const all = CAREERS[careerId].requiredSkills;
  const completed = all.filter((skill) => Boolean(done[`${careerId}:${skill}`])).length;
  return {
    done: completed,
    total: all.length,
    pct: all.length ? Math.round((completed / all.length) * 100) : 0,
  };
}

export function getSkillCategory(name: string): SkillCategory {
  const match = SKILL_DICTIONARY.find(([n]) => n.toLowerCase() === name.trim().toLowerCase());
  return match ? match[1] : 'Technical';
}

const FIELD_LABELS: Record<keyof SkillProofForm, string> = {
  edu: 'Education',
  course: 'Course',
  interests: 'Interests',
  projects: 'Projects',
  exp: 'Experience',
  langs: 'Languages',
  tools: 'Tools',
  certs: 'Certificates',
  ach: 'Achievements',
  self: 'Self-reported skills',
  goal: 'Career goal',
};

export function runRuleBasedAnalysis(form: SkillProofForm): AnalysisItem[] {
  const textByField: Record<string, string> = {};
  (Object.keys(FIELD_LABELS) as Array<keyof SkillProofForm>).forEach((k) => {
    textByField[k] = ` ${String(form[k] ?? '').toLowerCase()} `;
  });

  const out: AnalysisItem[] = [];
  SKILL_DICTIONARY.forEach(([name, cat, keys]) => {
    const matchedFields = (Object.keys(FIELD_LABELS) as Array<keyof SkillProofForm>).filter((field) => {
      const hay = textByField[field];
      if (!hay.trim()) return false;
      return keys.some((keyword) => {
        const escaped = keyword.replace(/[.+*?^${}()|[\]\\]/g, '\\$&');
        return new RegExp(`(^|[^a-z0-9+#])${escaped}($|[^a-z0-9+#])`).test(hay);
      });
    });
    if (!matchedFields.length) return;
    const hasStrongEvidence = matchedFields.some((k) => k === 'projects' || k === 'exp' || k === 'certs' || k === 'ach');
    const level: SkillLevel = hasStrongEvidence ? (matchedFields.length >= 3 ? 3 : 2) : 1;
    const conf = Math.min(90, 35 + 15 * matchedFields.length + (hasStrongEvidence ? 10 : 0));
    out.push({
      name,
      cat,
      level,
      conf,
      ev: `Mentioned in: ${matchedFields.map((f) => FIELD_LABELS[f]).join(', ')}`,
    });
  });

  return out;
}

export function safeExternalUrl(url: string | undefined): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}
