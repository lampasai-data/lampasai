// Courses (Git, Linux…): chapters of steps, each step a web slide or a short
// quiz. The site only ships their outline (titles and presentation page,
// src/data/outlines, written by the build). Lessons come from the database, for
// a signed-in account (migration 073), and each answer or solution only when
// asked for. After editing src/data/courses: node scripts/publish-courses.mjs

import type { Job } from "../components/course/People";
import type { Lang } from "../i18n";
import { supabase } from "./supabase";
import type { Lab } from "./labs";

export type Block =
  | { p: string; /** Kept on one line where the screen allows it: the length of the text, in multiples of its size. */ oneLine?: number }
  /** `arts`: an icon per line, on a presentation page (CoverIcon). */
  | { ul: string[]; arts?: string[] }
  | { steps: string[] }
  | { cmds: { cmd: string; desc: string }[] }
  | { terminal: ({ cmd: string } | { out: string })[] }
  | { code: string; title?: string }
  | { compare: { title: string; /** Their photo, above the title. */ reader?: Job; items: string[] }[] }
  | { timeline: { when: string; text: string; /** Its drawing: the dates are then laid out side by side (HistoryStrip.tsx). */ art?: string }[] }
  | { cards: { title: string; text: string; /** Its drawing, above the title (CardArt.tsx). */ art?: string }[] }
  | { callout: string; tone?: "tip" | "warn" }
  | { diagram: string }
  /** A screenshot, enlarged on click. Several ones become tabs. */
  | { shot: Shot }
  | { shots: (Shot & { label: string; text?: string })[] }
  /** The pages of one report, side by side: swipe or use the arrows. */
  | { slides: (Shot & { label: string; text: string })[] }
  /** A photo of the scene (4:3, public/), next to the block that explains it. */
  | { photo: { src: string; alt: string }; beside: Block }
  /** "Ce que tu vas apprendre" box, at the start of a chapter. */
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
  /** How many options to pick. */
  pick: number;
}

/** What the server sends once a question is answered. */
export interface QuizAnswer {
  /** Indexes of the correct options. */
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
  /** Only the titles and the presentation page: the lessons are not in it. */
  outline?: true;
  title: string;
  subtitle: string;
  level: string;
  duration: string;
  author?: string;
  /** A long course is split into parts, each opening on its own cover page; a chapter names its part. */
  parts?: CoursePart[];
  chapters: { id: string; title: string; part?: string; steps: CourseStep[] }[];
  /** The lab closing a course without parts, on its presentation page. */
  practice?: { text: string };
}

export interface CoursePart {
  id: string;
  title: string;
  text: string;
  duration: string;
  /** The lab closing this part, with its own duration, not counted in the one above. */
  practice?: { text: string; duration: string };
}

/** Every course available, in catalogue order. */
export const COURSE_SLUGS = ["git", "linux", "power-bi"];

const OUTLINES: Record<Lang, () => Promise<{ default: unknown }>> = {
  fr: () => import("../data/outlines/fr.json"),
  en: () => import("../data/outlines/en.json"),
};
export async function loadOutline<T extends Course | Lab>(slug: string, lang: Lang): Promise<T | null> {
  return ((await OUTLINES[lang]()).default as Record<string, T>)[slug] ?? null;
}

/** Titles, steps and presentation page: enough for a list, a progress count or a signed-out visitor. */
export const courseOutline = (slug: string, lang: Lang = "fr") => loadOutline<Course>(slug, lang);

const pause = (ms: number) => new Promise((r) => window.setTimeout(r, ms));

/** A read on the database, tried a second time when the network fails. */
async function ask<T>(fn: string, args: Record<string, unknown>): Promise<T> {
  if (!supabase) throw new Error("no database");
  for (let i = 0; ; i++) {
    const { data, error } = await supabase.rpc(fn, args);
    if (!error && data !== null) return data as T;
    if (i > 0) throw error ?? new Error(`${fn}: nothing`);
    await pause(700);
  }
}

// Kept for this visit, so going back to a course or a lab is instant.
const received = new Map<string, unknown>();
/** The lessons of a course, or a lab. Needs a signed-in account; throws when it can't be read. */
export async function loadContent<T extends Course | Lab>(slug: string, lang: Lang): Promise<T> {
  const id = `${slug}:${lang}`;
  if (!received.has(id)) received.set(id, await ask<T>("course_content", { p_slug: slug, p_lang: lang }));
  return received.get(id) as T;
}
/** The next loadContent asks the server again. */
export const forgetContent = (slug: string, lang: Lang) => void received.delete(`${slug}:${lang}`);

/** A whole course (signed in), or null when there is no such course. */
export const loadCourse = async (slug: string, lang: Lang = "fr") => (COURSE_SLUGS.includes(slug) ? loadContent<Course>(slug, lang) : null);

/** The answer of one quiz question, or (index 0) the solution of a lab task. */
export const courseAnswer = <T,>(slug: string, lang: Lang, key: string, index = 0) =>
  ask<T>("course_answer", { p_slug: slug, p_lang: lang, p_key: key, p_index: index });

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

/**
 * The same inside one part (steps `first` to `last`, its presentation page
 * being the first): null while nothing after that page has been opened.
 */
export function resumeInPart(steps: { step: { id: string } }[], part: { first: number; last: number }, progress: { last: string | null; seen: string[] } | null): string | null {
  return resumeStep(steps.slice(part.first, part.last + 1), progress);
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

/**
 * How far a course is, from 0 to 100: pages read and quizzes passed. A passed
 * quiz closes its chapter, even with a page skipped. 100 only once the course is passed.
 */
export function coursePercent(course: { chapters: { steps: { id: string; kind?: string }[] }[] }, seen: string[], quiz: QuizResults, passed: boolean): number {
  if (passed) return 100;
  const read = new Set(seen);
  let done = 0;
  let total = 0;
  course.chapters.forEach((chapter, c) => {
    const closed = chapter.steps.some((s) => s.kind === "quiz") && chapter.steps.every((s) => s.kind !== "quiz" || quizPassed(quiz[s.id]));
    chapter.steps.forEach((s, i) => {
      if (c === 0 && i === 0) return; // the presentation page
      total++;
      if (closed || (s.kind === "quiz" ? quizPassed(quiz[s.id]) : read.has(s.id))) done++;
    });
  });
  return total ? Math.min(99, Math.round((done / total) * 100)) : 0;
}
