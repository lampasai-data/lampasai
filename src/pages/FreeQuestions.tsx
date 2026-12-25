import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { loadQuestions } from "../lib/quizData";
import { useLanguage, type Lang } from "../i18n";
import { localize } from "../lib/i18nText";
import { certificationsPath, localePath } from "../lib/localePath";
import { EXAM_QUESTION_COUNTS } from "../data/certificationDomains";
import { CERT_LOGOS } from "../data/certLogos";
import BackLink from "../components/BackLink";
import type { Question } from "../data/types";

// Public page of a certification's free questions, each with its answer and
// explanation: what people searching "PL-300 questions" are looking for, and
// a way in to the full quiz. Only questions that are free in the quiz too
// (exam_only = false) are shown - a paying visitor's session can read more
// rows, so the filter matters here, not just the database policy.
// scripts/prerender-routes.mjs writes the same content as static HTML for
// crawlers; keep the two in step.

const CERTS: Record<string, { code: string; other: string }> = {
  "power-bi": { code: "PL-300", other: "snowflake" },
  snowflake: { code: "SnowPro Core COF-C03", other: "power-bi" },
};

// The page shows the first 10 free questions only (the quiz's free mode keeps
// all 20). Keep in step with scripts/prerender-routes.mjs.
const SHOWN = 10;

const T = {
  fr: {
    back: "Toutes les formations",
    h1: (code: string) => `Questions ${code}`,
    cta: "S'entraîner en conditions d'examen",
    reveal: "Voir la réponse et l'explication",
    answer: "Réponse",
    explanation: "Explication",
    loading: "Chargement des questions…",
    error: "Impossible de charger les questions pour le moment. Merci de réessayer dans un instant.",
    notFound: "Cette certification n'existe pas.",
    other: (code: string) => `Questions ${code}`,
    zone: (i: number) => `Zone ${i}`,
    moreTitle: (total: number) => `Le mode examen compte ${total} questions`,
  },
  en: {
    back: "All courses",
    h1: (code: string) => `${code} questions`,
    cta: "Practice in exam conditions",
    reveal: "Show answer and explanation",
    answer: "Answer",
    explanation: "Explanation",
    loading: "Loading questions…",
    error: "Couldn't load the questions right now. Please try again in a moment.",
    notFound: "This certification doesn't exist.",
    other: (code: string) => `${code} questions`,
    zone: (i: number) => `Area ${i}`,
    moreTitle: (total: number) => `Exam mode has ${total} questions`,
  },
};

