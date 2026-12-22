import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { loadQuestions } from "../lib/quizData";
import { useLanguage, type Lang } from "../i18n";
import { localize } from "../lib/i18nText";
import { localePath } from "../lib/localePath";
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

const CERTS: Record<string, { code: string; name: string; other: string }> = {
  "power-bi": { code: "PL-300", name: "Microsoft Power BI Data Analyst", other: "snowflake" },
  snowflake: { code: "SnowPro Core COF-C03", name: "Snowflake SnowPro Core", other: "power-bi" },
};

const T = {
  fr: {
    back: "Toutes les formations",
    h1: (code: string) => `Questions ${code} gratuites, corrigées et expliquées`,
    intro: (n: number, name: string, total: number) =>
      `${n} questions d'entraînement à la certification ${name}, au format de l'examen, avec la bonne réponse et une explication pour chacune. Essaie de répondre avant d'ouvrir la correction. Pour aller plus loin, la banque complète compte ${total} questions, avec un mode examen chronométré.`,
    cta: "S'entraîner en conditions d'examen",
    reveal: "Voir la réponse et l'explication",
    answer: "Réponse",
    explanation: "Explication",
    loading: "Chargement des questions…",
    error: "Impossible de charger les questions pour le moment. Réessaie dans un instant.",
    notFound: "Cette certification n'existe pas.",
    other: (code: string) => `Questions ${code} gratuites`,
    zone: (i: number) => `Zone ${i}`,
    moreTitle: (total: number) => `Encore ${total} questions t'attendent`,
    moreText: "Hotspots, glisser-déposer, QCM : entraîne-toi sur toute la banque et passe le mode examen chronométré.",
  },
  en: {
    back: "All courses",
    h1: (code: string) => `Free ${code} practice questions with answers`,
    intro: (n: number, name: string, total: number) =>
      `${n} practice questions for the ${name} certification, in the exam format, each with the correct answer and an explanation. Try to answer before opening the solution. To go further, the full bank has ${total} questions, with a timed exam mode.`,
    cta: "Practice in exam conditions",
    reveal: "Show answer and explanation",
    answer: "Answer",
    explanation: "Explanation",
    loading: "Loading questions…",
    error: "Couldn't load the questions right now. Please try again in a moment.",
    notFound: "This certification doesn't exist.",
    other: (code: string) => `Free ${code} questions`,
    zone: (i: number) => `Area ${i}`,
    moreTitle: (total: number) => `${total} more questions are waiting`,
    moreText: "Hotspots, drag and drop, multiple choice: practice on the whole bank and take the timed exam mode.",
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
        else setQuestions(data.questions.filter((q) => !q.examOnly));
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [slug, cert]);

  if (!cert) {
    return (
      <section className="mx-auto max-w-3xl px-6 py-24">
        <BackLink to={localePath("/formations", lang)} label={t.back} />
        <p className="mt-8 text-muted">{t.notFound}</p>
      </section>
    );
  }

  const total = EXAM_QUESTION_COUNTS[slug as keyof typeof EXAM_QUESTION_COUNTS];
  const quizPath = localePath(`/formations/${slug}`, lang);
  const cta = (
    <Link
      to={quizPath}
      className="brand-gradient inline-flex rounded-full px-5 py-2.5 text-sm font-medium text-white shadow-sm transition hover:opacity-90"
    >
      {t.cta} →
    </Link>
  );

  return (
    <section className="mx-auto max-w-3xl px-6 py-24">
      <BackLink to={localePath("/formations", lang)} label={t.back} />
      <div className="mt-6 flex items-center gap-3">
        {CERT_LOGOS[slug] && <img src={CERT_LOGOS[slug]} alt="" className="h-9 w-9 object-contain" />}
        <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl">{t.h1(cert.code)}</h1>
      </div>
      <p className="mt-4 leading-relaxed text-muted">{t.intro(questions?.length || 20, cert.name, total)}</p>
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
        <h2 className="font-display text-lg font-semibold text-ink">{t.moreTitle(Math.max(total - (questions?.length ?? 20), 0))}</h2>
        <p className="mt-2 text-sm text-muted">{t.moreText}</p>
        <div className="mt-4">{cta}</div>
      </div>

      <p className="mt-8 text-sm">
        <Link to={localePath(`/questions/${cert.other}`, lang)} className="text-teal-dark hover:underline">
          {t.other(CERTS[cert.other].code)} →
        </Link>
      </p>
    </section>
  );
}
