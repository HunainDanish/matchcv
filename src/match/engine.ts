import { SKILLS } from './skills';

export type Importance = 'required' | 'normal' | 'nice';

export interface SkillHit {
  name: string;
  importance: Importance;
}

export interface MatchResult {
  score: number; // 0-100
  verdict: string;
  parts: { label: string; score: number; weight: number }[];
  matchedSkills: SkillHit[];
  missingRequired: string[];
  missingOther: string[];
  extraSkills: string[]; // in the CV, not asked for: lead with them only if relevant
  missingKeywords: string[];
  jobTitle: string | null;
  titleInCv: boolean;
  yearsRequired: number | null;
  yearsInCv: number | null;
  tips: string[];
  cvWordCount: number;
}

// ---------- text helpers ----------

const STOPWORDS = new Set(
  (
    'a about above after again against all also am an and any are as at be because been before being below between both but by ' +
    'can could did do does doing down during each etc few for from further had has have having he her here hers him his how i if in into ' +
    'is it its itself just me more most my no nor not now of off on once only or other our ours out over own same she should so some such ' +
    'than that the their them then there these they this those through to too under until up very was we were what when where which while ' +
    'who whom why will with would you your yours yourself able across ability within without well using use used work working works ' +
    'role job position team company candidate candidates looking join us we\'re you\'ll you\'re including include includes strong good great ' +
    'excellent new year years experience experienced plus bonus preferred required requirements must responsibilities responsibility ' +
    'skills skill knowledge understanding etc e.g i.e per various related relevant other others based day days month months time ' +
    'opportunity apply application salary benefits remote hybrid office full part full-time part-time based help make ensure provide ' +
    'need needs needed want ideal ideally minimum least nice have has will shall may might one two three four five six seven eight nine ten ' +
    'like get getting set build building develop developing development across key highly level world best take part every per ' +
    'connect review ship launch help hand hands closely fast growing grow passion passionate love environment culture fun ' +
    'along alongside within pull'
  ).split(/\s+/),
);

function normalise(text: string): string {
  return ` ${text.toLowerCase().replace(/[‘’]/g, "'").replace(/[–—]/g, '-').replace(/\s+/g, ' ')} `;
}

