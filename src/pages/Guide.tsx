import { Fragment, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { useLanguage } from "../i18n";
import { localePath } from "../lib/localePath";
import { EXAM_QUESTION_COUNTS } from "../data/certificationDomains";
import guides from "../data/guides.json";
import seo from "../data/seoRoutes.json";
import BackLink from "../components/BackLink";
import { CERT_LOGOS } from "../data/certLogos";

// Long-form guide (e.g. /guides/pl-300). The text lives in src/data/guides.json
// and the title, h1 and intro in seoRoutes.json; scripts/prerender-routes.mjs
// writes the same content as static HTML for crawlers.

type Block = {
  p?: string;
  ul?: string[];
  ol?: string[];
  stats?: { value: string; label: string }[];
  bars?: { label: string; weight: string; value: number; detail: string }[];
  chips?: string[];
  callout?: string;
  steps?: string[];
  cards?: string[];
  table?: { head: string[]; rows: string[][] };
};
type GuideText = {
  updated: string;
  sections: { h2: string; blocks: Block[] }[];
  faq: { q: string; a: string }[];
};
type SeoPage = { h1: string; intro: string };

const GUIDES = guides as unknown as Record<string, { fr: GuideText; en: GuideText }>;
const ROUTES = seo.routes as unknown as Record<string, SeoPage>;

const fill = (s: string) =>
  s
    .replace(/\{powerbi\}/g, String(EXAM_QUESTION_COUNTS["power-bi"]))
    .replace(/\{snowflake\}/g, String(EXAM_QUESTION_COUNTS.snowflake));

// The guide text uses two marks only: **bold** and [label](/internal/path).
function rich(text: string): ReactNode[] {
  return fill(text)
    .split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/)
    .filter(Boolean)
    .map((part, i) => {
      const bold = part.match(/^\*\*([^*]+)\*\*$/);
      if (bold) return <strong key={i} className="font-semibold text-ink">{bold[1]}</strong>;
      const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (link)
        return (
          <Link key={i} to={link[2]} className="font-medium text-teal-dark underline underline-offset-2 hover:text-teal">
            {link[1]}
          </Link>
        );
      return <Fragment key={i}>{part}</Fragment>;
    });
}

const T = {
  fr: {
    back: "Toutes les formations",
    eyebrow: "Guide de l'examen",
    week: (n: number) => `Semaine ${n}`,
    updated: (d: string) => `Mis à jour le ${new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}`,
    faq: "Questions fréquentes",
    ctaTitle: "Prêt à t'entraîner ?",
    ctaText: "Mets ces conseils en pratique sur des questions au format de l'examen, chacune avec son explication.",
    free: "Questions corrigées",
    full: "Quiz complet en mode examen",
    notFound: "Ce guide n'existe pas.",
  },
  en: {
    back: "All courses",
    eyebrow: "Exam guide",
    week: (n: number) => `Week ${n}`,
    updated: (d: string) => `Updated ${new Date(d).toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" })}`,
    faq: "Frequently asked questions",
    ctaTitle: "Ready to practice?",
    ctaText: "Put these tips to work on exam-style questions, each with its explanation.",
    free: "Questions with answers",
    full: "Full practice test in exam mode",
    notFound: "This guide doesn't exist.",
  },
};

// Which certification each guide prepares for, for its call to action.
const GUIDE_CERT: Record<string, string> = { "pl-300": "power-bi" };

