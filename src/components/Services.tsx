import { Link } from "react-router-dom";
import { useLanguage } from "../i18n";
import { localePath } from "../lib/localePath";
import { EXAM_QUESTION_COUNTS } from "../data/certificationDomains";
import { TOOL_LOGOS } from "../data/toolLogos";
import Reveal from "./Reveal";

const FREE_QUESTIONS = 20;

const COURSES = [
  { slug: "power-bi", name: "Power BI" },
  { slug: "git", name: "Git" },
  { slug: "linux", name: "Linux" },
];
const CERTIFICATIONS = [
  { slug: "power-bi", tool: "Power BI", name: "Power BI PL-300" },
  { slug: "snowflake", tool: "Snowflake", name: "SnowPro Core" },
];

/** A tool logo on a tile that stays white in the dark theme: Linux is mostly black. */
function Logo({ tool }: { tool: string }) {
  return (
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#ffffff] p-1.5 ring-1 ring-black/[0.08]">
      <img src={TOOL_LOGOS[tool]} alt="" width={24} height={24} loading="lazy" className="h-full w-full object-contain" />
    </span>
  );
}

/** What is really on the site today: every figure comes from the catalogue. */
function Catalogue() {
  const { t, lang } = useLanguage();
  const s = t.services;
  const tile = "group rounded-xl border border-black/[0.08] transition hover:border-teal/50 hover:bg-teal/[0.05]";
  return (
    <div className="mx-auto w-full max-w-xl rounded-3xl border border-black/[0.07] bg-white p-5 shadow-sm sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
        <p className="font-heading text-2xl text-ink">{s.cardTitle}</p>
        <Link
          to={localePath("/formations", lang)}
          className="brand-gradient rounded-full px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
        >
          {s.cardLink}
        </Link>
      </div>

      <p className="mt-4 text-sm font-medium text-muted">{s.courses}</p>
      <ul className="mt-2 grid grid-cols-3 gap-2">
        {COURSES.map((c) => (
          <li key={c.slug}>
            <Link to={localePath(`/cours/${c.slug}`, lang)} className={`${tile} flex h-full flex-col items-center gap-x-2.5 gap-y-1.5 p-2.5 text-center sm:flex-row sm:text-left`}>
              <Logo tool={c.name} />
              <span className="font-display text-[0.95rem] leading-tight font-semibold text-ink">{c.name}</span>
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-4 text-sm font-medium text-muted">{s.certifications}</p>
      <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {CERTIFICATIONS.map((c) => (
          <li key={c.slug}>
            <Link to={localePath(`/formations/${c.slug}`, lang)} className={`${tile} flex h-full items-center gap-2.5 p-2.5`}>
              <Logo tool={c.tool} />
              <span className="min-w-0">
                <span className="block font-display text-[0.95rem] leading-tight font-semibold text-ink">{c.name}</span>
                <span className="block text-xs text-muted">
                  {EXAM_QUESTION_COUNTS[c.slug]} {s.questions}, {FREE_QUESTIONS} {s.freeQuestions}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Services() {
  const { t } = useLanguage();

  return (
    <section id="services" className="section-band">
      <div className="mx-auto max-w-6xl px-6 py-10 md:py-14">
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2">
          <Reveal>
            <span className="eyebrow">{t.services.tag}</span>
            <h2 className="font-heading heading-fit text-ink">{t.services.title}</h2>
            <p className="text-block mt-6 max-w-3xl leading-relaxed text-muted">{t.services.lead}</p>
          </Reveal>

          <Reveal delay={100}>
            <Catalogue />
          </Reveal>
        </div>
      </div>
    </section>
  );
}
