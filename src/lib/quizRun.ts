// The rules of a quiz run - which questions are drawn, how an answer is
// graded, what is kept to resume later - without anything about the screen.
// Tested in quizRun.test.ts.

import { findDomain } from "../data/certificationDomains";
import type { LocalizedText, Question } from "../data/types";
import { FREE_QUESTION_LIMIT } from "./freeQuota";

export type QuizMode = "training" | "exam";

// Points are awarded per correct sub-answer, not per question: a 2-answer
// pick question is worth 10 (5 x 2), a 4-item ordering question 20 (5 x 4),
// and each is credited proportionally to how many sub-answers were correct
// (e.g. 1 correct out of 2 picks = 5).
export const POINTS_PER_CORRECT_ANSWER = 5;
export const EXAM_SECONDS_PER_QUESTION = 60;

/** The answer recorded for a question; only the field of its type is set. */
export type AnswerLog = {
  picked?: number[];
  order?: number[];
  match?: (number | null)[];
  hotspot?: (number | null)[];
};

/** The answer being given to the current question, before it is recorded. */
export type AnswerDraft = Required<AnswerLog>;

export const EMPTY_DRAFT: AnswerDraft = { picked: [], order: [], match: [], hotspot: [] };

export function shuffledIndexes(length: number) {
  const arr = Array.from({ length }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// ---- Drawing the questions ----

/** Questions a rubric selection offers; no rubric selected = the whole bank. */
export const inDomains = (question: Question, domains: string[]) =>
  domains.length === 0 || domains.includes(question.domain ?? "");

/**
 * A fresh, shuffled run. Training runs never draw questions flagged "exam
 * only"; exam runs draw from the full bank. Without access to the
 * certification the run is capped to the free quota; with it, it takes every
 * eligible question, or the number chosen.
 */
export function buildRunQueue(
  questions: Question[],
  { mode, domains, hasAccess, count }: { mode: QuizMode; domains: string[]; hasAccess: boolean; count: number | null },
): number[] {
  const shuffled = questions
    .map((_, i) => i)
    .filter((i) => mode === "exam" || !questions[i].examOnly)
    .filter((i) => inDomains(questions[i], domains))
    .map((i) => ({ i, r: Math.random() }))
    .sort((a, b) => a.r - b.r)
    .map(({ i }) => i);
  if (!hasAccess) return shuffled.slice(0, FREE_QUESTION_LIMIT);
  return count ? shuffled.slice(0, count) : shuffled;
}

/** Numbers of questions offered for an exam: by 20, up to the whole pool. */
export const countSteps = (poolCount: number) =>
  Array.from({ length: Math.ceil(poolCount / 20) }, (_, i) => Math.min((i + 1) * 20, poolCount));

// ---- Moving through the run ----

/**
 * Position after the current question. Past the end of the queue - which
 * happens after jumping into the skipped questions parked there - it goes back
 * to the first question still unanswered instead of getting stuck.
 */
export function nextPosition(queue: number[], pos: number, results: Record<number, boolean>) {
  if (pos + 1 < queue.length) return pos + 1;
  const nextUnanswered = queue.findIndex((qi) => results[qi] === undefined);
  return nextUnanswered !== -1 ? nextUnanswered : pos;
}

/** The queue once the question at `pos` is skipped: it goes to the end. */
export function skipInQueue(queue: number[], pos: number) {
  const next = [...queue];
  const [current] = next.splice(pos, 1);
  next.push(current);
  return next;
}

// ---- Answering ----

/** The draft for a question: its recorded answer if it has one, else a blank. */
export function draftFor(question: Question, log: AnswerLog | undefined, previous: AnswerDraft): AnswerDraft {
  return {
    picked: log?.picked ?? [],
    order: question.type === "order" ? (log?.order ?? shuffledIndexes(question.options?.length ?? 0)) : previous.order,
    match:
      question.type === "match" ? (log?.match ?? new Array(question.targets?.length ?? 0).fill(null)) : previous.match,
    hotspot:
      question.type === "hotspot"
        ? (log?.hotspot ?? new Array(question.blanks?.length ?? 0).fill(null))
        : previous.hotspot,
  };
}

/** The part of the draft that answers this type of question. */
export function answerOf(question: Question, draft: AnswerDraft): AnswerLog {
  if (question.type === "order") return { order: draft.order };
  if (question.type === "match") return { match: draft.match };
  if (question.type === "hotspot") return { hotspot: draft.hotspot };
  return { picked: draft.picked };
}

/** A single-choice question is graded on click; the others have a button. */
export const needsValidateButton = (question: Question) =>
  (question.correctIndexes?.length ?? 0) > 1 ||
  question.type === "order" ||
  question.type === "match" ||
  question.type === "hotspot";

/** Whether the answer is complete enough to be graded. */
export function canValidate(question: Question, draft: AnswerDraft) {
  const filled = (values: (number | null)[]) => values.length > 0 && values.every((v) => v !== null);
  if (question.type === "order") return true;
  if (question.type === "match") return filled(draft.match);
  if (question.type === "hotspot") return filled(draft.hotspot);
  return draft.picked.length === (question.correctIndexes?.length ?? 1);
}

/**
 * Picks or unpicks an option. The selection is capped at the number of correct
 * answers (the "Sélectionne N" hint): deselect one to swap it for another.
 */
export function togglePick(question: Question, picked: number[], option: number) {
  if (picked.includes(option)) return picked.filter((v) => v !== option);
  if (picked.length >= (question.correctIndexes?.length ?? 1)) return picked;
  return [...picked, option];
}

/**
 * Grades an answer. `correct` needs every part right; the points are credited
 * for each right part even when the question as a whole is wrong.
 */
export function gradeAnswer(question: Question, answer: AnswerLog): { correct: boolean; points: number } {
  let right: number;
  let correct: boolean;
  if (question.type === "order") {
    const expected = question.correctOrder ?? [];
    const order = answer.order ?? [];
    right = order.filter((v, i) => v === expected[i]).length;
    correct = order.length === expected.length && right === expected.length;
  } else if (question.type === "match") {
    const targets = question.targets ?? [];
    right = targets.filter((target, i) => answer.match?.[i] === target.correctPoolIndex).length;
    correct = right === targets.length;
  } else if (question.type === "hotspot") {
    const blanks = question.blanks ?? [];
    right = blanks.filter((blank, i) => answer.hotspot?.[i] === blank.correctIndex).length;
    correct = right === blanks.length;
  } else {
    const expected = question.correctIndexes ?? [];
    const picked = answer.picked ?? [];
    right = picked.filter((i) => expected.includes(i)).length;
    correct = picked.length === expected.length && right === expected.length;
  }
  return { correct, points: right * POINTS_PER_CORRECT_ANSWER };
}

// ---- Result ----

export interface DomainScore {
  key: string;
  label: LocalizedText;
  correct: number;
  total: number;
  pct: number;
}

/**
 * Score per rubric, weakest first - that is the actionable order: the top row
 * is what to revise. Built from the answers actually given, so a run ended
 * early only reports the rubrics it reached. Questions without a rubric, or
 * with one the site no longer knows, are left out.
 */
export function domainScores(slug: string, questions: Question[], results: Record<number, boolean>): DomainScore[] {
  const tally = new Map<string, { correct: number; total: number }>();
  for (const [qi, correct] of Object.entries(results)) {
    const key = questions[Number(qi)]?.domain;
    if (!key) continue;
    const row = tally.get(key) ?? { correct: 0, total: 0 };
    row.total += 1;
    if (correct) row.correct += 1;
    tally.set(key, row);
  }
  return [...tally.entries()]
    .flatMap(([key, row]) => {
      const domain = findDomain(slug, key);
      return domain
        ? [{ key, label: domain.shortLabel, ...row, pct: Math.round((row.correct / row.total) * 100) }]
        : [];
    })
    .sort((a, b) => a.correct / a.total - b.correct / b.total);
}

export function formatTime(totalSeconds: number) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60)
    .toString()
    .padStart(h > 0 ? 2 : 1, "0");
  const s = (totalSeconds % 60).toString().padStart(2, "0");
  return h > 0 ? `${h}:${m}:${s}` : `${m}:${s}`;
}