export default function Guide() {
  const { slug = "" } = useParams();
  const { lang } = useLanguage();
  const t = T[lang];
  const guide = GUIDES[slug]?.[lang];
  const page = ROUTES[localePath(`/guides/${slug}`, lang)];

  if (!guide || !page) {
    return (
      <section className="mx-auto max-w-3xl px-6 pt-10 pb-24">
        <BackLink to={localePath("/formations", lang)} label={t.back} />
        <p className="mt-8 text-muted">{t.notFound}</p>
      </section>
    );
  }

  const cert = GUIDE_CERT[slug];
  return (
    <article className="mx-auto max-w-4xl px-6 pt-10 pb-24">
      <BackLink to={localePath("/formations", lang)} label={t.back} />
      <header className="glow-grid mt-6 rounded-3xl border border-black/[0.06] px-6 py-6 sm:px-9 sm:py-7">
        <div className="flex items-center gap-3">
          {cert && CERT_LOGOS[cert] && (
            <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#ffffff] p-2 shadow-sm ring-1 ring-black/[0.06]">
              <img src={CERT_LOGOS[cert]} alt="" className="h-full w-full object-contain" />
            </span>
          )}
          <span className="rounded-full bg-teal/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-teal-dark">
            {t.eyebrow}
          </span>
        </div>
        <h1 className="mt-4 font-display text-3xl font-semibold leading-tight text-ink sm:text-[2.6rem]">
          {/* Keep exam codes like "PL-300" on one line: balanced wrapping otherwise breaks at the hyphen. */}
          {page.h1.split(/(\b[A-Z]{2,}-\d+\b)/).map((part, i) =>
            i % 2 ? <span key={i} className="brand-gradient-text whitespace-nowrap">{part}</span> : part
          )}
        </h1>
        <p className="mt-3 max-w-2xl text-lg leading-relaxed text-ink/80">{fill(page.intro)}</p>
        <p className="mt-3 text-xs text-muted">{t.updated(guide.updated)}</p>
      </header>

      {guide.sections.map((section) => (
        <section key={section.h2} className="mt-14">
          <h2 className="font-display text-2xl font-semibold text-ink">{section.h2}</h2>
          {section.blocks.map((block, i) => (
            <GuideBlock key={i} block={block} week={t.week} />
          ))}
        </section>
      ))}

      <section className="mt-14">
        <h2 className="font-display text-2xl font-semibold text-ink">{t.faq}</h2>
        <div className="mt-5 divide-y divide-black/[0.07] border-y border-black/[0.07]">
          {guide.faq.map((item) => (
            <details key={item.q} className="group py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium text-ink">
                {item.q}
                <span className="text-xl leading-none text-muted transition group-open:rotate-45" aria-hidden="true">+</span>
              </summary>
              <p className="mt-3 max-w-3xl leading-relaxed text-ink/85">{rich(item.a)}</p>
            </details>
          ))}
        </div>
      </section>

      {cert && (
        <div className="mt-14 flex flex-col gap-5 rounded-3xl border border-teal/20 bg-teal/[0.05] p-7 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-xl font-semibold text-ink">{t.ctaTitle}</h2>
            <p className="mt-1.5 text-sm text-muted">{t.ctaText}</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-3">
            <Link
              to={localePath(`/questions/${cert}`, lang)}
              className="inline-flex rounded-full border border-teal/40 bg-white px-5 py-2.5 text-sm font-medium text-teal-dark transition hover:bg-teal/10"
            >
              {t.free}
            </Link>
            <Link
              to={localePath(`/formations/${cert}`, lang)}
              className="brand-gradient inline-flex rounded-full px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:opacity-90"
            >
              {t.full}
            </Link>
          </div>
        </div>
      )}
    </article>
  );
}