function Answer({ q, lang }: { q: Question; lang: Lang }) {
  const t = T[lang];
  const L = (x: { fr: string; en: string }) => localize(x, lang);
  if (q.type === "order") {
    return (
      <ol className="list-decimal space-y-1 pl-5">
        {(q.correctOrder ?? []).map((i) => (
          <li key={i}>{L(q.options![i])}</li>
        ))}
      </ol>
    );
  }
  if (q.type === "match") {
    return (
      <ul className="space-y-1">
        {(q.targets ?? []).map((target, i) => (
          <li key={i}>
            <span className="text-muted">{L(target.label)}</span> → <strong>{L(q.pool![target.correctPoolIndex])}</strong>
          </li>
        ))}
      </ul>
    );
  }
  if (q.type === "hotspot") {
    return (
      <ul className="space-y-1">
        {(q.blanks ?? []).map((blank, i) => (
          <li key={i}>
            <span className="text-muted">{blank.label ? L(blank.label) : t.zone(i + 1)}</span>
            {/* A code line ending in "=", "(" or "," reads straight into its blank. */}
            {blank.label && /[=(,]$/.test(L(blank.label).trim()) ? " " : lang === "fr" ? " : " : ": "}
            <strong>{L(blank.options[blank.correctIndex])}</strong>
          </li>
        ))}
      </ul>
    );
  }
  const correct = new Set(q.correctIndexes ?? []);
  return (
    <ul className="space-y-1.5">
      {(q.options ?? []).map((option, i) => (
        <li key={i} className={correct.has(i) ? "font-semibold text-teal-dark" : "text-muted"}>
          {correct.has(i) ? "✓ " : "✗ "}
          {L(option)}
        </li>
      ))}
    </ul>
  );
}

export default function FreeQuestions() {
  const { slug = "" } = useParams();
  const { lang } = useLanguage();
  const t = T[lang];
  const cert = CERTS[slug];
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!cert) return;
    let cancelled = false;
    setQuestions(null);
    setFailed(false);
    loadQuestions(slug)
      .then((data) => {
        if (cancelled) return;
        if (!data) setFailed(true);
        else setQuestions(data.questions.filter((q) => !q.examOnly).slice(0, SHOWN));
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [slug, cert]);

  if (!cert) {
    return (
      <section className="mx-auto max-w-3xl px-6 pt-10 pb-24">
        <BackLink to={certificationsPath(lang)} label={t.back} />
        <p className="mt-8 text-muted">{t.notFound}</p>
      </section>
    );
  }

  const total = EXAM_QUESTION_COUNTS[slug as keyof typeof EXAM_QUESTION_COUNTS];
  const quizPath = localePath(`/formations/${slug}`, lang);
  const cta = (
    <Link
      to={quizPath}
      className="brand-gradient inline-flex rounded-full px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90"
    >
      {t.cta}
    </Link>
  );

  return (
    <section className="mx-auto max-w-3xl px-6 pt-10 pb-24">
      <BackLink to={certificationsPath(lang)} label={t.back} />
      <div className="mt-6 flex items-center gap-3">
        {CERT_LOGOS[slug] && <img src={CERT_LOGOS[slug]} alt="" className="h-9 w-9 object-contain" />}
        <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">{t.h1(cert.code)}</h1>
      </div>
      <div className="mt-6">{cta}</div>

      {failed && <p className="mt-10 text-muted">{t.error}</p>}
      {!failed && !questions && <p className="mt-10 text-muted">{t.loading}</p>}

      {questions && (
        <ol className="mt-10 flex flex-col gap-6">
          {questions.map((q, n) => (
            <li key={q.id} className="rounded-2xl border border-black/8 bg-white p-6 shadow-sm">
              <h2 className="font-display text-xs font-semibold uppercase tracking-wide text-teal">
                Question {n + 1}
              </h2>
              {q.image && <img src={q.image} alt="" className="mt-3 max-w-full rounded-lg border border-black/8" />}
              <p className="mt-2 whitespace-pre-line font-display text-base font-medium text-ink">
                {localize(q.question, lang)}
              </p>
              {q.type === "choice" || !q.type ? (
                <ul className="mt-4 space-y-1.5 text-sm text-ink">
                  {(q.options ?? []).map((option, i) => (
                    <li key={i}>
                      {String.fromCharCode(65 + i)}. {localize(option, lang)}
                    </li>
                  ))}
                </ul>
              ) : null}
              <details className="group mt-5 rounded-xl bg-black/[0.03] px-4 py-3 text-sm">
                <summary className="cursor-pointer font-medium text-teal-dark">{t.reveal}</summary>
                <div className="mt-3">
                  <p className="mb-1 font-semibold text-ink">{t.answer}</p>
                  <Answer q={q} lang={lang} />
                  {q.explanation && (
                    <>
                      <p className="mt-4 mb-1 font-semibold text-ink">{t.explanation}</p>
                      <p className="whitespace-pre-line leading-relaxed text-ink">{localize(q.explanation, lang)}</p>
                    </>
                  )}
                </div>
              </details>
            </li>
          ))}
        </ol>
      )}


      <div className="mt-12 rounded-2xl border border-teal/20 bg-teal/[0.05] p-6">
        <h2 className="font-display text-lg font-semibold text-ink">{t.moreTitle(total)}</h2>
        <div className="mt-4">{cta}</div>
      </div>

      <p className="mt-8 flex flex-col gap-2 text-sm">
        {slug === "power-bi" && (
          <Link to={localePath("/guides/pl-300", lang)} className="text-teal-dark hover:underline">
            {lang === "en" ? "Guide: how to pass the PL-300" : "Guide : comment réussir le PL-300"}
          </Link>
        )}
        <Link to={localePath(`/questions/${cert.other}`, lang)} className="text-teal-dark hover:underline">
          {t.other(CERTS[cert.other].code)}
        </Link>
      </p>
    </section>
  );
}
