import { Link } from "react-router-dom";
import CertificationNext from "./CertificationNext";
import { COURSE_PASS_RATIO, quizPassed, type Course, type QuizResults } from "../../lib/courses";

// Last page of a course: the overall score over every chapter quiz, the
// detail per chapter, and either the course passed (80% or more) or the
// chapters to work on again, each with a way back to its lesson and its quiz.

const T = {
  fr: {
    passedBadge: "Formation réussie",
    failedBadge: "Pas encore validé",
    passedTitle: (title: string) => `Bravo, formation ${title} réussie`,
    failedTitle: "Encore un petit effort",
    passedText: "Les notions essentielles sont maîtrisées. La formation reste ouverte pour être revue à tout moment.",
    failedText: (pct: number) =>
      `${pct} % de bonnes réponses sur l'ensemble des quiz. Il en faut 80 % pour valider la formation : les notions ci-dessous sont à reprendre.`,
    overall: "de bonnes réponses",
    detail: "Détail par notion",
    toReview: "À retravailler",
    review: "Revoir la notion",
    retake: "Refaire le quiz",
    restart: "Revoir la formation",
    labTitle: "Place à la pratique",
    labText: "Des exercices à faire sur son ordinateur, pour appliquer toute la formation.",
    labCta: "Faire le TP",
    back: "Retour aux formations",
  },
  en: {
    passedBadge: "Course passed",
    failedBadge: "Not passed yet",
    passedTitle: (title: string) => `Well done, you passed the ${title} course`,
    failedTitle: "Almost there",
    passedText: "You've got the essentials. Review the course whenever you like, or move on.",
    failedText: (pct: number) =>
      `You got ${pct}% right over all the quizzes. You need 80% to pass the course: go back over the topics below.`,
    overall: "correct answers",
    detail: "Score by topic",
    toReview: "To work on",
    review: "Review the topic",
    retake: "Retake the quiz",
    restart: "Review the course",
    labTitle: "Now practise",
    labText: "Exercises to do on your own computer, to apply the whole course.",
    labCta: "Do the lab",
    back: "Back to courses",
  },
};

function Ring({ ratio, passed }: { ratio: number; passed: boolean }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 128 128" className="h-36 w-36 shrink-0" aria-hidden="true">
      <circle cx="64" cy="64" r={r} fill="none" className="stroke-black/[0.07]" strokeWidth="10" />
      <circle
        cx="64"
        cy="64"
        r={r}
        fill="none"
        stroke={passed ? "#1d9e75" : "#e0a33a"}
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={`${c * ratio} ${c}`}
        transform="rotate(-90 64 64)"
      />
      <text x="64" y="70" textAnchor="middle" className="fill-ink font-display text-[26px] font-semibold">
        {Math.round(ratio * 100)} %
      </text>
    </svg>
  );
}