function GuideBlock({ block, week }: { block: Block; week: (n: number) => string }) {
  if (block.bars) {
    // One card, one row per exam block: name and weight on the first line,
    // what to master under it.
    return (
      <ul className="mt-6 divide-y divide-black/[0.06] rounded-2xl border border-black/8 bg-white shadow-sm">
        {block.bars.map((bar) => (
          <li key={bar.label} className="px-5 py-4">
            <div className="flex items-baseline justify-between gap-4">
              <p className="font-medium text-ink">{bar.label}</p>
              <p className="shrink-0 font-display text-lg font-semibold text-teal-dark tabular-nums">{bar.weight}</p>
            </div>
            <p className="mt-1 text-sm text-ink/70">{rich(bar.detail)}</p>
          </li>
        ))}
      </ul>
    );
  }
  if (block.chips) {
    return (
      <ul className="mt-6 flex flex-wrap gap-2.5">
        {block.chips.map((chip) => (
          <li key={chip} className="rounded-full border border-teal/25 bg-white px-4 py-2 text-sm font-medium text-ink shadow-sm">
            {chip}
          </li>
        ))}
      </ul>
    );
  }
  if (block.callout) {
    return (
      <div className="mt-5 flex gap-3 rounded-2xl border border-amber-500/25 bg-amber-500/[0.07] px-5 py-4">
        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-500/20 text-xs font-bold text-amber-700" aria-hidden="true">
          !
        </span>
        <p className="text-[0.95rem] leading-relaxed text-ink/85">{rich(block.callout)}</p>
      </div>
    );
  }
  if (block.steps) {
    return (
      <ol className={`mt-6 grid gap-3 sm:grid-cols-2 ${block.steps.length % 2 === 0 ? "" : "lg:grid-cols-3"}`}>
        {block.steps.map((step, i) => (
          <li key={i} className="relative rounded-2xl border border-black/8 bg-white px-5 py-4 shadow-sm">
            <div className="flex items-center gap-3">
              <span className="brand-gradient flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-sm font-semibold text-white">
                {i + 1}
              </span>
              <span className="text-xs font-semibold uppercase tracking-wide text-muted">{week(i + 1)}</span>
            </div>
            <p className="mt-3 text-[0.95rem] leading-snug text-ink">{rich(step)}</p>
          </li>
        ))}
      </ol>
    );
  }
  if (block.cards) {
    return (
      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {block.cards.map((card, i) => (
          <li key={i} className="rounded-2xl border border-black/8 bg-white px-5 py-4 shadow-sm">
            <span className="font-display text-sm font-semibold text-teal-dark">{String(i + 1).padStart(2, "0")}</span>
            <p className="mt-2 text-[0.95rem] leading-relaxed text-ink/85">{rich(card)}</p>
          </li>
        ))}
      </ul>
    );
  }
  if (block.p) return <p className="mt-4 max-w-3xl text-[1.0625rem] leading-relaxed text-ink/85">{rich(block.p)}</p>;
  if (block.stats) {
    return (
      <ul className="mt-6 grid grid-cols-2 overflow-hidden rounded-2xl border border-black/8 bg-white shadow-sm sm:grid-cols-4">
        {block.stats.map((stat, i) => (
          <li
            key={stat.value}
            className={`px-5 py-5 ${i % 2 === 1 ? "border-l border-black/[0.06]" : ""} ${i >= 2 ? "border-t border-black/[0.06] sm:border-t-0" : ""} ${i === 2 ? "sm:border-l" : ""}`}
          >
            <p className="brand-gradient-text font-display text-3xl font-semibold">{stat.value}</p>
            <p className="mt-1 whitespace-nowrap text-sm text-muted">{stat.label}</p>
          </li>
        ))}
      </ul>
    );
  }
  if (block.table) {
    const { head, rows } = block.table;
    // Three columns (name, weight, details) are too tight on a phone: there
    // the details move under the name and their own column is hidden.
    const wide = head.length === 3;
    return (
      <div className="mt-6 overflow-x-auto rounded-2xl border border-black/8 bg-white shadow-sm">
        <table className="w-full text-left text-[0.95rem]">
          <thead>
            <tr className="border-b border-black/8 text-xs uppercase tracking-wide text-muted">
              {head.map((h, i) => (
                <th key={h} scope="col" className={`px-4 py-3 font-semibold sm:px-5 ${wide && i === 2 ? "hidden sm:table-cell" : ""}`}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.06]">
            {rows.map((row) => (
              <tr key={row.join("|")}>
                {row.map((cell, i) => {
                  if (wide && i === 0) {
                    return (
                      <td key={i} className="px-4 py-3.5 align-top sm:px-5">
                        <span className="font-medium text-ink">{rich(cell)}</span>
                        <span className="mt-1 block text-sm text-ink/70 sm:hidden">{rich(row[2])}</span>
                      </td>
                    );
                  }
                  const cls =
                    wide && i === 1
                      ? "whitespace-nowrap font-semibold text-teal-dark"
                      : wide && i === 2
                        ? "hidden text-ink/80 sm:table-cell"
                        : i === 0
                          ? "w-20 whitespace-nowrap font-medium text-ink sm:w-24"
                          : "text-ink/80";
                  return (
                    <td key={i} className={`px-4 py-3.5 align-top sm:px-5 ${cls}`}>
                      {rich(cell)}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  const items = block.ul ?? block.ol ?? [];
  const List = block.ol ? "ol" : "ul";
  return (
    <List className={`mt-5 max-w-3xl space-y-3 pl-5 text-[1.0625rem] leading-relaxed text-ink/85 ${block.ol ? "list-decimal" : "list-disc marker:text-teal"}`}>
      {items.map((item, j) => (
        <li key={j} className="pl-1">{rich(item)}</li>
      ))}
    </List>
  );
}
