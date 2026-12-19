import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function getFriendlyGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (/API_KEY_INVALID|PERMISSION_DENIED|401|403/i.test(raw)) {
    return {
      status: 403,
      message: 'Your Gemini API key could not be validated. Check Settings > Secrets to confirm your key is active, or switch to Offline Rule-Based Analysis.',
    };
  }
  if (/RESOURCE_EXHAUSTED|429|quota/i.test(raw)) {
    return {
      status: 429,
      message: 'Gemini API rate limit or quota reached. Wait a moment and try again, or switch to Offline Rule-Based Analysis.',
    };
  }
  return {
    status: 502,
    message: `Gemini analysis could not complete right now (${raw.slice(0, 140)}). You can retry or run Offline Rule-Based Analysis.`,
  };
}

const app = express();
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
  });
});

app.post('/api/analyze-skills', async (req, res) => {
  const form = req.body?.form;
  if (!form || typeof form !== 'object') {
    res.status(400).json({ error: 'Please provide your profile form details.' });
    return;
  }

  const combinedText = Object.values(form)
    .map((v) => String(v ?? '').trim())
    .filter(Boolean)
    .join(' ');

  if (combinedText.length < 5) {
    res.status(400).json({ error: 'Please enter more details about your coursework, tools, or projects first.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini AI is not configured on the server yet. Add GEMINI_API_KEY in Settings > Secrets, or run Offline Rule-Based Analysis.',
      code: 'AI_UNAVAILABLE',
    });
    return;
  }

  try {
    const prompt = [
      'Analyze the following student or early-career learner profile and extract concrete, defensible technical and soft skills.',
      'Be honest and grounded strictly in the provided text. Do not invent skills with no supporting evidence.',
      'Use standardized skill names where appropriate (e.g., Python, Java, JavaScript, HTML, CSS, React, Node.js, SQL, Git, APIs, Data Analysis, Excel, Machine Learning, Networking, Cybersecurity, Cloud, Docker, Linux, UI Design, C++, Communication, Teamwork, Leadership, Problem Solving, Time Management, Creativity), and add any additional clearly evidenced skills.',
      'Proficiency levels: 1 = Beginner, 2 = Intermediate, 3 = Advanced, 4 = Expert.',
      'Confidence is an integer from 30 to 95 reflecting how directly the input supports the skill.',
      'Provide a concise 1-2 sentence executive summary and 2-3 actionable next steps tailored to the user goal.',
      '',
      'Profile input:',
      JSON.stringify(
        {
          education: String(form.edu ?? '').slice(0, 300),
          course: String(form.course ?? '').slice(0, 300),
          interests: String(form.interests ?? '').slice(0, 500),
          projects: String(form.projects ?? '').slice(0, 1500),
          experience: String(form.exp ?? '').slice(0, 1500),
          languages: String(form.langs ?? '').slice(0, 500),
          tools: String(form.tools ?? '').slice(0, 500),
          certificates: String(form.certs ?? '').slice(0, 600),
          achievements: String(form.ach ?? '').slice(0, 600),
          selfReportedSkills: String(form.self ?? '').slice(0, 600),
          careerGoal: String(form.goal ?? '').slice(0, 300),
        },
        null,
        2,
      ),
    ].join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction:
        'You are a careful, encouraging career readiness analyst for SkillBridge AI. Extract strictly evidenced skills, distinguish Technical vs Soft skills accurately, and never fabricate credentials.',
      input: prompt,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            summary: { type: 'string', description: 'Concise 1-2 sentence summary of strengths and readiness.' },
            recommendations: {
              type: 'array',
              items: { type: 'string' },
              description: '2 to 4 practical next steps aligned to the career goal.',
            },
            items: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  name: { type: 'string' },
                  cat: { type: 'string', enum: ['Technical', 'Soft'] },
                  level: { type: 'integer', minimum: 1, maximum: 4 },
                  conf: { type: 'integer', minimum: 30, maximum: 95 },
                  ev: { type: 'string', description: 'Short citation of which input field(s) or project evidenced this skill.' },
                },
                required: ['name', 'cat', 'level', 'conf', 'ev'],
              },
            },
          },
          required: ['summary', 'recommendations', 'items'],
        },
      },
    });

    const rawJson = interaction.output_text?.trim();
    if (!rawJson) {
      res.status(502).json({ error: 'Gemini returned an empty analysis. Please retry or use Offline Rule-Based Analysis.' });
      return;
    }

    const parsed = JSON.parse(rawJson) as {
      summary?: string;
      recommendations?: string[];
      items?: Array<{ name: string; cat: 'Technical' | 'Soft'; level: number; conf: number; ev: string }>;
    };

    const items = Array.isArray(parsed.items)
      ? parsed.items
          .filter((x) => x && typeof x.name === 'string' && x.name.trim().length > 0)
          .slice(0, 24)
          .map((x) => ({
            name: x.name.trim(),
            cat: x.cat === 'Soft' ? 'Soft' : 'Technical',
            level: Math.min(4, Math.max(1, Math.round(Number(x.level) || 1))) as 1 | 2 | 3 | 4,
            conf: Math.min(95, Math.max(30, Math.round(Number(x.conf) || 60))),
            ev: String(x.ev ?? 'Evidenced in submitted profile').trim(),
          }))
      : [];

    res.json({
      source: 'gemini',
      summary: String(parsed.summary ?? '').trim(),
      recommendations: Array.isArray(parsed.recommendations)
        ? parsed.recommendations.map((r) => String(r).trim()).filter(Boolean).slice(0, 4)
        : [],
      items,
      ts: new Date().toISOString().slice(0, 10),
    });
  } catch (err) {
    const friendly = getFriendlyGeminiError(err);
    res.status(friendly.status).json({ error: friendly.message });
  }
});

