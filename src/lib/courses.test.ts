import { describe, expect, it } from "vitest";
import { coursePercent, resumeInPart, resumeStep } from "./courses";

const steps = ["home", "a", "b", "part2", "c", "d"].map((id) => ({ step: { id } }));
const part2 = { first: 3, last: 5 };

describe("where a course reopens", () => {
  it("starts at the top with no progress, or only the presentation page seen", () => {
    expect(resumeStep(steps, null)).toBeNull();
    expect(resumeStep(steps, { last: "home", seen: ["home"] })).toBeNull();
  });

  it("goes back to the last page", () => {
    expect(resumeStep(steps, { last: "a", seen: ["home", "a", "b"] })).toBe("a");
  });

  it("a part is not begun until a page after its presentation is opened", () => {
    expect(resumeInPart(steps, part2, { last: "part2", seen: ["home", "a", "b", "part2"] })).toBeNull();
    expect(resumeInPart(steps, part2, { last: "c", seen: ["a", "part2", "c"] })).toBe("c");
  });

  it("back in part 1, part 2 still resumes at its furthest page", () => {
    expect(resumeInPart(steps, part2, { last: "a", seen: ["a", "part2", "c", "d"] })).toBe("d");
  });
});

describe("how far a course is", () => {
  const course = { chapters: [{ steps: [{ id: "home" }, { id: "a" }, { id: "q1", kind: "quiz" }] }, { steps: [{ id: "b" }, { id: "q2", kind: "quiz" }] }] };
  const ok = { score: 3, total: 3 };

  it("counts pages read and quizzes passed, not the presentation page", () => {
    expect(coursePercent(course, [], {}, false)).toBe(0);
    expect(coursePercent(course, ["home"], {}, false)).toBe(0);
    expect(coursePercent(course, ["home", "a"], {}, false)).toBe(25);
    expect(coursePercent(course, ["a", "q1"], { q1: { score: 0, total: 3 } }, false)).toBe(25);
  });

  it("closes a chapter with its quiz, and keeps 100 for a passed course", () => {
    expect(coursePercent(course, [], { q1: ok }, false)).toBe(50);
    expect(coursePercent(course, ["a", "b"], { q1: ok, q2: ok }, false)).toBe(99);
    expect(coursePercent(course, [], { q1: ok, q2: ok }, true)).toBe(100);
  });
});
