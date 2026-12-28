// The courses and labs, read from src/data and cut in three:
//   outline  what the site ships (titles, presentation page), same shape as the course with empty steps
//   content  what a signed-in account receives: no quiz answer, no lab solution
//   answers  { quiz id: [{ answer, explanation }] } or { task id: [{ solution, answer, note }] }
// Used by course-outlines.mjs (build), publish-courses.mjs and check-course-en.mjs.
import { readFileSync } from "node:fs";

export const COURSES = ["git", "linux", "power-bi"];
const read = (f) => JSON.parse(readFileSync(new URL(`../../src/data/${f}`, import.meta.url), "utf8"));

// Never shown: identifiers and settings, even when they spell a French word.
const RAW = new Set(["id", "slug", "course", "src", "diagram", "art", "arts", "tone", "kind", "lang", "layout", "part", "reader"]);
function translate(value, words, field = "") {
  if (typeof value === "string") return RAW.has(field) ? value : (words[value] ?? value);
  if (Array.isArray(value)) return value.map((v) => translate(v, words, field));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, translate(v, words, k)]));
  return value;
}

function cutCourse(course) {
  const answers = {};
  const content = {
    ...course,
    chapters: course.chapters.map((ch) => ({
      ...ch,
      steps: ch.steps.map((s) => {
        if (s.kind !== "quiz") return s;
        answers[s.id] = s.questions.map(({ answer, explanation }) => ({ answer, explanation }));
        return { ...s, questions: s.questions.map(({ answer, explanation: _, ...q }) => ({ ...q, pick: answer.length })) };
      }),
    })),
  };
  // The presentation page shows the first step, and the second one blurred behind it.
  let n = 0;
  const outline = {
    ...content,
    outline: true,
    chapters: content.chapters.map((ch) => ({
      ...ch,
      steps: ch.steps.map((s) => {
        const shown = n++ < 2;
        if (s.kind === "quiz") return { ...s, questions: s.questions.map(() => ({ q: "", options: [], pick: 1 })) };
        return shown ? s : { ...s, blocks: [] };
      }),
    })),
  };
  return { outline, content, answers };
}

function cutLab(lab) {
  const answers = {};
  const tasks = (list, keep) => list.map((t) => keep(t));
  const content = {
    ...lab,
    exercises: lab.exercises.map((e) => ({
      ...e,
      tasks: tasks(e.tasks, ({ solution, answer, note, ...t }) => {
        answers[t.id] = [{ solution, answer, note }];
        return t;
      }),
    })),
  };
  const outline = {
    slug: lab.slug,
    course: lab.course,
    title: lab.title,
    intro: "",
    outline: true,
    exercises: lab.exercises.map((e) => ({ title: e.title, tasks: tasks(e.tasks, (t) => ({ id: t.id, text: "" })) })),
  };
  return { outline, content, answers };
}

/** Every course and lab in both languages: { slug, lang, outline, content, answers }. */
export function courseDocs() {
  return COURSES.flatMap((c) => {
    const words = read(`en/${c}.json`);
    const course = read(`courses/${c}.json`);
    const lab = read(`labs/${c}.json`);
    return ["fr", "en"].flatMap((lang) => {
      const inLang = (v) => (lang === "en" ? translate(v, words) : v);
      return [
        { slug: course.slug, lang, ...cutCourse(inLang(course)) },
        { slug: lab.slug, lang, ...cutLab(inLang(lab)) },
      ];
    });
  });
}

/** Sentences that must never be in the published site: explanations of quizzes, long lesson texts. */
export function privateSentences() {
  const out = [];
  const texts = (v) => {
    if (typeof v === "string") return void (v.length > 60 && out.push(v));
    if (Array.isArray(v)) return v.forEach(texts);
    if (v && typeof v === "object") Object.values(v).forEach(texts);
  };
  for (const d of courseDocs()) {
    const shown = JSON.stringify(d.outline);
    const before = out.length;
    texts(d.content);
    texts(d.answers);
    const own = out.splice(before).filter((s) => !shown.includes(JSON.stringify(s).slice(1, -1)));
    out.push(...own);
  }
  return [...new Set(out)];
}
