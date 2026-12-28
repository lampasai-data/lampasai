// GitHub Pages serves 404.html (with an HTTP 404 status) for any path that
// isn't a real file. The SPA redirect trick in public/404.html rescues human
// visitors, but a crawler just sees "not found" - including on the very URLs
// public/sitemap.xml advertises.
//
// Emitting a copy of index.html at each of those paths makes them real files,
// so they answer 200 and the router takes over client-side with no redirect
// hop. Routes not listed in the sitemap (a leaderboard page, an unknown slug)
// still fall through to 404.html, which is what it's there for.
//
// Each copy also gets its own <title>, description, canonical URL and social
// tags, plus a static version of the page's main text inside #root (React
// replaces it on mount). Without this every page declared the home page as
// its canonical URL - telling Google the certification pages were duplicates
// of it - and crawlers that don't run JavaScript saw an empty page. The texts
// come from src/data/seoRoutes.json, shared with the client (src/hooks/useSeo.ts).
//
// The route list comes from the sitemap itself, so the two can't drift apart.
// The sitemap's <lastmod> dates are set to the build date.
//
// English pages live under /en (src/lib/localePath.ts): they get lang="en"
// and English labels, and every page names its French/English twin with
// hreflang links. Pages whose entry has "questions" also get that
// certification's free questions (exam_only = false), with answers and
// explanations, read from Supabase with the public key - the same rows any
// visitor's browser can read. If that read fails the page is still written,
// without the questions, and the build only warns.
import { readFileSync, readdirSync, writeFileSync, mkdirSync, existsSync, rmSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { privateSentences } from "./lib/course-content.mjs";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dist = join(root, "dist");
const shell = join(dist, "index.html");
const ORIGIN = "https://lampasai.com";
// Public form of a path. Each page is a folder with an index.html, and GitHub
// Pages answers /formations with a 301 to /formations/: canonical URLs,
// hreflang, links and the sitemap must name the slash form that answers 200,
// or Google reports them as "page with redirect".
const pub = (path) => (path.endsWith("/") ? path : path + "/");

if (!existsSync(shell)) {
  console.error("prerender: dist/index.html is missing - run vite build first");
  process.exit(1);
}

const sitemap = readFileSync(join(root, "public", "sitemap.xml"), "utf8");
const html = readFileSync(shell, "utf8");
const seo = JSON.parse(readFileSync(join(root, "src", "data", "seoRoutes.json"), "utf8")).routes;
const guides = JSON.parse(readFileSync(join(root, "src", "data", "guides.json"), "utf8"));

// Question counts, from the same constant the pricing tab shows.
const domainsTs = readFileSync(join(root, "src", "data", "certificationDomains.ts"), "utf8");
const counts = {
  powerbi: domainsTs.match(/"power-bi":\s*(\d+)/)?.[1],
  snowflake: domainsTs.match(/\bsnowflake:\s*(\d+)/)?.[1],
};
if (!counts.powerbi || !counts.snowflake) {
  console.error("prerender: question counts not found in certificationDomains.ts");
  process.exit(1);
}
// Local builds read .env (CI passes the variables in the environment).
try {
  process.loadEnvFile(join(root, ".env"));
} catch {
  // no .env: fine in CI
}
const SUPABASE_URL = process.env.VITE_SUPABASE_URL;
const SUPABASE_KEY = process.env.VITE_SUPABASE_ANON_KEY;

async function fetchFreeQuestions(slug) {
  if (!SUPABASE_URL || !SUPABASE_KEY) throw new Error("VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY not set");
  const get = async (q) => {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/${q}`, {
      headers: { apikey: SUPABASE_KEY, Authorization: `Bearer ${SUPABASE_KEY}` },
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
    return res.json();
  };
  const [cert] = await get(`certifications?select=id&slug=eq.${encodeURIComponent(slug)}`);
  if (!cert) throw new Error(`no certification ${slug}`);
  const rows = await get(
    `quiz_questions?select=type,question,question_en,options,options_en,correct_indexes,correct_order,pool,pool_en,targets,targets_en,blanks,blanks_en,explanation,explanation_en,exam_only` +
      `&certification_id=eq.${cert.id}&exam_only=eq.false&order=position.asc`
  );
  // Belt and braces: the filter is in the query, but nothing paid may ever land here.
  return rows.filter((r) => r.exam_only === false);
}

const questionCache = {};
for (const page of Object.values(seo)) {
  if (!page.questions || page.questions in questionCache) continue;
  try {
    questionCache[page.questions] = await fetchFreeQuestions(page.questions);
  } catch (err) {
    console.warn(`prerender: WARNING - free questions for ${page.questions} not fetched (${err.message}); page written without them`);
    questionCache[page.questions] = [];
  }
}

const LABELS = {
  fr: { home: "Accueil", courses: "Formations", domains: "Domaines couverts", answer: "Réponse", explanation: "Explication", zone: "Zone", colon: " : ", faq: "Questions fréquentes", week: "Semaine" },
  en: { home: "Home", courses: "Courses", domains: "Skills measured", answer: "Answer", explanation: "Explanation", zone: "Area", colon: ": ", faq: "Frequently asked questions", week: "Week" },
};
const langOf = (path) => (path === "/en" || path.startsWith("/en/") ? "en" : "fr");
const frOf = (path) => (langOf(path) === "en" ? path.slice(3) || "/" : path);
const enOf = (path) => (path === "/" ? "/en" : langOf(path) === "en" ? path : "/en" + path);

const fill = (s) => s.replace(/\{(powerbi|snowflake)\}/g, (_, k) => counts[k]);
// Guide text marks: **bold** and [label](/path) - see src/pages/Guide.tsx.
const rich = (s) =>
  esc(fill(s))
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => `<a href="${pub(href)}">${label}</a>`);
const esc = (s) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function setMeta(doc, attr, key, value) {
  const re = new RegExp(`(<meta\\s+${attr}="${key}"\\s+content=")[^"]*(")`);
  if (!re.test(doc)) throw new Error(`prerender: <meta ${attr}="${key}"> not found in index.html`);
  return doc.replace(re, `$1${esc(value)}$2`);
}

// Static version of src/pages/FreeQuestions.tsx: question, options, then the
// answer and explanation in a <details> (indexed by search engines, folded
// for readers who want to try first).
const SHOWN = 10; // as in FreeQuestions.tsx: the page shows the first 10 free questions

function renderQuestions(all, lang) {
  const L = LABELS[lang];
  const rows = all.slice(0, SHOWN);
  const pick = (fr, en) => (lang === "en" && en != null ? en : fr);
  const text = (s) => esc(s).replace(/\n/g, "<br>");
  if (rows.length === 0) return "";
  return `<ol>${rows
    .map((r, n) => {
      const options = pick(r.options, r.options_en) ?? [];
      let shown = "";
      let answer = "";
      if (r.type === "order") {
        answer = `<ol>${r.correct_order.map((i) => `<li>${text(options[i])}</li>`).join("")}</ol>`;
      } else if (r.type === "match") {
        const pool = pick(r.pool, r.pool_en);
        const targets = r.targets.map((t, i) => ({ ...t, label: pick(t.label, r.targets_en?.[i]?.label) }));
        answer = `<ul>${targets.map((t) => `<li>${text(t.label)} → <strong>${text(pool[t.correctPoolIndex])}</strong></li>`).join("")}</ul>`;
      } else if (r.type === "hotspot") {
        answer = `<ul>${r.blanks
          .map((b, i) => {
            const en = r.blanks_en?.[i];
            const label = pick(b.label, en?.label) ?? `${L.zone} ${i + 1}`;
            const opts = pick(b.options, en?.options);
            // A code line ending in "=", "(" or "," reads straight into its blank.
            const sep = /[=(,]$/.test(label.trim()) ? " " : L.colon;
            return `<li>${text(label)}${sep}<strong>${text(opts[b.correctIndex])}</strong></li>`;
          })
          .join("")}</ul>`;
      } else {
        const correct = new Set(r.correct_indexes ?? []);
        shown = `<ul>${options.map((o, i) => `<li>${String.fromCharCode(65 + i)}. ${text(o)}</li>`).join("")}</ul>`;
        answer = `<ul>${options
          .map((o, i) => (correct.has(i) ? `<li><strong>${String.fromCharCode(65 + i)}. ${text(o)}</strong></li>` : ""))
          .join("")}</ul>`;
      }
      const explanation = pick(r.explanation, r.explanation_en);
      return (
        `<li><h2>Question ${n + 1}</h2><p>${text(pick(r.question, r.question_en))}</p>${shown}` +
        `<details><summary>${L.answer}</summary>${answer}` +
        (explanation ? `<h3>${L.explanation}</h3><p>${text(explanation)}</p>` : "") +
        `</details></li>`
      );
    })
    .join("")}</ol>`;
}

// Static version of src/pages/Guide.tsx.
function renderGuide(slug, lang) {
  const g = guides[slug]?.[lang];
  if (!g) throw new Error(`prerender: no guide ${slug}/${lang} in src/data/guides.json`);
  const sections = g.sections
    .map(
      (sec) =>
        `<h2>${esc(sec.h2)}</h2>` +
        sec.blocks
          .map((b) => {
            if (b.p) return `<p>${rich(b.p)}</p>`;
            if (b.bars)
              return `<ul>${b.bars.map((x) => `<li><strong>${esc(x.label)} (${esc(x.weight)})</strong> : ${rich(x.detail)}</li>`).join("")}</ul>`;
            if (b.chips) return `<ul>${b.chips.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;
            if (b.callout) return `<p>${rich(b.callout)}</p>`;
            if (b.steps) return `<ol>${b.steps.map((x, i) => `<li>${LABELS[lang].week} ${i + 1} : ${rich(x)}</li>`).join("")}</ol>`;
            if (b.cards) return `<ul>${b.cards.map((x) => `<li>${rich(x)}</li>`).join("")}</ul>`;
            if (b.stats) return `<ul>${b.stats.map((x) => `<li><strong>${esc(x.value)}</strong> ${esc(x.label)}</li>`).join("")}</ul>`;
            if (b.table)
              return (
                `<table><thead><tr>${b.table.head.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>` +
                b.table.rows.map((r) => `<tr>${r.map((c) => `<td>${rich(c)}</td>`).join("")}</tr>`).join("") +
                `</tbody></table>`
              );
            const tag = b.ol ? "ol" : "ul";
            return `<${tag}>${(b.ol ?? b.ul).map((i) => `<li>${rich(i)}</li>`).join("")}</${tag}>`;
          })
          .join("")
    )
    .join("");
  const faq = g.faq.map((f) => `<h3>${esc(f.q)}</h3><p>${rich(f.a)}</p>`).join("");
  return sections + `<h2>${LABELS[lang].faq}</h2>` + faq;
}

// The code of the page itself, announced in the HTML: the browser fetches it
// along with the main script instead of discovering it afterwards.
const manifestFile = join(dist, ".vite", "manifest.json");
const manifest = existsSync(manifestFile) ? JSON.parse(readFileSync(manifestFile, "utf8")) : {};
const pageSource = (path) => {
  const p = frOf(path);
  if (p === "/academy") return "src/pages/Formations.tsx";
  if (p.startsWith("/formations/")) return "src/pages/CertificationQuiz.tsx";
  if (p.startsWith("/questions/")) return "src/pages/FreeQuestions.tsx";
  if (p.startsWith("/guides/")) return "src/pages/Guide.tsx";
  return null;
};
function preloads(path) {
  const source = pageSource(path);
  if (!source || !manifest[source]) return [];
  const files = new Set();
  const visit = (key) => {
    const chunk = manifest[key];
    if (!chunk || chunk.isEntry || files.has(chunk.file)) return;
    files.add(chunk.file);
    (chunk.imports ?? []).forEach(visit);
  };
  visit(source);
  // The Academy opens on the courses, whose files it reads at once.
  if (frOf(path) === "/academy") visit(`src/data/outlines/${langOf(path)}.json`);
  return [...files].filter((f) => !html.includes(f)).map((f) => `<link rel="modulepreload" crossorigin href="/${f}" />`);
}

function renderPage(path) {
  const page = seo[path];
  if (!page) throw new Error(`prerender: no entry for ${path} in src/data/seoRoutes.json`);
  const url = ORIGIN + pub(path);
  const lang = langOf(path);
  const L = LABELS[lang];
  const title = fill(page.title);
  const description = fill(page.description);

  let doc = html.replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(title)}</title>`);
  doc = setMeta(doc, "name", "description", description);
  doc = setMeta(doc, "property", "og:title", title);
  doc = setMeta(doc, "property", "og:description", description);
  doc = setMeta(doc, "property", "og:url", url);
  doc = setMeta(doc, "name", "twitter:title", title);
  doc = setMeta(doc, "name", "twitter:description", description);
  doc = doc.replace(/(<link\s+rel="canonical"\s+href=")[^"]*(")/, `$1${url}$2`);
  if (lang === "en") {
    doc = doc.replace('<html lang="fr">', '<html lang="en">');
    doc = setMeta(doc, "property", "og:locale", "en_US");
    doc = setMeta(doc, "property", "og:image", `${ORIGIN}/og-image-en.png`);
    doc = setMeta(doc, "name", "twitter:image", `${ORIGIN}/og-image-en.png`);
  }
  const frUrl = ORIGIN + pub(frOf(path));
  const enUrl = ORIGIN + pub(enOf(path));
  const alternates = [
    `<link rel="alternate" hreflang="fr" href="${frUrl}" />`,
    `<link rel="alternate" hreflang="en" href="${enUrl}" />`,
    `<link rel="alternate" hreflang="x-default" href="${frUrl}" />`,
    ...preloads(path),
  ].join("\n    ");
  doc = doc.replace("</head>", `    ${alternates}\n  </head>`);

  // Structured data: breadcrumb on inner pages, Course on certification pages.
  const ld = [];
  const base = frOf(path);
  if (base !== "/") {
    const prefix = lang === "en" ? "/en" : "";
    const crumbs = [{ name: L.home, item: `${ORIGIN}${prefix}/` }];
    if (base.startsWith("/formations/") || base.startsWith("/questions/") || base.startsWith("/guides/"))
      crumbs.push({ name: L.courses, item: `${ORIGIN}${prefix}/academy/` });
    crumbs.push({ name: page.h1, item: url });
    ld.push({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, ...c })),
    });
  }
  if (page.course) {
    ld.push({
      "@context": "https://schema.org",
      "@type": "Course",
      name: page.course.name,
      description,
      url,
      inLanguage: lang,
      educationalCredentialAwarded: page.course.educationalCredentialAwarded,
      provider: { "@type": "Organization", name: "Lampas .ai", sameAs: ORIGIN },
    });
  }
  if (page.guide) {
    const g = guides[page.guide][lang];
    ld.push({
      "@context": "https://schema.org",
      "@type": "Article",
      headline: page.h1,
      description,
      inLanguage: lang,
      datePublished: g.updated,
      dateModified: g.updated,
      mainEntityOfPage: url,
      image: `${ORIGIN}/${lang === "en" ? "og-image-en.png" : "og-image.png"}`,
      author: { "@type": "Organization", name: "Lampas .ai", url: `${ORIGIN}/` },
      publisher: { "@type": "Organization", name: "Lampas .ai", url: `${ORIGIN}/` },
    });
  }
  const ldTags = ld
    .map((o) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`)
    .join("\n    ");
  if (ldTags) doc = doc.replace("</head>", `    ${ldTags}\n  </head>`);

  // Static text for crawlers; React replaces the content of #root on mount.
  const body = [
    `<main data-static style="max-width:48rem;margin:0 auto;padding:6rem 1.5rem;font-family:sans-serif;line-height:1.6">`,
    `<h1>${esc(page.h1)}</h1>`,
    page.intro ? `<p>${esc(fill(page.intro))}</p>` : "",
    page.domains ? `<h2>${L.domains}</h2><ul>${page.domains.map((d) => `<li>${esc(d)}</li>`).join("")}</ul>` : "",
    page.questions ? renderQuestions(questionCache[page.questions], lang) : "",
    page.guide ? renderGuide(page.guide, lang) : "",
    page.links
      ? `<nav><ul>${page.links.map((l) => `<li><a href="${pub(l.href)}">${esc(fill(l.label))}</a></li>`).join("")}</ul></nav>`
      : "",
    `</main>`,
  ].join("");
  if (!doc.includes('<div id="root"></div>')) throw new Error("prerender: empty #root not found in index.html");
  return doc.replace('<div id="root"></div>', `<div id="root">${body}</div>`);
}

const paths = [...sitemap.matchAll(/<loc>\s*([^<]+?)\s*<\/loc>/g)].map(
  (m) => new URL(m[1]).pathname.replace(/(.)\/$/, "$1")
);

if (paths.length === 0) {
  console.error("prerender: no routes found in public/sitemap.xml");
  process.exit(1);
}

for (const p of paths) {
  if (p === "/") {
    writeFileSync(shell, renderPage("/"));
    continue;
  }
  const dir = join(dist, p);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), renderPage(p));
}

// The Academy page used to be /formations: the old address still answers 200,
// names the new one as canonical, and the router moves the visitor there.
for (const prefix of ["", "/en"]) {
  writeFileSync(join(dist, prefix, "formations", "index.html"), renderPage(`${prefix}/academy`));
}

// Fresh <lastmod> on every deploy, so the sitemap never advertises stale dates.
const today = new Date().toISOString().slice(0, 10);
writeFileSync(
  join(dist, "sitemap.xml"),
  sitemap
    .replace(/<lastmod>[^<]*<\/lastmod>/g, `<lastmod>${today}</lastmod>`)
    .replace(/(<loc>|href=")(https:\/\/lampasai\.com)(\/[^<"]*)/g, (_, a, o, p) => a + o + pub(p))
);

console.log(`prerender: wrote ${paths.length} pages → ${paths.join(", ")}`);

// The lessons, quiz answers and lab solutions are served by the database, to a
// signed-in account: the build stops if one of them slipped back into the site.
const bare = (s) => s.replace(/\\u([0-9a-f]{4})/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/[\\\s]/g, "");
const shipped = readdirSync(join(dist, "assets")).filter((f) => f.endsWith(".js")).map((f) => bare(readFileSync(join(dist, "assets", f), "utf8")));
const leaks = privateSentences().filter((s) => shipped.some((js) => js.includes(bare(s))));
if (leaks.length) throw new Error(`Course content found in the site (${leaks.length}): ${leaks.slice(0, 3).join(" | ")}`);

// Only needed above: nothing to publish.
rmSync(join(dist, ".vite"), { recursive: true, force: true });
