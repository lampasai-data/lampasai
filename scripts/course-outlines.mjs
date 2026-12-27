// Writes src/data/outlines/{fr,en}.json: all the site ships of the courses
// (titles and presentation page). Runs with every build; the lessons go to the
// database instead (publish-courses.mjs).
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { courseDocs } from "./lib/course-content.mjs";

const dir = new URL("../src/data/outlines/", import.meta.url);
mkdirSync(dir, { recursive: true });
const docs = courseDocs();
for (const lang of ["fr", "en"]) {
  const file = new URL(`${lang}.json`, dir);
  const text = JSON.stringify(Object.fromEntries(docs.filter((d) => d.lang === lang).map((d) => [d.slug, d.outline]))) + "\n";
  if (!existsSync(file) || readFileSync(file, "utf8") !== text) writeFileSync(file, text);
}