export default function CourseResult({
  course,
  results,
  lang,
  onChapter,
  onQuiz,
  onRestart,
  onLab,
  backHref,
}: {
  course: Course;
  results: QuizResults;
  lang: "fr" | "en";
  onChapter: (chapterIndex: number) => void;
  onQuiz: (quizId: string) => void;
  onRestart: () => void;
  /** Opens the course's lab, when it has one. */
  onLab?: () => void;
  backHref: string;
}) {
  const t = T[lang];
  const rows = course.chapters.flatMap((chapter, c) => {
    const quiz = chapter.steps.find((s) => s.kind === "quiz");
    if (!quiz) return [];
    const r = results[quiz.id] ?? { score: 0, total: quiz.kind === "quiz" ? quiz.questions.length : 0 };
    return [{ chapter, c, quizId: quiz.id, ...r, ratio: r.total ? r.score / r.total : 0 }];
  });
  const score = rows.reduce((n, r) => n + r.score, 0);
  const total = rows.reduce((n, r) => n + r.total, 0);
  const ratio = total ? score / total : 0;
  const passed = ratio >= COURSE_PASS_RATIO && rows.every((r) => quizPassed(r));
  const weak = rows.filter((r) => r.ratio < COURSE_PASS_RATIO).sort((a, b) => a.ratio - b.ratio);

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-col items-center gap-6 rounded-3xl border border-black/[0.06] bg-white px-6 py-10 text-center shadow-sm sm:flex-row sm:px-10 sm:text-left">
        <Ring ratio={ratio} passed={passed} />
        <div>
          <span
            className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${
              passed ? "bg-green/12 text-green-ink" : "bg-amber-500/15 text-amber-ink"
            }`}
          >
            {passed ? t.passedBadge : t.failedBadge}
          </span>
          <h1 className="mt-3 font-display text-2xl font-semibold leading-tight text-ink sm:text-[2rem]">
            {passed ? t.passedTitle(course.title) : t.failedTitle}
          </h1>
          <p className="mt-3 max-w-xl leading-relaxed text-ink/80">
            {passed ? t.passedText : t.failedText(Math.round(ratio * 100))}
          </p>
          <p className="mt-2 text-sm text-muted">
            {score} / {total} {t.overall}
          </p>
        </div>
      </div>

      {!passed && weak.length > 0 && (
        <div className="rounded-2xl border border-amber-500/25 bg-white p-5 shadow-sm sm:p-6">
          <p className="font-display text-base font-semibold text-ink">{t.toReview}</p>
          <ul className="mt-3 flex flex-col divide-y divide-black/[0.06]">
            {weak.map((w) => (
              <li key={w.quizId} className="flex flex-col gap-3 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-medium text-ink">{w.chapter.title}</p>
                  <p className="text-sm text-amber-ink">
                    {w.score} / {w.total}
                  </p>
                </div>
                <div className="flex shrink-0 gap-2">
                  <button
                    type="button"
                    onClick={() => onChapter(w.c)}
                    className="rounded-full border border-black/10 bg-white px-4 py-2 text-sm font-medium text-ink transition hover:bg-black/[0.04]"
                  >
                    {t.review}
                  </button>
                  <button
                    type="button"
                    onClick={() => onQuiz(w.quizId)}
                    className="brand-gradient rounded-full px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
                  >
                    {t.retake}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="rounded-2xl border border-black/8 bg-white p-5 shadow-sm sm:p-6">
        <p className="font-display text-base font-semibold text-ink">{t.detail}</p>
        <ul className="mt-4 flex flex-col gap-3.5">
          {rows.map((row, i) => {
            const part = course.parts?.find((p) => p.id === row.chapter.part);
            const opensPart = part && rows[i - 1]?.chapter.part !== part.id;
            return (
            <li key={row.quizId} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5">
              {opensPart && <span className={`col-span-2 font-display text-sm font-semibold text-teal-dark ${i ? "mt-3" : ""}`}>{part.title}</span>}
              <span className="truncate text-sm text-ink">{row.chapter.title}</span>
              <span className="text-sm font-semibold text-ink tabular-nums">
                {row.score} / {row.total}
              </span>
              <span className="col-span-2 h-1.5 overflow-hidden rounded-full bg-black/[0.06]">
                <span
                  className={`block h-full rounded-full ${row.ratio >= COURSE_PASS_RATIO ? "bg-green" : "bg-amber"}`}
                  style={{ width: `${Math.round(row.ratio * 100)}%` }}
                />
              </span>
            </li>
            );
          })}
        </ul>
      </div>

      {passed && onLab && (
        <div className="flex flex-col gap-4 rounded-2xl border border-teal/25 bg-teal/[0.06] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <p className="font-display text-lg font-semibold text-ink">{t.labTitle}</p>
            <p className="mt-1 text-ink/80">{t.labText}</p>
          </div>
          <button type="button" onClick={onLab} className="brand-gradient shrink-0 self-start rounded-full px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 sm:self-auto">
            {t.labCta}
          </button>
        </div>
      )}

      {passed && <CertificationNext course={course.slug} lang={lang} />}

      <div className="flex flex-wrap justify-center gap-3">
        <button
          type="button"
          onClick={onRestart}
          className="rounded-full border border-teal/40 bg-white px-5 py-2.5 text-sm font-medium text-teal-dark transition hover:bg-teal/10"
        >
          {t.restart}
        </button>
        <Link to={backHref} className="brand-gradient rounded-full px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90">
          {t.back}
        </Link>
      </div>
    </section>
  );
}
