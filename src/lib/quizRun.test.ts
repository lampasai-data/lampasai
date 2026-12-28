import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Question } from "../data/types";
import { FREE_QUESTION_LIMIT } from "./freeQuota";
import {
  EMPTY_DRAFT,
  RUN_MAX_AGE_MS,
  buildRunQueue,
  canValidate,
  countSteps,
  domainScores,
  draftFor,
  formatTime,
  gradeAnswer,
  loadPersistedRun,
  nextPosition,
  savePersistedRun,
  skipInQueue,
  togglePick,
  type PersistedRun,
} from "./quizRun";

const text = (s: string) => ({ fr: s, en: s });
const texts = (...s: string[]) => s.map(text);
const question = (q: Partial<Question>): Question => ({ id: "q", question: text("?"), ...q });

const single = question({ options: texts("a", "b", "c"), correctIndexes: [1] });
const double = question({ options: texts("a", "b", "c", "d"), correctIndexes: [0, 2] });
const order = question({ type: "order", options: texts("a", "b", "c"), correctOrder: [2, 0, 1] });
const match = question({
  type: "match",
  pool: texts("a", "b", "c"),
  targets: [
    { label: text("1"), correctPoolIndex: 2 },
    { label: text("2"), correctPoolIndex: 0 },
  ],
});
const hotspot = question({
  type: "hotspot",
  blanks: [
    { options: texts("a", "b"), correctIndex: 1 },
    { options: texts("a", "b"), correctIndex: 0 },
  ],
});

describe("gradeAnswer", () => {
  it("gives 5 points for a right single choice, 0 for a wrong one", () => {
    expect(gradeAnswer(single, { picked: [1] })).toEqual({ correct: true, points: 5 });
    expect(gradeAnswer(single, { picked: [0] })).toEqual({ correct: false, points: 0 });
  });

  it("needs every right option, in any order, and credits each one", () => {
    expect(gradeAnswer(double, { picked: [2, 0] })).toEqual({ correct: true, points: 10 });
    expect(gradeAnswer(double, { picked: [0, 1] })).toEqual({ correct: false, points: 5 });
  });

  it("credits each item at its right place", () => {
    expect(gradeAnswer(order, { order: [2, 0, 1] })).toEqual({ correct: true, points: 15 });
    expect(gradeAnswer(order, { order: [2, 1, 0] })).toEqual({ correct: false, points: 5 });
  });

  it("credits each right target and blank", () => {
    expect(gradeAnswer(match, { match: [2, 0] })).toEqual({ correct: true, points: 10 });
    expect(gradeAnswer(match, { match: [2, 1] })).toEqual({ correct: false, points: 5 });
    expect(gradeAnswer(hotspot, { hotspot: [1, 0] })).toEqual({ correct: true, points: 10 });
    expect(gradeAnswer(hotspot, { hotspot: [0, 0] })).toEqual({ correct: false, points: 5 });
  });

  it("never counts an empty answer as right", () => {
    for (const q of [single, double, order, match, hotspot]) expect(gradeAnswer(q, {})).toEqual({ correct: false, points: 0 });
  });
});

describe("answering", () => {
  it("caps the selection at the number of right answers", () => {
    expect(togglePick(double, [0], 1)).toEqual([0, 1]);
    expect(togglePick(double, [0, 1], 3)).toEqual([0, 1]);
    expect(togglePick(double, [0, 1], 0)).toEqual([1]);
  });

  it("only validates a complete answer", () => {
    expect(canValidate(double, { ...EMPTY_DRAFT, picked: [0] })).toBe(false);
    expect(canValidate(double, { ...EMPTY_DRAFT, picked: [0, 1] })).toBe(true);
    expect(canValidate(match, { ...EMPTY_DRAFT, match: [2, null] })).toBe(false);
    expect(canValidate(hotspot, { ...EMPTY_DRAFT, hotspot: [1, 1] })).toBe(true);
  });

  it("starts a question blank and restores a recorded answer", () => {
    expect(draftFor(match, undefined, EMPTY_DRAFT).match).toEqual([null, null]);
    expect([...draftFor(order, undefined, EMPTY_DRAFT).order].sort()).toEqual([0, 1, 2]);
    expect(draftFor(hotspot, { hotspot: [0, 1] }, EMPTY_DRAFT).hotspot).toEqual([0, 1]);
  });
});

