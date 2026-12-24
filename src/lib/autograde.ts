import type { AnswerKey, Answers, Grades, Question } from "./assessments";

// First pass on a copy, done by the machine: multiple choice, commands that
// match the expected ones, and blank answers. It never gives zero to a
// command it doesn't recognise (there are many right ways to write one):
// those are left to the teacher, who can also change any automatic mark.
//
// Expected commands, one per line, as typed in the exam editor:
//   git add agenda.txt OU git add .     variants
//   git commit -m *                     * stands for any text
//   ? git status                        optional

const HARMLESS = /^(cd|ls|pwd|clear|cat|tree|whoami|git status|git log|git branch$|git --version)\b/;
// Commands whose arguments mean the same in any order.
const ANY_ORDER = new Set(["mkdir", "touch"]);

/** Cuts an answer into commands: lines, &&, ; (outside quotes), comments and prompts removed. */
export function splitCommands(answer: string): string[] {
  const out: string[] = [];
  let cur = "";
  let quote = "";
  const text = answer.replace(/[“”«»]/g, '"').replace(/[‘’]/g, "'").replace(/ /g, " ").replace(/\r/g, "");
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quote) {
      if (ch === quote) quote = "";
      cur += ch;
    } else if (ch === '"' || (ch === "'" && /[\s=(]|^$/.test(cur.slice(-1)))) {
      quote = ch;
      cur += ch;
    } else if (ch === "\n" || ch === ";") {
      out.push(cur);
      cur = "";
    } else if (ch === "&" && text[i + 1] === "&") {
      out.push(cur);
      cur = "";
      i++;
    } else cur += ch;
  }
  out.push(cur);
  return out
    .map((c) => c.trim().replace(/^(?:[\w.-]+@[\w.-]+[^$#]*[$#]|[A-Z]:\\[^>]*>|\$)\s*/, "").replace(/\s+#\s.*$/, ""))
    .filter((c) => c && !c.startsWith("#"));
}

function expandBraces(token: string): string[] {
  const m = token.match(/^(.*?)\{([^{}]*,[^{}]*)\}(.*)$/);
  return m ? m[2].split(",").flatMap((v) => expandBraces(m[1] + v + m[3])) : [token];
}

function normalise(command: string): string {
  const tokens = command
    .replace(/["']/g, "")
    .replace(/(>>?)/g, " $1 ")
    .trim()
    .split(/\s+/)
    .flatMap(expandBraces)
    .map((t, i) => (i > 0 && t.length > 2 ? t.replace(/^\.\//, "") : t))
    .map((t) => (t.length > 1 ? t.replace(/\/+$/, "") : t));
  return (ANY_ORDER.has(tokens[0]) ? [tokens[0], ...tokens.slice(1).sort()] : tokens).join(" ");
}

function matches(command: string, expected: string): boolean {
  const pattern = normalise(expected)
    .split("*")
    .map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
    .join(".+");
  return new RegExp(`^${pattern}$`).test(normalise(command));
}

export function commandsMatch(answer: string, accept: string[]): boolean {
  const rules = accept
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => ({ optional: l.startsWith("?"), variants: l.replace(/^\?\s*/, "").split(/\s+OU\s+/) }));
  if (!rules.some((r) => !r.optional)) return false;
  const commands = splitCommands(answer);
  const hit = (c: string, r: (typeof rules)[number]) => r.variants.some((v) => matches(c, v));
  return (
    rules.every((r) => r.optional || commands.some((c) => hit(c, r))) &&
    // Anything else in the answer must be harmless, or a person has a look.
    commands.every((c) => rules.some((r) => hit(c, r)) || HARMLESS.test(normalise(c)))
  );
}

/** Points the machine is sure of, or null when the teacher has to look. */
export function autoPoints(q: Question, key: AnswerKey[string] | undefined, answers: Answers): number | null {
  const max = q.points ?? 0;
  const value = answers.values?.[q.id];
  const blank = q.kind === "file" ? !answers.files?.[q.id]?.length : value === undefined || (typeof value === "string" && !value.trim());
  if (blank) return 0;
  if (q.kind === "choice") return key?.answer === undefined ? null : value === key.answer ? max : 0;
  if (q.kind === "command" && key?.accept?.length && commandsMatch(String(value), key.accept)) return max;
  return null;
}

const round = (n: number) => Math.round(n * 100) / 100;

/**
 * Marks of a copy as things stand: the teacher's own marks (scaled if the
 * question's points changed since), then the automatic ones, always redone
 * from the current answer key. Questions absent from the result need a look.
 */
export function currentGrades(questions: Question[], key: AnswerKey, copy: { answers: Answers; grades: Grades }): Grades {
  const out: Grades = {};
  for (const q of questions) {
    const max = q.points ?? 0;
    const saved = copy.grades[q.id];
    const scaled = saved && { ...saved, points: round(saved.max ? (saved.points * max) / saved.max : Math.min(saved.points, max)), max };
    const auto = saved && !saved.auto ? null : autoPoints(q, key[q.id], copy.answers);
    if (auto !== null) out[q.id] = { points: auto, max, auto: true, ...(saved?.comment ? { comment: saved.comment } : {}) };
    else if (scaled) {
      delete scaled.auto;
      out[q.id] = scaled;
    }
  }
  return out;
}

export const totalPoints = (questions: Question[]) => round(questions.reduce((n, q) => n + (q.points ?? 0), 0));
export const scoreOf = (grades: Grades) => round(Object.values(grades).reduce((n, g) => n + g.points, 0));
