import { Link } from "react-router-dom";
import { useLanguage } from "../i18n";
import { localePath } from "../lib/localePath";
import { EXAM_QUESTION_COUNTS } from "../data/certificationDomains";
import { TOOL_LOGOS } from "../data/toolLogos";
import Reveal from "./Reveal";

const FREE_QUESTIONS = 20;

const COURSES = [
  { slug: "git", name: "Git" },
  { slug: "linux", name: "Linux" },
  { slug: "power-bi", name: "Power BI" },
];
const CERTIFICATIONS = [
  { slug: "power-bi", tool: "Power BI", name: "Power BI PL-300" },
  { slug: "snowflake", tool: "Snowflake", name: "SnowPro Core" },
];

/** A tool logo on a tile that stays white in the dark theme: Linux is mostly black. */
function Logo({ tool }: { tool: string }) {
  return (
    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#ffffff] p-2 ring-1 ring-black/[0.08]">
      <img src={TOOL_LOGOS[tool]} alt="" width={32} height={32} loading="lazy" className="h-full w-full object-contain" />
    </span>
  );
}

/** What is really on the site today: every figure comes from the catalogue. */
function Catalogue() {
  const { t, lang } = useLanguage();
  const s = t.services;
  const tile = "group rounded-2xl border border-black/[0.08] transition hover:border-teal/50 hover:bg-teal/[0.05]";
  return (
    <div className="mx-auto w-full max-w-lg rounded-3xl border border-black/[0.07] bg-white p-5 shadow-sm sm:p-7">
      <p className="font-heading text-2xl text-ink">{s.cardTitle}</p>

      <p className="mt-5 text-sm font-medium text-muted">{s.courses}</p>
      <ul className="mt-2.5 grid grid-cols-3 gap-2.5">
        {COURSES.map((c) => (
          <li key={c.slug}>
            <Link to={localePath(`/cours/${c.slug}`, lang)} className={`${tile} flex h-full flex-col items-center px-2 py-4 text-center`}>
              <Logo tool={c.name} />
              <span className="mt-3 font-display font-semibold text-ink">{c.name}</span>
              <span className="mt-0.5 text-xs font-medium text-green-ink">{s.free}</span>
            </Link>
          </li>
        ))}
      </ul>

      <p className="mt-6 text-sm font-medium text-muted">{s.certifications}</p>
      <ul className="mt-2.5 space-y-2.5">
        {CERTIFICATIONS.map((c) => (
          <li key={c.slug}>
            <Link to={localePath(`/formations/${c.slug}`, lang)} className={`${tile} flex items-center gap-4 p-3`}>
              <Logo tool={c.tool} />
              <span className="min-w-0">
                <span className="block font-display font-semibold text-ink">{c.name}</span>
                <span className="mt-0.5 block text-sm text-muted">
                  {EXAM_QUESTION_COUNTS[c.slug]} {s.questions}, {FREE_QUESTIONS} {s.freeQuestions}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>

      <Link
        to={localePath("/formations", lang)}
        className="brand-gradient mt-6 block rounded-full px-6 py-3 text-center text-sm font-semibold text-white transition hover:opacity-90"
      >
        {s.cardLink}
      </Link>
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
