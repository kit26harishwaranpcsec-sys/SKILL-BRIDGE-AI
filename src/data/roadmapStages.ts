import { CAREERS, LEARNING_RESOURCES } from './catalog';
import type { CareerId } from '../types';
import type { QuizQuestion, RoadmapStage, WorkingProblem } from '../types/roadmap';
import { buildStageKey } from '../utils/storage';

interface SkillStageBlueprint {
  title: string;
  overview: string;
  durationMinutes: number;
  objectives: string[];
  problem: WorkingProblem;
  quiz: QuizQuestion[];
}

const SKILL_BLUEPRINTS: Record<string, SkillStageBlueprint> = {
  HTML: {
    title: 'Semantic Document Structure',
    overview: 'Build accessible, well-structured HTML markup that screen readers, search engines, and browsers interpret cleanly.',
    durationMinutes: 25,
    objectives: [
      'Use semantic landmarks (<header>, <main>, <article>, <footer>)',
      'Connect form labels explicitly with matching id/for attributes',
      'Provide descriptive alt text for meaningful imagery',
    ],
    problem: {
      id: 'prob-html',
      title: 'Accessible Profile Card Markup',
      difficulty: 'Beginner',
      language: 'html',
      prompt:
        'Write semantic HTML for a learner profile card containing a <main> wrapper, an <article>, a level-1 heading <h1>, an <img> with a non-empty alt attribute, and a labeled email link using <a href="mailto:...">. ',
      starterCode: `<main>\n  <article>\n    <!-- Add an h1, an img with alt text, and a mailto link -->\n    \n  </article>\n</main>`,
      hints: [
        'Use <img src="avatar.png" alt="Portrait of learner"> so assistive tech announces the image.',
        'Include a single <h1> inside the card for the learner name.',
        'Add an anchor tag whose href starts with mailto:.',
      ],
      testCases: [
        { id: 'h1', label: 'Contains <main> and <article> landmarks', pattern: '<main[\\s\\S]*?<article[\\s\\S]*?</article>[\\s\\S]*?</main>', hint: 'Wrap <article> inside <main>' },
        { id: 'h2', label: 'Includes an <h1> heading', pattern: '<h1[^>]*>[^<]+</h1>', hint: 'Add <h1>Your Name</h1>' },
        { id: 'h3', label: 'Image includes non-empty alt text', pattern: '<img[^>]*alt\\s*=\\s*["\'][^"\']+["\'][^>]*>', hint: 'Include alt="description" on <img>' },
        { id: 'h4', label: 'Includes a mailto contact link', pattern: '<a[^>]*href\\s*=\\s*["\']mailto:[^"\']+["\'][^>]*>[^<]+</a>', hint: 'Add <a href="mailto:name@example.com">Email</a>' },
      ],
      sampleSolution: `<main>\n  <article>\n    <img src="avatar.png" alt="Learner headshot" />\n    <h1>Alex Student</h1>\n    <p>Frontend learner building accessible web interfaces.</p>\n    <a href="mailto:alex@example.com">Contact Alex</a>\n  </article>\n</main>`,
    },
    quiz: [
      {
        id: 'html-q1',
        prompt: 'Which element best represents the dominant, unique content of the document body?',
        options: ['<section>', '<main>', '<div class="content">', '<aside>'],
        correctIndex: 1,
        explanation: '<main> identifies the primary content landmark so screen reader users can skip directly past navigation.',
      },
      {
        id: 'html-q2',
        prompt: 'Why should decorative images use an empty alt attribute (alt="")?',
        options: [
          'It speeds up image compression in the browser',
          'It tells screen readers to skip announcing the image',
          'It prevents CSS borders from rendering',
          'It improves JPEG caching headers',
        ],
        correctIndex: 1,
        explanation: 'An empty alt="" signals that the image adds no informational value and should be ignored by assistive tech.',
      },
      {
        id: 'html-q3',
        prompt: 'Which attribute pairs a <label> element with a specific <input>?',
        options: ['name', 'data-input', 'for (matching the input id)', 'aria-link'],
        correctIndex: 2,
        explanation: 'Matching <label for="email"> with <input id="email"> enlarges the click target and exposes the label programmatically.',
      },
    ],
  },

  CSS: {
    title: 'Responsive Layout & Visual Systems',
    overview: 'Master fluid spacing, Flexbox/Grid composition, and utility logic that adapts seamlessly across mobile and desktop.',
    durationMinutes: 25,
    objectives: [
      'Convert raw pixel measurements into responsive rem units',
      'Balance Flex vs Grid decisions for 1D and 2D layouts',
      'Maintain readable contrast ratios and focus indicators',
    ],
    problem: {
      id: 'prob-css',
      title: 'Responsive Spacing Scale Calculator',
      difficulty: 'Beginner',
      language: 'javascript',
      entryFunction: 'pxToRem',
      prompt:
        'Implement pxToRem(px, base = 16) that converts a pixel value into a rem string rounded to at most 3 decimal places (without trailing zeroes). Example: pxToRem(24) => "1.5rem", pxToRem(16) => "1rem", pxToRem(14, 16) => "0.875rem".',
      starterCode: `function pxToRem(px, base = 16) {\n  // Return a string like "1.5rem"\n  \n}`,
      hints: [
        'Divide px by base and round using Number((px / base).toFixed(3)).',
        'Convert the rounded number to string and append "rem".',
      ],
      testCases: [
        { id: 'c1', label: '16px at default base 16', args: [16], expected: '1rem' },
        { id: 'c2', label: '24px at default base 16', args: [24], expected: '1.5rem' },
        { id: 'c3', label: '14px at base 16', args: [14, 16], expected: '0.875rem' },
        { id: 'c4', label: '20px at base 20', args: [20, 20], expected: '1rem' },
      ],
      sampleSolution: `function pxToRem(px, base = 16) {\n  const val = Number((px / base).toFixed(3));\n  return val + 'rem';\n}`,
    },
    quiz: [
      {
        id: 'css-q1',
        prompt: 'When is CSS Grid usually a better fit than Flexbox?',
        options: [
          'Aligning links inside a single horizontal navbar',
          'Defining simultaneous row and column tracks for a dashboard layout',
          'Centering an icon inside a button',
          'Wrapping small tags inline',
        ],
        correctIndex: 1,
        explanation: 'Grid excels at two-dimensional layouts where both rows and columns must line up independently.',
      },
      {
        id: 'css-q2',
        prompt: 'Which CSS unit scales relative to the root <html> font size?',
        options: ['em', 'rem', 'vw', 'pt'],
        correctIndex: 1,
        explanation: 'rem ("root em") is anchored to the root element font size, preventing compounding drift across nested components.',
      },
      {
        id: 'css-q3',
        prompt: 'What is the WCAG AA minimum contrast ratio for normal body text?',
        options: ['2.5:1', '3.0:1', '4.5:1', '7.0:1'],
        correctIndex: 2,
        explanation: 'WCAG AA requires at least 4.5:1 contrast for normal-sized text and 3:1 for large display text.',
      },
    ],
  },

  JavaScript: {
    title: 'Core Logic & Data Transformation',
    overview: 'Write clean, predictable JavaScript functions using array methods, immutability, and edge-case handling.',
    durationMinutes: 30,
    objectives: [
      'Normalize and aggregate arrays without mutating inputs',
      'Use strict equality and guard against empty inputs',
      'Reason about closures, scope, and async promises',
    ],
    problem: {
      id: 'prob-js',
      title: 'Unique Normalized Skill List',
      difficulty: 'Beginner',
      language: 'javascript',
      entryFunction: 'uniqueSkills',
      prompt:
        'Implement uniqueSkills(list) that accepts an array of raw skill strings (with possible whitespace and duplicate casing) and returns a deduplicated array preserving the first trimmed occurrence order. Ignore empty/whitespace-only entries.',
      starterCode: `function uniqueSkills(list) {\n  // Deduplicate case-insensitively while preserving order\n  \n}`,
      hints: [
        'Use a Set to track lowercased skill keys you have already seen.',
        'Trim each string first and skip strings where trimmed.length === 0.',
      ],
      testCases: [
        { id: 'j1', label: 'Removes duplicate casing', args: [['React', 'react', ' CSS ', 'css', 'Git']], expected: ['React', 'CSS', 'Git'] },
        { id: 'j2', label: 'Ignores blank entries', args: [['  ', 'SQL', '', 'sql']], expected: ['SQL'] },
        { id: 'j3', label: 'Handles empty array', args: [[]], expected: [] },
      ],
      sampleSolution: `function uniqueSkills(list) {\n  const seen = new Set();\n  const out = [];\n  for (const raw of list) {\n    const clean = String(raw).trim();\n    const key = clean.toLowerCase();\n    if (clean && !seen.has(key)) {\n      seen.add(key);\n      out.push(clean);\n    }\n  }\n  return out;\n}`,
    },
    quiz: [
      {
        id: 'js-q1',
        prompt: 'Which array method returns a NEW array with transformed items without mutating the original?',
        options: ['forEach()', 'map()', 'splice()', 'sort()'],
        correctIndex: 1,
        explanation: 'map() returns a new array of the same length containing the callback results and leaves the source untouched.',
      },
      {
        id: 'js-q2',
        prompt: 'What does `const` guarantee in JavaScript?',
        options: [
          'The object contents are deeply frozen',
          'The variable binding cannot be reassigned',
          'The variable is hoisted with undefined',
          'The value is stored in read-only memory',
        ],
        correctIndex: 1,
        explanation: 'const prevents reassigning the binding, though properties of an object or elements of an array can still be mutated.',
      },
      {
        id: 'js-q3',
        prompt: 'What happens when you await a rejected Promise outside a try/catch block?',
        options: [
          'It silently returns null',
          'It retries the Promise once automatically',
          'It throws the rejection reason inside the async function',
          'It resolves to undefined',
        ],
        correctIndex: 2,
        explanation: 'An awaited rejection behaves like a thrown exception inside the async function and propagates to the caller’s catch handler.',
      },
    ],
  },

  React: {
    title: 'Component State & Declarative UI',
    overview: 'Model UI as pure functions of state, derive filtered data cleanly, and avoid unnecessary effects.',
    durationMinutes: 30,
    objectives: [
      'Filter and sort derived lists using pure selector logic',
      'Choose stable React keys for dynamic collections',
      'Keep state updates immutable and minimal',
    ],
    problem: {
      id: 'prob-react',
      title: 'Filter & Sort Skill Table Selector',
      difficulty: 'Intermediate',
      language: 'javascript',
      entryFunction: 'selectVisibleSkills',
      prompt:
        'Implement selectVisibleSkills(skills, query, category) that mimics a React useMemo selector. Filter by category ("All" keeps every item), match query case-insensitively against skill.name, and return items sorted by level descending then name ascending (without mutating skills).',
      starterCode: `function selectVisibleSkills(skills, query = '', category = 'All') {\n  // Return filtered and sorted copy of skills\n  \n}`,
      hints: [
        'Start with skills.filter(...) so the input array is never mutated.',
        'Sort with b.level - a.level || a.name.localeCompare(b.name).',
      ],
      testCases: [
        {
          id: 'r1',
          label: 'Filters by category and sorts by level',
          args: [
            [
              { name: 'CSS', cat: 'Technical', level: 2 },
              { name: 'React', cat: 'Technical', level: 3 },
              { name: 'Teamwork', cat: 'Soft', level: 4 },
            ],
            '',
            'Technical',
          ],
          expected: [
            { name: 'React', cat: 'Technical', level: 3 },
            { name: 'CSS', cat: 'Technical', level: 2 },
          ],
        },
        {
          id: 'r2',
          label: 'Matches query case-insensitively',
          args: [
            [
              { name: 'JavaScript', cat: 'Technical', level: 2 },
              { name: 'Java', cat: 'Technical', level: 3 },
            ],
            'script',
            'All',
          ],
          expected: [{ name: 'JavaScript', cat: 'Technical', level: 2 }],
        },
      ],
      sampleSolution: `function selectVisibleSkills(skills, query = '', category = 'All') {\n  const q = query.trim().toLowerCase();\n  return skills\n    .filter((s) => category === 'All' || s.cat === category)\n    .filter((s) => !q || s.name.toLowerCase().includes(q))\n    .sort((a, b) => b.level - a.level || a.name.localeCompare(b.name));\n}`,
    },
    quiz: [
      {
        id: 'react-q1',
        prompt: 'Why should you avoid array indexes as React keys for reorderable lists?',
        options: [
          'Indexes cause TypeScript compilation errors',
          'Reordering can mix up component state and DOM nodes tied to each item',
          'Indexes prevent CSS hover styles from firing',
          'React throws a fatal crash whenever an index key is passed',
        ],
        correctIndex: 1,
        explanation: 'Keys tell React which item corresponds to which instance across renders; stable IDs preserve local state when items move.',
      },
      {
        id: 'react-q2',
        prompt: 'Where should a value computed directly from existing props and state live?',
        options: [
          'In a separate useState updated by useEffect',
          'Derived directly during render (or memoized with useMemo if expensive)',
          'In window.localStorage',
          'In a global mutable variable',
        ],
        correctIndex: 1,
        explanation: 'Deriving values during render keeps a single source of truth and avoids stale double-render bugs.',
      },
      {
        id: 'react-q3',
        prompt: 'When calling setCount twice in the same click handler, which form guarantees both increments apply?',
        options: [
          'setCount(count + 1); setCount(count + 1);',
          'setCount(c => c + 1); setCount(c => c + 1);',
          'count++; setCount(count);',
          'setTimeout(() => setCount(count + 2), 0);',
        ],
        correctIndex: 1,
        explanation: 'Functional updaters receive the latest queued state value, preventing stale closure overwrites.',
      },
    ],
  },

  'Node.js': {
    title: 'Server Handlers & Request Validation',
    overview: 'Validate incoming JSON payloads safely, return proper HTTP status codes, and handle asynchronous I/O errors cleanly.',
    durationMinutes: 30,
    objectives: [
      'Validate required fields before touching downstream services',
      'Return meaningful 4xx vs 5xx status codes',
      'Normalize pagination and query bounds defensively',
    ],
    problem: {
      id: 'prob-node',
      title: 'Pagination Query Guard Middleware',
      difficulty: 'Intermediate',
      language: 'javascript',
      entryFunction: 'parsePagination',
      prompt:
        'Implement parsePagination(query) that reads optional page and limit strings from an Express req.query object. Clamp page >= 1 (default 1), clamp limit between 1 and 100 (default 20), and return { page, limit, offset } where offset = (page - 1) * limit.',
      starterCode: `function parsePagination(query = {}) {\n  // Return { page, limit, offset }\n  \n}`,
      hints: [
        'Use Number(query.page) and fallback with || 1 when NaN or <= 0.',
        'Clamp limit using Math.min(100, Math.max(1, Math.floor(rawLimit))).',
      ],
      testCases: [
        { id: 'n1', label: 'Applies defaults when empty', args: [{}], expected: { page: 1, limit: 20, offset: 0 } },
        { id: 'n2', label: 'Computes offset for page 3, limit 10', args: [{ page: '3', limit: '10' }], expected: { page: 3, limit: 10, offset: 20 } },
        { id: 'n3', label: 'Clamps excessive limit to 100', args: [{ page: '-2', limit: '500' }], expected: { page: 1, limit: 100, offset: 0 } },
      ],
      sampleSolution: `function parsePagination(query = {}) {\n  const rawPage = Math.floor(Number(query.page));\n  const rawLimit = Math.floor(Number(query.limit));\n  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;\n  const limit = Number.isFinite(rawLimit) && rawLimit >= 1 ? Math.min(100, rawLimit) : 20;\n  return { page, limit, offset: (page - 1) * limit };\n}`,
    },
    quiz: [
      {
        id: 'node-q1',
        prompt: 'Which HTTP status code best fits a missing required field in a JSON POST body?',
        options: ['200 OK', '400 Bad Request', '404 Not Found', '503 Service Unavailable'],
        correctIndex: 1,
        explanation: '400 signals a client-side validation error so callers know to fix the request payload.',
      },
      {
        id: 'node-q2',
        prompt: 'Why should CPU-heavy synchronous loops be avoided on a Node.js request thread?',
        options: [
          'They block the single-threaded event loop for all concurrent requests',
          'They permanently corrupt package.json',
          'They disable HTTPS encryption',
          'They stop Express from parsing JSON',
        ],
        correctIndex: 0,
        explanation: 'Node.js handles concurrency via an event loop; blocking work stalls every other in-flight request.',
      },
      {
        id: 'node-q3',
        prompt: 'Where should private API secrets like GEMINI_API_KEY live?',
        options: [
          'In client-side React components',
          'In server-side environment variables accessed only in backend routes',
          'Committed inside src/data/catalog.ts',
          'Passed inside URL query strings',
        ],
        correctIndex: 1,
        explanation: 'Keeping keys in server environment variables prevents leaking credentials into public browser bundles.',
      },
    ],
  },

  SQL: {
    title: 'Relational Queries & Aggregation',
    overview: 'Query normalized tables using SELECT, WHERE, GROUP BY, JOIN, and HAVING with clarity and precision.',
    durationMinutes: 25,
    objectives: [
      'Filter rows before grouping using WHERE',
      'Aggregate metrics accurately with COUNT/AVG and GROUP BY',
      'Sort top results using ORDER BY and LIMIT',
    ],
    problem: {
      id: 'prob-sql',
      title: 'Top Career Tracks Query',
      difficulty: 'Beginner',
      language: 'sql',
      prompt:
        'Write a SQL query against the `skills` table (columns: user_id, career, level) that selects `career` and `AVG(level) AS avg_level`, filters rows where `level >= 2`, groups by `career`, orders by `avg_level DESC`, and limits to 5 rows.',
      starterCode: `SELECT career, AVG(level) AS avg_level\nFROM skills\n-- Add WHERE, GROUP BY, ORDER BY, and LIMIT\n`,
      hints: [
        'Place WHERE level >= 2 before GROUP BY career.',
        'Finish with ORDER BY avg_level DESC LIMIT 5;',
      ],
      testCases: [
        { id: 's1', label: 'Selects career and AVG(level)', pattern: 'select[\\s\\S]*career[\\s\\S]*avg\\s*\\(\\s*level\\s*\\)', hint: 'SELECT career, AVG(level) AS avg_level' },
        { id: 's2', label: 'Queries FROM skills', pattern: 'from\\s+skills\\b', hint: 'FROM skills' },
        { id: 's3', label: 'Filters level >= 2 with WHERE', pattern: 'where\\s+level\\s*>=\\s*2', hint: 'WHERE level >= 2' },
        { id: 's4', label: 'Groups by career and orders DESC with LIMIT 5', pattern: 'group\\s+by\\s+career[\\s\\S]*order\\s+by\\s+avg_level\\s+desc[\\s\\S]*limit\\s+5', hint: 'GROUP BY career ORDER BY avg_level DESC LIMIT 5' },
      ],
      sampleSolution: `SELECT career, AVG(level) AS avg_level\nFROM skills\nWHERE level >= 2\nGROUP BY career\nORDER BY avg_level DESC\nLIMIT 5;`,
    },
    quiz: [
      {
        id: 'sql-q1',
        prompt: 'What is the key difference between WHERE and HAVING?',
        options: [
          'WHERE filters individual rows before grouping; HAVING filters grouped aggregates',
          'HAVING is only used on DELETE statements',
          'WHERE runs after ORDER BY',
          'There is no difference',
        ],
        correctIndex: 0,
        explanation: 'WHERE narrows raw rows before aggregation, while HAVING filters groups created by GROUP BY.',
      },
      {
        id: 'sql-q2',
        prompt: 'Why should application code always use parameterized queries?',
        options: [
          'To automatically create database backups',
          'To prevent SQL injection vulnerabilities',
          'To disable primary keys',
          'To avoid writing SELECT clauses',
        ],
        correctIndex: 1,
        explanation: 'Parameterized queries separate SQL structure from user input so untrusted values cannot alter query logic.',
      },
      {
        id: 'sql-q3',
        prompt: 'Which JOIN returns every row from the left table even when no matching row exists on the right?',
        options: ['INNER JOIN', 'CROSS JOIN', 'LEFT JOIN', 'SELF JOIN'],
        correctIndex: 2,
        explanation: 'LEFT JOIN preserves all rows from the left table and fills unmatched right-side columns with NULL.',
      },
    ],
  },

  Git: {
    title: 'Branching, History & Collaboration',
    overview: 'Keep repository history readable, isolate changes on feature branches, and resolve merge conflicts cleanly.',
    durationMinutes: 20,
    objectives: [
      'Parse conventional commit messages cleanly',
      'Separate staging, committing, and pushing workflows',
      'Avoid committing secrets or build artifacts',
    ],
    problem: {
      id: 'prob-git',
      title: 'Conventional Commit Parser',
      difficulty: 'Beginner',
      language: 'javascript',
      entryFunction: 'parseCommit',
      prompt:
        'Implement parseCommit(msg) that parses strings like "feat(roadmap): add streak panel" or "fix: guard empty array". Return { type, scope, subject } where scope is null when omitted, or null if the message does not match conventional commit format (types: feat, fix, docs, chore, refactor, test).',
      starterCode: `function parseCommit(msg) {\n  // Return { type, scope, subject } or null\n  \n}`,
      hints: [
        'Use a regex like /^(feat|fix|docs|chore|refactor|test)(?:\\(([^)]+)\\))?:\\s+(.+)$/.',
        'Return null if trimmed message does not match.',
      ],
      testCases: [
        { id: 'g1', label: 'Parses commit with scope', args: ['feat(roadmap): add quiz panel'], expected: { type: 'feat', scope: 'roadmap', subject: 'add quiz panel' } },
        { id: 'g2', label: 'Parses commit without scope', args: ['fix: handle empty state'], expected: { type: 'fix', scope: null, subject: 'handle empty state' } },
        { id: 'g3', label: 'Rejects invalid message', args: ['updated stuff'], expected: null },
      ],
      sampleSolution: `function parseCommit(msg) {\n  const m = String(msg).trim().match(/^(feat|fix|docs|chore|refactor|test)(?:\\(([^)]+)\\))?:\\s+(.+)$/);\n  if (!m) return null;\n  return { type: m[1], scope: m[2] || null, subject: m[3].trim() };\n}`,
    },
    quiz: [
      {
        id: 'git-q1',
        prompt: 'What does `git status` show?',
        options: [
          'Only remote GitHub pull requests',
          'Untracked, modified, and staged changes in the working tree',
          'Deleted branches from the last year',
          'Node.js dependency versions',
        ],
        correctIndex: 1,
        explanation: 'git status is the safest way to inspect what is staged for commit versus modified locally.',
      },
      {
        id: 'git-q2',
        prompt: 'Which file prevents secrets like `.env` and heavy `node_modules/` from being committed?',
        options: ['.gitattributes', '.gitignore', 'tsconfig.json', 'README.md'],
        correctIndex: 1,
        explanation: '.gitignore instructs Git which untracked paths should never be staged or committed.',
      },
      {
        id: 'git-q3',
        prompt: 'Which command safely reverses a pushed commit by creating a new inverse commit?',
        options: ['git reset --hard', 'git revert <commit>', 'git push --force', 'git clean -fd'],
        correctIndex: 1,
        explanation: 'git revert preserves shared history instead of rewriting commits that teammates already pulled.',
      },
    ],
  },

  APIs: {
    title: 'REST Design & Resilient Clients',
    overview: 'Model clean URL routes, inspect status codes, and handle JSON payloads and retries predictably.',
    durationMinutes: 25,
    objectives: [
      'Construct clean query strings safely with URLSearchParams',
      'Distinguish idempotent HTTP methods (GET, PUT, DELETE)',
      'Handle non-2xx responses explicitly in fetch()',
    ],
    problem: {
      id: 'prob-api',
      title: 'Safe Query String Builder',
      difficulty: 'Beginner',
      language: 'javascript',
      entryFunction: 'buildApiUrl',
      prompt:
        'Implement buildApiUrl(basePath, params) that appends non-empty query parameters to basePath sorted alphabetically by key. Skip null, undefined, and empty string "" values. Example: buildApiUrl("/api/skills", { q: "react", empty: "", cat: "Technical" }) => "/api/skills?cat=Technical&q=react".',
      starterCode: `function buildApiUrl(basePath, params = {}) {\n  // Use URLSearchParams to build a sorted query string\n  \n}`,
      hints: [
        'Sort Object.keys(params).sort() before inserting into URLSearchParams.',
        'If search.toString() is empty, return basePath without a trailing "?".',
      ],
      testCases: [
        { id: 'a1', label: 'Sorts keys and skips blanks', args: ['/api/skills', { q: 'react', empty: '', cat: 'Technical' }], expected: '/api/skills?cat=Technical&q=react' },
        { id: 'a2', label: 'Omits ? when no valid params', args: ['/api/health', { a: null, b: '' }], expected: '/api/health' },
        { id: 'a3', label: 'Encodes spaces cleanly', args: ['/api/search', { q: 'data analysis' }], expected: '/api/search?q=data+analysis' },
      ],
      sampleSolution: `function buildApiUrl(basePath, params = {}) {\n  const sp = new URLSearchParams();\n  Object.keys(params)\n    .sort()\n    .forEach((key) => {\n      const val = params[key];\n      if (val !== null && val !== undefined && String(val) !== '') {\n        sp.set(key, String(val));\n      }\n    });\n  const qs = sp.toString();\n  return qs ? basePath + '?' + qs : basePath;\n}`,
    },
    quiz: [
      {
        id: 'api-q1',
        prompt: 'Does fetch() automatically reject its Promise on an HTTP 404 or 500 response?',
        options: [
          'Yes, always',
          'No — you must check response.ok or response.status',
          'Only on POST requests',
          'Only in production builds',
        ],
        correctIndex: 1,
        explanation: 'fetch() only rejects on network failures; HTTP error statuses still resolve with response.ok === false.',
      },
      {
        id: 'api-q2',
        prompt: 'Which HTTP method is designed to be safe and idempotent for reading resources?',
        options: ['POST', 'GET', 'PATCH', 'CONNECT'],
        correctIndex: 1,
        explanation: 'GET requests should retrieve state without causing side effects on the server.',
      },
      {
        id: 'api-q3',
        prompt: 'What header tells a REST server that the request body contains JSON?',
        options: ['Accept-Language: json', 'Content-Type: application/json', 'Cache-Control: json', 'X-Format: text'],
        correctIndex: 1,
        explanation: 'Content-Type: application/json signals middleware like express.json() to parse the body as JSON.',
      },
    ],
  },

  Python: {
    title: 'Clean Functions & Data Structures',
    overview: 'Use Pythonic list comprehensions, dictionaries, and type-safe helper functions for readable automation scripts.',
    durationMinutes: 25,
    objectives: [
      'Write clean function signatures with def and return',
      'Use dictionaries or comprehensions for frequency counting',
      'Validate inputs before computing aggregates',
    ],
    problem: {
      id: 'prob-py',
      title: 'Word Frequency Counter in Python',
      difficulty: 'Beginner',
      language: 'python',
      prompt:
        'Write a Python function `count_words(text)` that lowercases `text`, splits it into words, counts occurrences in a dictionary, and returns the dictionary.',
      starterCode: `def count_words(text):\n    # Lowercase, split, count into a dict, and return it\n    counts = {}\n    \n    return counts`,
      hints: [
        'Call text.lower().split() to tokenize cleanly.',
        'Use counts[w] = counts.get(w, 0) + 1 inside a for loop.',
      ],
      testCases: [
        { id: 'p1', label: 'Defines count_words(text)', pattern: 'def\\s+count_words\\s*\\(\\s*text\\s*\\)\\s*:', hint: 'def count_words(text):' },
        { id: 'p2', label: 'Normalizes with .lower() and .split()', pattern: '\\.lower\\s*\\(\\s*\\)[\\s\\S]*\\.split\\s*\\(', hint: 'Use text.lower().split()' },
        { id: 'p3', label: 'Loops over tokens and updates counts', pattern: 'for\\s+\\w+\\s+in\\s+', hint: 'Iterate with a for loop' },
        { id: 'p4', label: 'Returns counts dictionary', pattern: 'return\\s+(counts|dict|Counter)', hint: 'return counts' },
      ],
      sampleSolution: `def count_words(text):\n    counts = {}\n    for word in text.lower().split():\n        counts[word] = counts.get(word, 0) + 1\n    return counts`,
    },
    quiz: [
      {
        id: 'py-q1',
        prompt: 'Which built-in Python type stores unique elements with fast membership checks?',
        options: ['list', 'tuple', 'set', 'str'],
        correctIndex: 2,
        explanation: 'A set is hash-backed, providing O(1) average lookup and automatic deduplication.',
      },
      {
        id: 'py-q2',
        prompt: 'Why use `counts.get(key, 0)` instead of `counts[key]` when counting items?',
        options: [
          'It sorts the dictionary alphabetically',
          'It avoids raising a KeyError on unseen keys',
          'It converts integers to strings',
          'It makes the loop run across multiple CPUs',
        ],
        correctIndex: 1,
        explanation: '.get(key, default) safely returns 0 when the key has not yet been inserted.',
      },
      {
        id: 'py-q3',
        prompt: 'What is the main advantage of opening files with `with open(...) as f:`?',
        options: [
          'It automatically translates files to UTF-32',
          'It guarantees the file handle is closed even if an exception occurs',
          'It prevents other programs from reading the folder',
          'It skips disk permissions',
        ],
        correctIndex: 1,
        explanation: 'Context managers ensure deterministic cleanup of resources like file descriptors.',
      },
    ],
  },

  'Data Analysis': {
    title: 'Summary Metrics & Outlier Awareness',
    overview: 'Turn raw numeric datasets into defensible summary statistics while spotting skewed distributions.',
    durationMinutes: 25,
    objectives: [
      'Compute mean and median accurately',
      'Spot when outliers distort averages',
      'Round metrics consistently for executive summaries',
    ],
    problem: {
      id: 'prob-da',
      title: 'Dataset Summary Statistics',
      difficulty: 'Intermediate',
      language: 'javascript',
      entryFunction: 'summarizeScores',
      prompt:
        'Implement summarizeScores(values) returning { count, mean, median, min, max } with mean and median rounded to 1 decimal place. For an empty array return null.',
      starterCode: `function summarizeScores(values) {\n  // Return { count, mean, median, min, max } or null\n  \n}`,
      hints: [
        'Sort a shallow copy: const sorted = [...values].sort((a, b) => a - b).',
        'For even length, median is the average of the two middle values.',
      ],
      testCases: [
        { id: 'd1', label: 'Odd-length array', args: [[10, 2, 8, 4, 6]], expected: { count: 5, mean: 6, median: 6, min: 2, max: 10 } },
        { id: 'd2', label: 'Even-length with outlier', args: [[10, 12, 14, 100]], expected: { count: 4, mean: 34, median: 13, min: 10, max: 100 } },
        { id: 'd3', label: 'Empty dataset returns null', args: [[]], expected: null },
      ],
      sampleSolution: `function summarizeScores(values) {\n  if (!values.length) return null;\n  const sorted = [...values].sort((a, b) => a - b);\n  const sum = sorted.reduce((acc, n) => acc + n, 0);\n  const mid = Math.floor(sorted.length / 2);\n  const rawMedian = sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];\n  const round1 = (n) => Math.round(n * 10) / 10;\n  return {\n    count: sorted.length,\n    mean: round1(sum / sorted.length),\n    median: round1(rawMedian),\n    min: sorted[0],\n    max: sorted[sorted.length - 1],\n  };\n}`,
    },
    quiz: [
      {
        id: 'da-q1',
        prompt: 'Which measure is more resilient to extreme salary outliers?',
        options: ['Mean', 'Median', 'Range', 'Sum'],
        correctIndex: 1,
        explanation: 'The median reflects the middle position and is unaffected by a handful of extreme values.',
      },
      {
        id: 'da-q2',
        prompt: 'Before publishing a KPI chart, what should you always inspect first?',
        options: [
          'The number of colors in the palette',
          'Missing values, duplicates, and time-window alignment',
          'Font kerning on the legend',
          'Whether the chart spins on hover',
        ],
        correctIndex: 1,
        explanation: 'Data hygiene checks prevent misleading stakeholders with double-counted or incomplete records.',
      },
      {
        id: 'da-q3',
        prompt: 'A strong correlation between two metrics proves that one causes the other.',
        options: ['True', 'False — confounding variables or coincidence may explain it'],
        correctIndex: 1,
        explanation: 'Correlation measures co-movement, not causality; controlled tests or domain analysis are required for causal claims.',
      },
    ],
  },

  'Problem Solving': {
    title: 'Algorithmic Decomposition',
    overview: 'Break ambiguous problems into testable sub-steps, validate boundary inputs, and keep time complexity clean.',
    durationMinutes: 25,
    objectives: [
      'Spot duplicate lookups and convert O(n²) loops to O(n) Maps/Sets',
      'Check empty and single-element edge cases',
      'Communicate trade-offs clearly',
    ],
    problem: {
      id: 'prob-ps',
      title: 'First Missing Skill Pair (Two-Sum Indices)',
      difficulty: 'Intermediate',
      language: 'javascript',
      entryFunction: 'findPairIndices',
      prompt:
        'Given an array of integers `nums` and a `target`, return the two indices [i, j] (i < j) whose values add up to `target`, or null if no pair exists. Aim for O(n) using a Map.',
      starterCode: `function findPairIndices(nums, target) {\n  // Return [i, j] or null\n  \n}`,
      hints: [
        'For each index i, compute complement = target - nums[i].',
        'If map.has(complement), return [map.get(complement), i].',
      ],
      testCases: [
        { id: 'ps1', label: 'Finds standard pair', args: [[2, 7, 11, 15], 9], expected: [0, 1] },
        { id: 'ps2', label: 'Finds pair with duplicates', args: [[3, 3], 6], expected: [0, 1] },
        { id: 'ps3', label: 'Returns null when impossible', args: [[1, 2, 3], 10], expected: null },
      ],
      sampleSolution: `function findPairIndices(nums, target) {\n  const seen = new Map();\n  for (let i = 0; i < nums.length; i++) {\n    const need = target - nums[i];\n    if (seen.has(need)) return [seen.get(need), i];\n    seen.set(nums[i], i);\n  }\n  return null;\n}`,
    },
    quiz: [
      {
        id: 'ps-q1',
        prompt: 'What is the average lookup time of a hash Map?',
        options: ['O(n²)', 'O(n log n)', 'O(n)', 'O(1)'],
        correctIndex: 3,
        explanation: 'Hash maps trade modest memory overhead for constant-time average key lookups.',
      },
      {
        id: 'ps-q2',
        prompt: 'What is the first habit that prevents subtle bugs when tackling a hard coding task?',
        options: [
          'Skipping test cases until deployment',
          'Clarifying inputs, outputs, and edge cases before writing code',
          'Writing everything in a single function',
          'Copying code without reading it',
        ],
        correctIndex: 1,
        explanation: 'Defining edge cases early avoids rework and reveals the cleanest data structure choice.',
      },
      {
        id: 'ps-q3',
        prompt: 'Binary search requires the input array to be:',
        options: ['Shorter than 100 items', 'Sorted', 'Made strictly of positive integers', 'Stored in localStorage'],
        correctIndex: 1,
        explanation: 'Binary search discards half the search space each step only because the elements are ordered.',
      },
    ],
  },
};