// ---- Resuming a run after a refresh ----

export interface PersistedRun {
  slug: string;
  totalQuestions: number;
  mode: QuizMode | null;
  quickExamSetup: boolean;
  customCount: number | null;
  selectedDomains: string[];
  queue: number[];
  pos: number;
  flagged: number[];
  results: Record<number, boolean>;
  picked: number[];
  orderArrangement: number[];
  matchAssign: (number | null)[];
  hotspotPicks: (number | null)[];
  answerLog: Record<number, AnswerLog>;
  examEndsAt: number | null;
  /** Missing from a run saved before this field existed. */
  examRemaining?: number;
  examEnded: boolean;
  examPaused: boolean;
  elapsed: number;
  resultPoints: Record<number, number>;
  savedAt: number;
}

const runStorageKey = (slug: string) => `lampasai_quiz_run:${slug}`;

// A run left untouched for this long is treated as abandoned rather than
// "in progress" - without this, a tab left open for days/weeks (sessionStorage
// survives as long as the tab does) silently skips straight back into a
// long-forgotten run instead of showing the training/exam choice screen the
// user actually expects when they click "S'entraîner" again.
export const RUN_MAX_AGE_MS = 60 * 60 * 1000;

export function loadPersistedRun(slug: string, totalQuestions: number): PersistedRun | null {
  try {
    const raw = sessionStorage.getItem(runStorageKey(slug));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedRun;
    if (
      parsed.slug !== slug ||
      parsed.totalQuestions !== totalQuestions ||
      parsed.mode === null ||
      !parsed.savedAt ||
      Date.now() - parsed.savedAt > RUN_MAX_AGE_MS
    ) {
      sessionStorage.removeItem(runStorageKey(slug));
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function savePersistedRun(run: Omit<PersistedRun, "savedAt">) {
  try {
    sessionStorage.setItem(runStorageKey(run.slug), JSON.stringify({ ...run, savedAt: Date.now() }));
  } catch {
    // ignore storage errors (private browsing, quota, etc.)
  }
}

export function clearPersistedRun(slug: string) {
  try {
    sessionStorage.removeItem(runStorageKey(slug));
  } catch {
    // ignore
  }
}