app.post('/api/study-plan', async (req, res) => {
  const skill = String(req.body?.skill ?? '').trim();
  const career = String(req.body?.career ?? '').trim();
  const currentLevel = Number(req.body?.currentLevel ?? 0);

  if (!skill || !career) {
    res.status(400).json({ error: 'Both skill and career are required.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini AI is not configured on the server yet. Add GEMINI_API_KEY in Settings > Secrets.',
      code: 'AI_UNAVAILABLE',
    });
    return;
  }

  try {
    const levelLabel = ['None yet', 'Beginner', 'Intermediate', 'Advanced', 'Expert'][currentLevel] ?? 'Beginner';
    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction:
        'You are a practical curriculum mentor. Generate concise, realistic hands-on learning plans for students building career readiness without fluff.',
      input: `Create a focused 3-step learning plan for the skill "${skill}" targeting the career "${career}". Current level: ${levelLabel}.`,
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            whyItMatters: { type: 'string' },
            steps: { type: 'array', items: { type: 'string' } },
            practiceTask: { type: 'string' },
            miniProject: { type: 'string' },
          },
          required: ['whyItMatters', 'steps', 'practiceTask', 'miniProject'],
        },
      },
    });

    const rawJson = interaction.output_text?.trim();
    if (!rawJson) {
      res.status(502).json({ error: 'Gemini returned an empty study plan.' });
      return;
    }

    const parsed = JSON.parse(rawJson);
    res.json({
      whyItMatters: String(parsed.whyItMatters ?? '').trim(),
      steps: Array.isArray(parsed.steps) ? parsed.steps.map((s: unknown) => String(s).trim()).filter(Boolean).slice(0, 5) : [],
      practiceTask: String(parsed.practiceTask ?? '').trim(),
      miniProject: String(parsed.miniProject ?? '').trim(),
    });
  } catch (err) {
    const friendly = getFriendlyGeminiError(err);
    res.status(friendly.status).json({ error: friendly.message });
  }
});