function escapeRegex(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Word-boundary match that also works for aliases like "c++", "c#" and ".net"
// (no lookbehind, to stay safe on every JS engine).
const aliasPatterns = SKILLS.map(([name, ...aliases]) => ({
  name,
  re: new RegExp(`(?:^|[^a-z0-9+#.])(?:${aliases.map(escapeRegex).join('|')})(?=$|[^a-z0-9+#])`, 'i'),
}));

function stem(word: string): string {
  let w = word;
  if (w.length > 5 && w.endsWith('ing')) w = w.slice(0, -3);
  else if (w.length > 4 && w.endsWith('ies')) w = `${w.slice(0, -3)}y`;
  else if (w.length > 4 && w.endsWith('ed')) w = w.slice(0, -2);
  else if (w.length > 3 && w.endsWith('s') && !w.endsWith('ss')) w = w.slice(0, -1);
  return w;
}

function tokens(text: string): string[] {
  return (text.toLowerCase().match(/[a-z][a-z0-9+#.-]*[a-z0-9+#]|[a-z]/g) ?? []).filter(
    (t) => t.length >= 3 && !STOPWORDS.has(t) && !/^\d/.test(t),
  );
}

function termCounts(text: string): Map<string, number> {
  const counts = new Map<string, number>();
  for (const t of tokens(text)) {
    const s = stem(t);
    counts.set(s, (counts.get(s) ?? 0) + 1);
  }
  return counts;
}

// ---------- skill detection ----------

const REQUIRED_RE = /(require|must|essential|qualification|what you('ll)? need|you (will )?have|you bring|minimum|mandatory|key skills)/i;
const NICE_RE = /(nice to have|nice-to-have|bonus|preferred|a plus|is a plus|desirable|good to have|advantage|ideally|not required|optional)/i;
const RESP_RE = /(responsibilit|what you('ll)? do|the role|day to day|about (the|this) (role|job))/i;

const RANK: Record<Importance, number> = { nice: 1, normal: 2, required: 3 };

/** Skills found in a job post, each with how important the post makes it. */
export function jobSkills(job: string): SkillHit[] {
  const found = new Map<string, Importance>();
  let section: Importance = 'normal';
  for (const rawLine of job.split(/\n|[.;]\s+(?=[A-Z])/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const isHeading = line.length < 60 && !/[.]$/.test(line) && /:$|^[A-Z][^.]*$/.test(line);
    if (isHeading) {
      if (NICE_RE.test(line)) section = 'nice';
      else if (REQUIRED_RE.test(line)) section = 'required';
      else if (RESP_RE.test(line)) section = 'normal';
    }
    let importance: Importance = section;
    if (NICE_RE.test(line)) importance = 'nice';
    else if (REQUIRED_RE.test(line) && !isHeading) importance = 'required';

    const text = normalise(line);
    for (const { name, re } of aliasPatterns) {
      if (!re.test(text)) continue;
      const prev = found.get(name);
      if (!prev || RANK[importance] > RANK[prev]) found.set(name, importance);
    }
  }
  return [...found].map(([name, importance]) => ({ name, importance }));
}

export function textSkills(text: string): Set<string> {
  const t = normalise(text);
  return new Set(aliasPatterns.filter(({ re }) => re.test(t)).map(({ name }) => name));
}

// ---------- experience ----------

export function yearsRequired(job: string): number | null {
  let best: number | null = null;
  const re = /(\d{1,2})\s*(?:\+|plus)?\s*(?:-|to)?\s*(?:\d{1,2})?\s*\+?\s*(?:years?|yrs?)(?:'s)?\s*(?:of\s+)?(?:[a-z/+#.-]+\s+){0,4}?(?:experience|exp\b)/gi;
  for (const m of job.matchAll(re)) {
    const n = Number(m[1]);
    if (n > 0 && n <= 20) best = best === null ? n : Math.max(best, n);
  }
  return best;
}

const EDU_LINE = /\b(education|university|college|school|bachelor|master|degree|diploma|phd|mba|b\.?sc?|m\.?sc?|b\.?s\.?|m\.?s\.?|bs|ms|ba|ma|matric|intermediate|o[- ]levels?|a[- ]levels?|gpa|cgpa)\b/i;
const SECTION_LINE = /^\s*(experience|work experience|employment|professional experience|projects|skills|certifications?|awards|languages|summary|profile|interests|references)\s*:?\s*$/i;

/** The CV without its education section and degree lines, so study years don't count as work. */
function withoutEducation(cv: string): string {
  const out: string[] = [];
  let inEducation = false;
  for (const line of cv.split('\n')) {
    if (/^\s*(education|academic background|qualifications)\s*:?\s*$/i.test(line)) inEducation = true;
    else if (SECTION_LINE.test(line)) inEducation = false;
    if (!inEducation && !EDU_LINE.test(line)) out.push(line);
  }
  return out.join('\n');
}

export function yearsInCv(fullCv: string, now = new Date()): number | null {
  const cv = withoutEducation(fullCv);
  // Explicit claims: "5 years of experience", "3+ years"
  let claimed: number | null = null;
  for (const m of cv.matchAll(/(\d{1,2})\s*\+?\s*(?:years?|yrs?)\b/gi)) {
    const n = Number(m[1]);
    if (n > 0 && n <= 40) claimed = Math.max(claimed ?? 0, n);
  }
  // Date ranges: "2019 - 2023", "Jan 2021 – Present"
  const thisYear = now.getFullYear();
  const ranges: [number, number][] = [];
  const rangeRe = /((?:19|20)\d{2})\s*(?:-|–|—|to|until)\s*((?:19|20)\d{2}|present|current|now|today|date)/gi;
  for (const m of cv.matchAll(rangeRe)) {
    const start = Number(m[1]);
    const end = /^\d/.test(m[2]) ? Number(m[2]) : thisYear;
    if (start <= end && end <= thisYear + 1) ranges.push([start, end]);
  }
  let spanned: number | null = null;
  if (ranges.length) {
    // Merge overlapping ranges so parallel jobs aren't double-counted.
    ranges.sort((a, b) => a[0] - b[0]);
    let total = 0;
    let [s, e] = ranges[0];
    for (const [rs, re] of ranges.slice(1)) {
      if (rs <= e) e = Math.max(e, re);
      else {
        total += e - s;
        [s, e] = [rs, re];
      }
    }
    total += e - s;
    spanned = Math.max(total, 0);
  }
  if (claimed === null && spanned === null) return null;
  return Math.max(claimed ?? 0, spanned ?? 0);
}

// ---------- title ----------

export function guessJobTitle(job: string): string | null {
  for (const raw of job.split('\n')) {
    const line = raw.replace(/^(job title|title|position|role)\s*[:\-]\s*/i, '').trim();
    if (!line) continue;
    if (line.length <= 70 && !/[.!?]$/.test(line) && /[a-z]/i.test(line)) return line;
    break;
  }
  const m = job.match(/(?:hiring|looking for|seeking)\s+(?:an?\s+)?((?:[A-Z][\w+#./-]*\s?){1,5})/);
  return m ? m[1].trim() : null;
}

function titleMatches(title: string, cv: string): boolean {
  const cvSkills = textSkills(cv);
  for (const s of textSkills(title)) if (!cvSkills.has(s)) return false;
  const words = tokens(title.replace(/\(.*?\)/g, '')).filter(
    (w) => !['senior', 'junior', 'lead', 'mid', 'level', 'intern', 'remote', 'contract', 'freelance'].includes(w),
  );
  if (!words.length) return true;
  const cvTerms = termCounts(cv);
  const hit = words.filter((w) => cvTerms.has(stem(w))).length;
  return hit / words.length >= 0.6;
}

// ---------- main ----------

export function matchCv(cv: string, job: string): MatchResult {
  const needed = jobSkills(job);
  const have = textSkills(cv);

  // Skills: required count 3x, normal 2x, nice-to-have 1x.
  let gotWeight = 0;
  let totalWeight = 0;
  const matchedSkills: SkillHit[] = [];
  const missingRequired: string[] = [];
  const missingOther: string[] = [];
  for (const s of needed) {
    const w = RANK[s.importance];
    totalWeight += w;
    if (have.has(s.name)) {
      gotWeight += w;
      matchedSkills.push(s);
    } else if (s.importance === 'required') missingRequired.push(s.name);
    else missingOther.push(s.name);
  }
  const neededNames = new Set(needed.map((s) => s.name));
  const extraSkills = [...have].filter((n) => !neededNames.has(n));
  const skillScore = totalWeight ? gotWeight / totalWeight : null;

  // Keywords: how much of the job's vocabulary the CV uses (weighted by how often the job repeats it).
  const jobTerms = termCounts(job);
  const cvTerms = termCounts(cv);
  const skillWords = new Set(
    SKILLS.flatMap(([, ...aliases]) => aliases).flatMap((a) => a.split(/\s+/)).map(stem),
  );
  let kwHit = 0;
  let kwTotal = 0;
  const missingKw: [string, number][] = [];
  for (const [term, n] of jobTerms) {
    const w = Math.min(n, 4);
    kwTotal += w;
    if (cvTerms.has(term)) kwHit += w;
    else if (!skillWords.has(term) && term.length >= 4) missingKw.push([term, n]);
  }
  const keywordScore = kwTotal ? Math.min(1, kwHit / kwTotal / 0.6) : 0; // 60% vocabulary overlap counts as full marks
  missingKw.sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
  // Show the job's own spelling of each missing word.
  const jobWords = tokens(job);
  const missingKeywords = missingKw
    .slice(0, 6)
    .map(([term]) => jobWords.find((w) => stem(w) === term) ?? term);

  // Title
  const jobTitle = guessJobTitle(job);
  const titleInCv = jobTitle ? titleMatches(jobTitle, cv) : true;

  // Experience
  const yrsReq = yearsRequired(job);
  const yrsCv = yearsInCv(cv);
  const expScore = yrsReq === null ? 1 : yrsCv === null ? 0.5 : Math.min(1, yrsCv / yrsReq);

  const parts: MatchResult['parts'] = [];
  if (skillScore !== null) parts.push({ label: 'Skills', score: skillScore, weight: 60 });
  parts.push({ label: 'Keywords', score: keywordScore, weight: skillScore === null ? 70 : 20 });
  parts.push({ label: 'Job title', score: titleInCv ? 1 : 0, weight: 10 });
  parts.push({ label: 'Experience', score: expScore, weight: skillScore === null ? 20 : 10 });
  const weightSum = parts.reduce((a, p) => a + p.weight, 0);
  let score = Math.round((parts.reduce((a, p) => a + p.score * p.weight, 0) / weightSum) * 100);
  // A CV missing several must-haves rarely gets through a screen, whatever else it has.
  if (missingRequired.length >= 3) score = Math.min(score, 55);

  const verdict =
    score >= 80 ? 'Strong match' : score >= 65 ? 'Good match' : score >= 45 ? 'Partial match' : 'Weak match';

  const cvWordCount = (cv.match(/\S+/g) ?? []).length;
  const tips = buildTips({
    cv,
    cvWordCount,
    missingRequired,
    missingOther,
    missingKeywords,
    jobTitle,
    titleInCv,
    yrsReq,
    yrsCv,
    neededCount: needed.length,
  });

  return {
    score,
    verdict,
    parts: parts.map((p) => ({ ...p, score: Math.round(p.score * 100) })),
    matchedSkills,
    missingRequired,
    missingOther,
    extraSkills,
    missingKeywords,
    jobTitle,
    titleInCv,
    yearsRequired: yrsReq,
    yearsInCv: yrsCv,
    tips,
    cvWordCount,
  };
}

function buildTips(p: {
  cv: string;
  cvWordCount: number;
  missingRequired: string[];
  missingOther: string[];
  missingKeywords: string[];
  jobTitle: string | null;
  titleInCv: boolean;
  yrsReq: number | null;
  yrsCv: number | null;
  neededCount: number;
}): string[] {
  const tips: string[] = [];
  if (p.missingRequired.length) {
    tips.push(
      `If you have ${list(p.missingRequired.slice(0, 3))}, name ${p.missingRequired.length > 1 ? 'them' : 'it'} in your skills and in a bullet that shows where you used ${p.missingRequired.length > 1 ? 'them' : 'it'}. Screeners look for these first.`,
    );
  }
  if (p.jobTitle && !p.titleInCv) {
    tips.push(`Use the job's own title, "${p.jobTitle}", in your headline or summary if it honestly fits your experience.`);
  }
  if (p.missingOther.length) {
    tips.push(`Worth adding if true: ${list(p.missingOther.slice(0, 4))}.`);
  }
  if (p.missingKeywords.length) {
    tips.push(`The job uses words your CV doesn't: ${list(p.missingKeywords.slice(0, 4).map((k) => `"${k}"`))}. Mirror its wording where it describes what you did.`);
  }
  if (p.yrsReq !== null && p.yrsCv !== null && p.yrsCv < p.yrsReq) {
    tips.push(`The post asks for ${p.yrsReq}+ years and your CV shows about ${p.yrsCv}. Count internships, freelance and project work with dates.`);
  } else if (p.yrsReq !== null && p.yrsCv === null) {
    tips.push(`The post asks for ${p.yrsReq}+ years. Add dates (e.g. "2022 - Present") to each role so your experience can be counted.`);
  }
  if (!/[\w.+-]+@[\w-]+\.[\w.]+/.test(p.cv)) tips.push('Add your email address. Your CV has none.');
  if (!/(\+?\d[\d\s()-]{8,}\d)/.test(p.cv)) tips.push('Add a phone number.');
  if (!/\d+\s*%|\$\s?\d|\d+\s*(x|k|m)\b|\b\d{2,}\b\s+(users|clients|customers|projects|people|orders|downloads)/i.test(p.cv)) {
    tips.push('Add numbers to your results (users, %, time saved, revenue). Quantified bullets get more callbacks.');
  }
  if (p.cvWordCount < 200) tips.push(`Your CV is short (${p.cvWordCount} words). Aim for 350-800 words for most roles.`);
  else if (p.cvWordCount > 1100) tips.push(`Your CV is long (${p.cvWordCount} words). Cut older or unrelated roles to keep it to about two pages.`);
  if (p.neededCount === 0) {
    tips.push('No specific skills were recognised in this job post, so the score leans on shared wording. Paste the full post, including requirements.');
  }
  return tips;
}

function list(items: string[]): string {
  if (items.length <= 1) return items.join('');
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}