describe("buildRunQueue", () => {
  const bank = Array.from({ length: 60 }, (_, i) => question({ examOnly: i >= 30, domain: i % 2 ? "odd" : "even" }));
  const draw = (o: Partial<Parameters<typeof buildRunQueue>[1]>) => buildRunQueue(bank, { mode: "exam", domains: [], hasAccess: true, count: null, ...o });

  it("never draws an exam question in training", () => {
    const queue = draw({ mode: "training", hasAccess: false });
    expect(queue).toHaveLength(FREE_QUESTION_LIMIT);
    expect(queue.every((i) => !bank[i].examOnly)).toBe(true);
  });

  it("caps a run without access to the free quota, whatever is asked", () => {
    expect(draw({ hasAccess: false, count: 60 })).toHaveLength(FREE_QUESTION_LIMIT);
  });

  it("draws the whole bank once with access, or the number asked", () => {
    expect([...draw({})].sort((a, b) => a - b)).toEqual(bank.map((_, i) => i));
    expect(new Set(draw({ count: 40 })).size).toBe(40);
  });

  it("keeps to the rubrics selected", () => {
    const queue = draw({ domains: ["odd"] });
    expect(queue).toHaveLength(30);
    expect(queue.every((i) => bank[i].domain === "odd")).toBe(true);
  });

  it("offers the counts by 20", () => {
    expect(countSteps(53)).toEqual([20, 40, 53]);
    expect(countSteps(0)).toEqual([]);
  });
});

describe("moving through the run", () => {
  it("goes back to the first unanswered question at the end", () => {
    expect(nextPosition([5, 6, 7], 0, {})).toBe(1);
    expect(nextPosition([5, 6, 7], 2, { 5: true, 7: false })).toBe(1);
    expect(nextPosition([5, 6], 1, { 5: true, 6: true })).toBe(1);
  });

  it("sends a skipped question to the end", () => {
    expect(skipInQueue([5, 6, 7], 0)).toEqual([6, 7, 5]);
  });
});

describe("result", () => {
  it("scores each rubric, weakest first, without the unknown ones", () => {
    const bank = ["prepare-data", "prepare-data", "model-data", "gone", undefined].map((domain) => question({ domain }));
    const rows = domainScores("power-bi", bank, { 0: true, 1: false, 2: true, 3: true, 4: true });
    expect(rows.map((r) => [r.key, r.correct, r.total, r.pct])).toEqual([
      ["prepare-data", 1, 2, 50],
      ["model-data", 1, 1, 100],
    ]);
  });

  it("formats a duration", () => {
    expect([0, 65, 3600, 3725].map(formatTime)).toEqual(["0:00", "1:05", "1:00:00", "1:02:05"]);
  });
});

describe("resuming a run", () => {
  const run = { slug: "power-bi", totalQuestions: 60, mode: "exam", queue: [1, 2], pos: 1 } as Omit<PersistedRun, "savedAt">;
  beforeEach(() => sessionStorage.clear());
  afterEach(() => vi.useRealTimers());

  it("gives back the run saved", () => {
    savePersistedRun(run);
    expect(loadPersistedRun("power-bi", 60)).toMatchObject(run);
  });

  it("drops a run too old or from another set of questions", () => {
    savePersistedRun(run);
    expect(loadPersistedRun("power-bi", 61)).toBeNull();
    vi.useFakeTimers({ now: Date.now() });
    savePersistedRun(run);
    vi.advanceTimersByTime(RUN_MAX_AGE_MS + 1);
    expect(loadPersistedRun("power-bi", 60)).toBeNull();
  });

  it("survives a damaged storage", () => {
    sessionStorage.setItem("lampasai_quiz_run:power-bi", "{oops");
    expect(loadPersistedRun("power-bi", 60)).toBeNull();
  });
});
