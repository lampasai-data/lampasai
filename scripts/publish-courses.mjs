// Sends the courses and labs (src/data) to the linked database, table course_content.
//   node scripts/publish-courses.mjs           publish what changed
//   node scripts/publish-courses.mjs --check   only say whether the database is up to date
//
// To run after editing a course: the site reads the lessons from the database,
// so an edit is not online until it is published. The pre-commit hook checks it.
// Exit code: 0 up to date, 1 something left to publish, 2 no answer from the database.
import { createHash } from "node:crypto";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { courseDocs } from "./lib/course-content.mjs";
import { lancerCli } from "./lib/securite-sql.mjs";

const tmp = mkdtempSync(join(tmpdir(), "lampasai-courses-"));
async function sql(text) {
  const file = join(tmp, "q.sql");
  writeFileSync(file, text);
  for (let i = 0; i < 3; i++) {
    const out = await lancerCli(["db", "query", "--linked", "--file", file]).catch(String);
    if (/ERROR:/.test(out)) throw new Error(out.slice(0, 800));
    if (out.includes('"rows"')) return JSON.parse(out.slice(out.indexOf("{"), out.lastIndexOf("}") + 1)).rows;
  }
  console.error("Pas de réponse de la base.");
  process.exit(2);
}
// jsonb reorders keys: the fingerprint is taken here, on the text sent, and kept inside the row.
const docs = courseDocs().map(({ slug, lang, content, answers }) => {
  const mark = createHash("sha256").update(JSON.stringify([content, answers])).digest("hex").slice(0, 16);
  return { slug, lang, content, answers: { ...answers, _mark: mark }, mark };
});
const quote = (v) => {
  const text = JSON.stringify(v);
  if (text.includes("$course$")) throw new Error("texte interdit : $course$");
  return `$course$${text}$course$::jsonb`;
};

async function pending() {
  const online = new Map((await sql("select slug, lang, answers ->> '_mark' as mark from public.course_content;")).map((r) => [`${r.slug}:${r.lang}`, r.mark]));
  return docs.filter((d) => online.get(`${d.slug}:${d.lang}`) !== d.mark);
}

const todo = await pending();
if (process.argv.includes("--check")) {
  console.log(todo.length ? `À publier : ${todo.map((d) => `${d.slug} (${d.lang})`).join(", ")}` : "Formations à jour en base.");
  process.exit(todo.length ? 1 : 0);
}
for (const d of todo) {
  await sql(`insert into public.course_content (slug, lang, content, answers) values ('${d.slug}', '${d.lang}', ${quote(d.content)}, ${quote(d.answers)})
on conflict (slug, lang) do update set content = excluded.content, answers = excluded.answers, updated_at = now() returning slug;`);
  console.log(`Publié : ${d.slug} (${d.lang})`);
}
const left = await pending();
console.log(left.length ? `Encore à publier : ${left.length}` : "Formations à jour en base.");
process.exit(left.length ? 1 : 0);