function createFallbackBlueprint(skill: string): SkillStageBlueprint {
  const safeFn = 'evaluateReadiness';
  return {
    title: `${skill} Applied Foundations`,
    overview: `Practice core ${skill} concepts through structured reflection, readiness scoring, and a focused knowledge check.`,
    durationMinutes: 20,
    objectives: [
      `Explain where ${skill} fits in day-to-day delivery workflows`,
      'Prioritize gaps based on target role expectations',
      'Document one concrete piece of evidence in your Skill Passport',
    ],
    problem: {
      id: `prob-${skill.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
      title: `${skill} Readiness Score Helper`,
      difficulty: 'Beginner',
      language: 'javascript',
      entryFunction: safeFn,
      prompt: `Write ${safeFn}(levels) that takes an array of self-assessed ${skill} competency scores (0 to 4) and returns the overall percentage rounded to the nearest integer (where 4 represents 100%). Return 0 for an empty array.`,
      starterCode: `function ${safeFn}(levels) {\n  // Return integer percentage 0..100\n  \n}`,
      hints: [
        'If levels.length === 0 return 0.',
        'Compute sum / (levels.length * 4) * 100 and apply Math.round().',
      ],
      testCases: [
        { id: 'f1', label: 'All max scores', args: [[4, 4, 4]], expected: 100 },
        { id: 'f2', label: 'Mixed proficiency scores', args: [[2, 3, 1, 2]], expected: 50 },
        { id: 'f3', label: 'Empty list', args: [[]], expected: 0 },
      ],
      sampleSolution: `function ${safeFn}(levels) {\n  if (!levels.length) return 0;\n  const total = levels.reduce((acc, n) => acc + n, 0);\n  return Math.round((total / (levels.length * 4)) * 100);\n}`,
    },
    quiz: [
      {
        id: `${skill}-q1`,
        prompt: `What provides the strongest proof of ${skill} ability on a Skill Passport?`,
        options: [
          'Listing the keyword without context',
          'A shipped artifact, measurable outcome, or explained project example',
          'Watching a video without practicing',
          'Self-rating 4/4 on every skill',
        ],
        correctIndex: 1,
        explanation: 'Concrete evidence lets mentors and hiring managers verify how you actually applied the skill.',
      },
      {
        id: `${skill}-q2`,
        prompt: `Which study habit builds long-term retention fastest for ${skill}?`,
        options: [
          'Passive re-reading once a month',
          'Short, consistent active recall and hands-on mini-projects',
          'Cramming 8 hours the night before an interview',
          'Skipping practice problems',
        ],
        correctIndex: 1,
        explanation: 'Active practice and spaced repetition cement skills far better than passive consumption.',
      },
      {
        id: `${skill}-q3`,
        prompt: 'What should you do right after finishing a learning milestone?',
        options: [
          'Delete your notes',
          'Log your evidence and update your proficiency level in Skill Passport',
          'Wait a year before applying it',
          'Hide the project from reviewers',
        ],
        correctIndex: 1,
        explanation: 'Updating your Skill Passport keeps career readiness scores and gap analyses accurate.',
      },
    ],
  };
}

export function buildStagesForCareer(careerId: CareerId): RoadmapStage[] {
  const career = CAREERS[careerId];
  return career.requiredSkills.map((skill) => {
    const bp = SKILL_BLUEPRINTS[skill] ?? createFallbackBlueprint(skill);
    const resource = LEARNING_RESOURCES[skill] ?? {
      label: 'freeCodeCamp Learning Portal',
      url: 'https://www.freecodecamp.org',
    };
    return {
      id: buildStageKey(careerId, skill),
      careerId,
      skill,
      title: bp.title,
      overview: bp.overview,
      durationMinutes: bp.durationMinutes,
      objectives: bp.objectives,
      resourceLabel: resource.label,
      resourceUrl: resource.url,
      problem: bp.problem,
      quiz: bp.quiz,
    };
  });
}
