// Courses (Git, Linux…): chapters of steps, each step a web slide or a short
// quiz. The content lives in src/data/courses/<slug>.json for now, loaded on
// demand so it stays out of the main bundle; it will move to the database
// when courses get their access rules (account, class code, payment).

export type Block =
  | { p: string }
  | { ul: string[] }
  | { steps: string[] }
  | { cmds: { cmd: string; desc: string }[] }
  | { terminal: ({ cmd: string } | { out: string })[] }
  | { code: string; title?: string }
  | { compare: { title: string; tone?: "ok" | "warn" | "neutral"; items: string[] }[] }
  | { timeline: { when: string; text: string }[] }
  | { cards: { title: string; text: string }[] }
  | { callout: string; tone?: "tip" | "warn" }
  | { diagram: string }
  /** A screenshot, enlarged on click. Several ones become tabs. */
  | { shot: Shot }
  | { shots: (Shot & { label: string; text?: string })[] }
  /** "Dans ce chapitre" box, at the start of a chapter. */
  | { goals: string[] }
  /** "À retenir" box, at the end of a chapter. */
  | { takeaways: string[] }
  /** A question to think about, with the answer revealed on demand. */
  | { reveal: { q: string; a: string } }
  /** Hands-on exercise: the reader types a command, which is checked. */
  | { try: TryExercise }
  /** A file to download (public/), used in the exercises. */
  | { download: FileLink };

export interface Shot {
  src: string;
  w: number;
  h: number;
  alt: string;
  caption?: string;
}

export interface FileLink {
  href: string;
  label: string;
  desc: string;
}

export interface TryExercise {
  task: string;
  /** What is typed: a shell command by default, or a DAX / Power Query formula. */
  lang?: "dax" | "m";
  /** Accepted answers, compared after normalising spaces and quotes; a "re:" prefix makes it a regular expression. */
  answers: string[];
  hint: string;
  /** Shown once solved (or when the solution is revealed). */
  explain: string;
}

export interface QuizQuestion {
  q: string;
  options: string[];
  /** Indexes of the correct options (several for a multiple-answer question). */
  answer: number[];
  explanation: string;
}

export interface SlideStep {
  id: string;
  kind?: "slide";
  title: string;
  /** Short label (2-3 words) for the outline, which shows one line per step. */
  nav?: string;
  layout?: "cover";
  blocks: Block[];
}

export interface QuizStep {
  id: string;
  kind: "quiz";
  title: string;
  /** Short label (2-3 words) for the outline, which shows one line per step. */
  nav?: string;
  questions: QuizQuestion[];
}

export type CourseStep = SlideStep | QuizStep;

export interface Course {
  slug: string;
  title: string;
  subtitle: string;
  level: string;
  duration: string;
  author?: string;
  /** A long course is split into parts, each opening on its own cover page; a chapter names its part. */
  parts?: CoursePart[];
  chapters: { id: string; title: string; part?: string; steps: CourseStep[] }[];
}

export interface CoursePart {
  id: string;
  title: string;
  text: string;
  duration: string;
}

const SOURCES: Record<string, () => Promise<{ default: unknown }>> = {
  git: () => import("../data/courses/git.json"),
  linux: () => import("../data/courses/linux.json"),
  "power-bi": () => import("../data/courses/power-bi.json"),
};

/** Every course available, in catalogue order. */
export const COURSE_SLUGS = Object.keys(SOURCES);

export async function loadCourse(slug: string): Promise<Course | null> {
  const source = SOURCES[slug];
  if (!source) return null;
  return (await source()).default as Course;
}

/** Every step of a course in reading order, with its chapter. */
export function flattenSteps(course: Course) {
  return course.chapters.flatMap((chapter, c) =>
    chapter.steps.map((step) => ({ step, chapter, chapterIndex: c }))
  );
}

// Where the reader stopped and which steps they've seen, per course, kept in
// the browser until progress is stored on the account.
const key = (slug: string) => `lampasai-course-${slug}`;

export interface CourseProgress {
  last: string;
  seen: string[];
}

export function readProgress(slug: string): CourseProgress | null {
  try {
    const raw = localStorage.getItem(key(slug));
    return raw ? (JSON.parse(raw) as CourseProgress) : null;
  } catch {
    return null;
  }
}

/**
 * The step to reopen: where the reader stopped, never the presentation page
 * (the first step). Without a known position, the furthest step seen.
 */
export function resumeStep(steps: { step: { id: string } }[], progress: { last: string | null; seen: string[] } | null): string | null {
  if (!progress) return null;
  const ids = steps.map((s) => s.step.id);
  if (progress.last && ids.indexOf(progress.last) > 0) return progress.last;
  const furthest = Math.max(...progress.seen.map((id) => ids.indexOf(id)), 0);
  return furthest > 0 ? ids[furthest] : null;
}

/** `first`: the presentation page, seen by anyone further in the course. */
export function saveProgress(slug: string, stepId: string, first?: string) {
  try {
    const prev = readProgress(slug);
    const seen = new Set(prev?.seen ?? []);
    if (first) seen.add(first);
    seen.add(stepId);
    localStorage.setItem(key(slug), JSON.stringify({ last: stepId, seen: [...seen] }));
  } catch {
    // storage full or disabled: the course still works, it just won't resume
  }
}

// Quiz scores, kept per course (best attempt per quiz) until they move to the
// account. A chapter quiz is passed with at least 2/3 of correct answers, which
// unlocks the next chapter; the course is passed with 80% over all its quizzes.
export const QUIZ_PASS_RATIO = 2 / 3;
export const COURSE_PASS_RATIO = 0.8;

export type QuizResults = Record<string, { score: number; total: number }>;

/** Correct answers needed to pass a quiz of `total` questions (2 of 3, 3 of 4). */
export const quizThreshold = (total: number) => Math.ceil(total * QUIZ_PASS_RATIO - 1e-9);

export const quizPassed = (r?: { score: number; total: number }) => Boolean(r && r.score >= quizThreshold(r.total));

const quizKey = (slug: string) => `lampasai-course-${slug}-quiz`;

export function readQuizResults(slug: string): QuizResults {
  try {
    return JSON.parse(localStorage.getItem(quizKey(slug)) ?? "{}") as QuizResults;
  } catch {
    return {};
  }
}

/** Records an attempt, keeping the best score, and returns all the course's results. */
export function saveQuizResult(slug: string, quizId: string, score: number, total: number): QuizResults {
  const results = readQuizResults(slug);
  const prev = results[quizId];
  if (!prev || score >= prev.score) results[quizId] = { score, total };
  try {
    localStorage.setItem(quizKey(slug), JSON.stringify(results));
  } catch {
    // not remembered, the course still works
  }
  return results;
}

/** Replaces the whole list of done steps (labs let the learner untick one). */
export function writeProgress(slug: string, seen: string[], last: string) {
  try {
    localStorage.setItem(key(slug), JSON.stringify({ last, seen }));
  } catch {
    // not remembered in this browser
  }
}
