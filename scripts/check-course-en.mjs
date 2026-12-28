// Lists the course sentences with no English version (src/data/en).
//   node scripts/check-course-en.mjs
import { readFileSync } from "node:fs";

const RAW = new Set(["id", "slug", "course", "src", "diagram", "art", "arts", "tone", "kind", "lang", "layout", "part", "reader", "href"]);
const read = (f) => JSON.parse(readFileSync(new URL(`../src/data/${f}`, import.meta.url), "utf8"));
let missing = 0;
for (const slug of ["git", "linux", "power-bi"]) {
  const words = read(`en/${slug}.json`);
  const visit = (v, field, file) => {
    if (typeof v === "string") {
      if (RAW.has(field) || !/\p{L}{2}/u.test(v) || v in words) return;
      missing++;
      console.log(`${file} (${field}) : ${v}`);
    } else if (Array.isArray(v)) v.forEach((x) => visit(x, field, file));
    else if (v && typeof v === "object") Object.entries(v).forEach(([k, x]) => visit(x, k, file));
  };
  for (const file of [`courses/${slug}.json`, `labs/${slug}.json`]) visit(read(file), "", file);
}
console.log(missing ? `${missing} texte(s) sans version anglaise.` : "Toutes les formations ont leur version anglaise.");