app.post('/api/interview/generate', async (req, res) => {
  const careerTitle = String(req.body?.careerTitle ?? '').trim();
  const focusSkill = String(req.body?.focusSkill ?? 'Core role skills').trim();
  const difficulty = String(req.body?.difficulty ?? 'Intermediate').trim();
  const currentSkills = Array.isArray(req.body?.currentSkills)
    ? req.body.currentSkills.slice(0, 20).map((s: unknown) => String(s).trim())
    : [];
  const count = Math.min(5, Math.max(2, Number(req.body?.count) || 3));

  if (!careerTitle) {
    res.status(400).json({ error: 'Career title is required.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini AI is not configured on the server yet. Add GEMINI_API_KEY in Settings > Secrets.',
      code: 'AI_UNAVAILABLE',
    });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction:
        'You are a thoughtful, realistic technical hiring manager conducting a practice mock interview. Generate clear, practical questions calibrated to the candidate’s actual skill level and target career. Include a helpful short hint and a brief ideal answer outline for each question.',
      input: [
        `Generate exactly ${count} tailored interview questions for a candidate targeting "${careerTitle}".`,
        `Target focus area: ${focusSkill}.`,
        `Requested difficulty level: ${difficulty}.`,
        `Candidate's currently recorded skills: ${currentSkills.length ? currentSkills.join(', ') : 'Early beginner with no recorded skills yet'}.`,
        'Mix Technical, Scenario, and Behavioral questions when multiple skills are covered.',
      ].join('\n'),
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  question: { type: 'string' },
                  category: { type: 'string', enum: ['Technical', 'Scenario', 'Behavioral'] },
                  difficulty: { type: 'string', enum: ['Beginner', 'Intermediate', 'Advanced'] },
                  skill: { type: 'string' },
                  hint: { type: 'string' },
                  sampleOutline: { type: 'string' },
                },
                required: ['question', 'category', 'difficulty', 'skill', 'hint', 'sampleOutline'],
              },
            },
          },
          required: ['questions'],
        },
      },
    });

    const rawJson = interaction.output_text?.trim();
    if (!rawJson) {
      res.status(502).json({ error: 'Gemini returned an empty interview set. Please try again.' });
      return;
    }

    const parsed = JSON.parse(rawJson);
    const questions = Array.isArray(parsed.questions)
      ? parsed.questions.slice(0, 6).map((q: Record<string, unknown>, idx: number) => ({
          id: `q_${Date.now()}_${idx}`,
          question: String(q.question ?? '').trim(),
          category:
            q.category === 'Scenario' || q.category === 'Behavioral' ? q.category : 'Technical',
          difficulty:
            q.difficulty === 'Beginner' || q.difficulty === 'Advanced' ? q.difficulty : 'Intermediate',
          skill: String(q.skill ?? focusSkill).trim(),
          hint: String(q.hint ?? '').trim(),
          sampleOutline: String(q.sampleOutline ?? '').trim(),
        }))
      : [];

    res.json({ questions });
  } catch (err) {
    const friendly = getFriendlyGeminiError(err);
    res.status(friendly.status).json({ error: friendly.message });
  }
});

app.post('/api/interview/evaluate', async (req, res) => {
  const careerTitle = String(req.body?.careerTitle ?? '').trim();
  const skill = String(req.body?.skill ?? '').trim();
  const difficulty = String(req.body?.difficulty ?? 'Intermediate').trim();
  const question = String(req.body?.question ?? '').trim();
  const answer = String(req.body?.answer ?? '').trim();

  if (!question || answer.length < 10) {
    res.status(400).json({ error: 'Please write a fuller answer (at least 10 characters) before requesting feedback.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(503).json({
      error: 'Gemini AI is not configured on the server yet. Add GEMINI_API_KEY in Settings > Secrets.',
      code: 'AI_UNAVAILABLE',
    });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-4-hydrogen',
      system_instruction:
        'You are a fair, constructive interview coach. Evaluate the candidate answer strictly for the stated career, skill, and difficulty. Score honestly from 1 to 10 (10 = exceptional, 7 = strong hire bar, 4-6 = partial understanding, 1-3 = off-track or incomplete).',
      input: [
        `Role: ${careerTitle || 'Software Developer'}`,
        `Skill tested: ${skill || 'General'} (${difficulty})`,
        `Question: ${question}`,
        `Candidate answer: ${answer.slice(0, 3000)}`,
      ].join('\n\n'),
      store: false,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            score: { type: 'integer', minimum: 1, maximum: 10 },
            verdict: { type: 'string' },
            strengths: { type: 'array', items: { type: 'string' } },
            improvements: { type: 'array', items: { type: 'string' } },
            modelAnswer: { type: 'string' },
          },
          required: ['score', 'verdict', 'strengths', 'improvements', 'modelAnswer'],
        },
      },
    });

    const rawJson = interaction.output_text?.trim();
    if (!rawJson) {
      res.status(502).json({ error: 'Gemini returned an empty evaluation. Please retry.' });
      return;
    }

    const parsed = JSON.parse(rawJson);
    res.json({
      score: Math.min(10, Math.max(1, Math.round(Number(parsed.score) || 5))),
      verdict: String(parsed.verdict ?? '').trim(),
      strengths: Array.isArray(parsed.strengths) ? parsed.strengths.map(String).slice(0, 4) : [],
      improvements: Array.isArray(parsed.improvements) ? parsed.improvements.map(String).slice(0, 4) : [],
      modelAnswer: String(parsed.modelAnswer ?? '').trim(),
    });
  } catch (err) {
    const friendly = getFriendlyGeminiError(err);
    res.status(friendly.status).json({ error: friendly.message });
  }
});

function toNullableNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === '') return null;
  const num = Number(String(val).replace(/,/g, '').trim());
  return Number.isFinite(num) ? num : null;
}

function parseCodeChefHtml(username: string, html: string) {
  // Check for explicit 404 / missing user indicators
  if (
    /Could not find the page|user does not exist|page you requested could not be found/i.test(html)
  ) {
    return null;
  }

  const ratingMatch = html.match(/class=["'][^"']*rating-number[^"']*["'][^>]*>\s*([0-9]+)/i);
  const highestMatch = html.match(/Highest\s+Rating\s*:?\s*([0-9]+)/i);
  const starsMatch = html.match(/class=["'][^"']*rating-star[^"']*["'][^>]*>([\s\S]*?)<\/div>/i);
  const starCount = starsMatch ? (starsMatch[1].match(/&#9733;|★|<span/gi) || []).length : 0;
  const starBadgeMatch = html.match(/(\d)\s*(?:★|star)/i);
  const stars =
    starCount > 0 ? `${starCount}★` : starBadgeMatch ? `${starBadgeMatch[1]}★` : null;

  // Total problems solved can appear in a few public profile layouts
  const totalSolvedMatch =
    html.match(/Total\s+Problems\s+Solved\s*:?\s*<\/[^>]+>\s*([0-9,]+)/i) ||
    html.match(/Total\s+Problems\s+Solved\s*:\s*([0-9,]+)/i) ||
    html.match(/Fully\s+Solved\s*\(\s*([0-9,]+)\s*\)/i) ||
    html.match(/<h3>\s*Total\s+Problems\s+Solved:\s*([0-9,]+)\s*<\/h3>/i);

  const contestsMatch =
    html.match(/Contests\s+Participated\s*:?\s*<\/[^>]+>\s*([0-9,]+)/i) ||
    html.match(/Contests\s*\(\s*([0-9,]+)\s*\)/i) ||
    html.match(/No\.\s+of\s+Contests\s+Participated\s*:?\s*(?:<[^>]+>\s*)*([0-9,]+)/i);

  const globalRankMatch = html.match(/Global\s+Rank[\s\S]{0,120}?<strong>\s*([0-9,]+|NA)\s*<\/strong>/i);
  const countryRankMatch = html.match(/Country\s+Rank[\s\S]{0,120}?<strong>\s*([0-9,]+|NA)\s*<\/strong>/i);

  const currentRating = ratingMatch ? toNullableNumber(ratingMatch[1]) : null;
  const highestRating = highestMatch ? toNullableNumber(highestMatch[1]) : null;
  const totalSolved = totalSolvedMatch ? toNullableNumber(totalSolvedMatch[1]) : null;
  const contestsParticipated = contestsMatch ? toNullableNumber(contestsMatch[1]) : null;
  const globalRank =
    globalRankMatch && globalRankMatch[1] !== 'NA' ? toNullableNumber(globalRankMatch[1]) : null;
  const countryRank =
    countryRankMatch && countryRankMatch[1] !== 'NA' ? toNullableNumber(countryRankMatch[1]) : null;

  // Confirm we actually received a real CodeChef user profile page (not a generic landing/challenge page)
  const hasProfileMarker =
    currentRating !== null ||
    totalSolved !== null ||
    html.includes(`users/${username}`) ||
    /rating-header|user-details-container/i.test(html);

  if (!hasProfileMarker) {
    return null;
  }

  return {
    username,
    totalSolved,
    currentRating,
    highestRating,
    stars,
    contestsParticipated,
    globalRank,
    countryRank,
    profileUrl: `https://www.codechef.com/users/${encodeURIComponent(username)}`,
    fetchedAt: new Date().toISOString(),
  };
}

app.get('/api/coding-stats/leetcode', async (req, res) => {
  const username = String(req.query.username ?? '').trim();
  if (!/^[a-zA-Z0-9_-]{1,40}$/.test(username)) {
    res.status(400).json({ error: 'Enter a valid LeetCode username (letters, numbers, _ or -).' });
    return;
  }

  const query = `
    query getUserCodingProgress($username: String!) {
      matchedUser(username: $username) {
        username
        profile {
          ranking
        }
        submitStatsGlobal {
          acSubmissionNum {
            difficulty
            count
          }
        }
        userCalendar {
          streak
          totalActiveDays
          submissionCalendar
        }
      }
      userContestRanking(username: $username) {
        attendedContestsCount
        rating
      }
      userContestRankingHistory(username: $username) {
        attended
        rating
      }
    }
  `;

  try {
    const response = await fetch('https://leetcode.com/graphql', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'Mozilla/5.0 (compatible; SkillBridgeAI/1.0)',
        Referer: 'https://leetcode.com',
        Origin: 'https://leetcode.com',
      },
      body: JSON.stringify({ query, variables: { username } }),
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      res.status(response.status === 429 ? 429 : 502).json({
        error:
          response.status === 429
            ? 'LeetCode rate limit reached. Please wait a moment and try again.'
            : `LeetCode returned HTTP ${response.status}. Try refreshing in a moment.`,
      });
      return;
    }

    const payload = (await response.json()) as {
      data?: {
        matchedUser?: {
          username: string;
          profile?: { ranking?: number };
          submitStatsGlobal?: {
            acSubmissionNum?: Array<{ difficulty: string; count: number }>;
          };
          userCalendar?: {
            streak?: number;
            totalActiveDays?: number;
            submissionCalendar?: string;
          };
        } | null;
        userContestRanking?: {
          attendedContestsCount?: number;
          rating?: number;
        } | null;
        userContestRankingHistory?: Array<{ attended?: boolean; rating?: number }> | null;
      };
      errors?: Array<{ message?: string }>;
    };

    const matched = payload?.data?.matchedUser;
    if (!matched) {
      res.status(404).json({
        error: `LeetCode user "${username}" was not found or their profile is unavailable.`,
      });
      return;
    }

    const acList = matched.submitStatsGlobal?.acSubmissionNum || [];
    const countFor = (diff: string): number | null => {
      const entry = acList.find((item) => item.difficulty === diff);
      return entry && Number.isFinite(entry.count) ? Math.round(entry.count) : null;
    };

    const totalSolved = countFor('All');
    const easySolved = countFor('Easy');
    const mediumSolved = countFor('Medium');
    const hardSolved = countFor('Hard');

    const contestRatingRaw = payload.data?.userContestRanking?.rating;
    const contestRating =
      typeof contestRatingRaw === 'number' && Number.isFinite(contestRatingRaw)
        ? Math.round(contestRatingRaw)
        : null;
    const contestsAttendedRaw = payload.data?.userContestRanking?.attendedContestsCount;
    const contestsAttended =
      typeof contestsAttendedRaw === 'number' && Number.isFinite(contestsAttendedRaw)
        ? contestsAttendedRaw
        : null;

    const historyRatings = (payload.data?.userContestRankingHistory || [])
      .filter((h) => h && h.attended && typeof h.rating === 'number' && Number.isFinite(h.rating))
      .map((h) => Math.round(h.rating!));
    const maxContestRating = historyRatings.length
      ? Math.max(...historyRatings, contestRating ?? 0)
      : contestRating;

    let recentActivity: Array<{ date: string; count: number }> = [];
    if (matched.userCalendar?.submissionCalendar) {
      try {
        const calMap = JSON.parse(matched.userCalendar.submissionCalendar) as Record<string, number>;
        const cutoffMs = Date.now() - 84 * 24 * 60 * 60 * 1000;
        const byDate = new Map<string, number>();
        Object.entries(calMap).forEach(([tsSec, count]) => {
          const ms = Number(tsSec) * 1000;
          if (!Number.isFinite(ms) || ms < cutoffMs) return;
          const date = new Date(ms).toISOString().slice(0, 10);
          byDate.set(date, (byDate.get(date) || 0) + (Number(count) || 0));
        });
        recentActivity = Array.from(byDate.entries())
          .map(([date, count]) => ({ date, count }))
          .sort((a, b) => a.date.localeCompare(b.date));
      } catch {
        recentActivity = [];
      }
    }

    res.json({
      username: matched.username || username,
      totalSolved,
      easySolved,
      mediumSolved,
      hardSolved,
      contestRating,
      maxContestRating,
      contestsAttended,
      streak:
        typeof matched.userCalendar?.streak === 'number'
          ? matched.userCalendar.streak
          : null,
      totalActiveDays:
        typeof matched.userCalendar?.totalActiveDays === 'number'
          ? matched.userCalendar.totalActiveDays
          : null,
      ranking:
        typeof matched.profile?.ranking === 'number' && matched.profile.ranking > 0
          ? matched.profile.ranking
          : null,
      recentActivity,
      profileUrl: `https://leetcode.com/u/${encodeURIComponent(matched.username || username)}/`,
      fetchedAt: new Date().toISOString(),
    });
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'TimeoutError';
    res.status(isTimeout ? 504 : 502).json({
      error: isTimeout
        ? 'LeetCode took too long to respond. Please try refreshing.'
        : 'Could not reach LeetCode right now to fetch public statistics.',
    });
  }
});

app.get('/api/coding-stats/codechef', async (req, res) => {
  const username = String(req.query.username ?? '').trim();
  if (!/^[a-zA-Z0-9_]{1,40}$/.test(username)) {
    res.status(400).json({ error: 'Enter a valid CodeChef username (letters, numbers, or _).' });
    return;
  }

  try {
    const profileUrl = `https://www.codechef.com/users/${encodeURIComponent(username)}`;
    const response = await fetch(profileUrl, {
      method: 'GET',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      signal: AbortSignal.timeout(10000),
    });

    if (response.status === 404) {
      res.status(404).json({
        error: `CodeChef user "${username}" was not found.`,
      });
      return;
    }

    if (response.status === 403 || response.status === 429) {
      res.status(response.status === 429 ? 429 : 503).json({
        error:
          'CodeChef temporarily restricted automated profile lookups. Please try again later.',
      });
      return;
    }

    if (!response.ok) {
      res.status(502).json({
        error: `CodeChef returned HTTP ${response.status}. Try refreshing again later.`,
      });
      return;
    }

    const html = await response.text();
    const parsed = parseCodeChefHtml(username, html);

    if (!parsed) {
      res.status(404).json({
        error: `Could not locate public profile statistics for CodeChef user "${username}".`,
      });
      return;
    }

    res.json(parsed);
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === 'TimeoutError';
    res.status(isTimeout ? 504 : 502).json({
      error: isTimeout
        ? 'CodeChef took too long to respond. Please try refreshing.'
        : 'Could not reach CodeChef right now to fetch public statistics.',
    });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (req, res) => {
        if (req.path.startsWith('/api/')) {
          res.status(404).json({ error: 'Not found' });
          return;
        }
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SkillBridge AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
