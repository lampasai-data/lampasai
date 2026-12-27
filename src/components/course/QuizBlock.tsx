import { useEffect, useRef, useState } from "react";
import { courseAnswer, quizPassed, quizThreshold, type QuizAnswer, type QuizQuestion } from "../../lib/courses";
import { Rich } from "./SlideBlocks";

// End-of-chapter quiz: every question on one page, each corrected on its own,
// with the explanation shown once answered. The answer comes from the server at
// that moment: it is not in the page before. At least 2 correct answers out of 3
// pass it, which unlocks the next chapter (CourseViewer keeps the score).

const T = {
  fr: { several: (n: number) => `${n} réponses à choisir`, right: "Bonne réponse", wrong: "Pas tout à fait", failed: "Réponse non vérifiée : connexion à contrôler, puis nouvel essai.", score: (a: number, b: number) => `${a} / ${b} bonnes réponses`, retry: "Recommencer",
    continue: "Continuer",
    prevQ: "Question précédente",
    nextQ: "Question suivante",
    rule: (n: number, t: number) => `Au moins ${n} bonnes réponses sur ${t} pour passer à la suite.`,
    already: (a: number, b: number) => `Déjà validé avec ${a} / ${b}.`,
    passed: "Notion validée",
    passedText: "Le chapitre suivant est débloqué.",
    lastText: "C'était le dernier quiz de la formation.",
    failedText: (n: number) => `Il en faut au moins ${n} pour continuer : explications à relire, puis nouvel essai.`,
  },
  en: { several: (n: number) => `Pick ${n} answers`, right: "Correct", wrong: "Not quite", failed: "Answer not checked: check the connection, then try again.", score: (a: number, b: number) => `${a} / ${b} correct`, retry: "Try again",
    continue: "Continue",
    prevQ: "Previous question",
    nextQ: "Next question",
    rule: (n: number, t: number) => `Get at least ${n} of ${t} right to move on.`,
    already: (a: number, b: number) => `Already passed with ${a} / ${b}.`,
    passed: "Topic passed",
    passedText: "The next chapter is unlocked.",
    lastText: "That was the last quiz of the course.",
    failedText: (n: number) => `At least ${n} needed to continue: read the explanations, then try again.`,
  },
};

function Question({
  course,
  quiz,
  q,
  n,
  total,
  lang,
  onResult,
}: {
  course: string;
  quiz: string;
  q: QuizQuestion;
  n: number;
  total: number;
  lang: "fr" | "en";
  onResult: (ok: boolean) => void;
}) {
  const t = T[lang];
  const multi = q.pick > 1;
  const [picked, setPicked] = useState<number[]>([]);
  const [key, setKey] = useState<QuizAnswer | null>(null);
  const [asking, setAsking] = useState(false);
  const [failed, setFailed] = useState(false);
  const checked = key !== null;
  const correct = new Set(key?.answer);
  const ok = checked && picked.every((i) => correct.has(i));

  // Language changed after answering: the explanation follows.
  const shownIn = useRef(lang);
  useEffect(() => {
    if (!checked || shownIn.current === lang) return;
    let cancelled = false;
    courseAnswer<QuizAnswer>(course, lang, quiz, n - 1)
      .then((a) => {
        if (cancelled) return;
        shownIn.current = lang;
        setKey(a);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [checked, course, lang, quiz, n]);

  // No "check" button: a single-answer question is corrected on the click, a
  // multiple-answer one as soon as as many options are picked as it expects
  // (a second click on a picked option unpicks it before that).
  function toggle(i: number) {
    if (checked || asking) return;
    setFailed(false);
    const next = multi ? (picked.includes(i) ? picked.filter((x) => x !== i) : [...picked, i]) : [i];
    setPicked(next);
    if (next.length < q.pick) return;
    setAsking(true);
    shownIn.current = lang;
    courseAnswer<QuizAnswer>(course, lang, quiz, n - 1)
      .then((a) => {
        setKey(a);
        onResult(next.every((x) => a.answer.includes(x)));
      })
      .catch(() => {
        setPicked([]);
        setFailed(true);
      })
      .finally(() => setAsking(false));
  }

  return (
    <div className="h-full rounded-2xl border border-black/8 bg-white p-5 shadow-sm sm:p-6">
      <p className="text-sm font-medium text-teal-dark">
        Question {n} / {total}
      </p>
      <p className="mt-1.5 font-display text-[1.05rem] font-medium leading-snug text-ink"><Rich text={q.q} /></p>
      {multi && (
        <p className="mt-2 text-xs font-medium text-muted">
          {t.several(q.pick)}
          {!checked && picked.length > 0 ? ` - ${picked.length} / ${q.pick}` : ""}
        </p>
      )}
      <div className="mt-4 flex flex-col gap-2">
        {q.options.map((option, i) => {
          const isPicked = picked.includes(i);
          const state = !checked
            ? isPicked
              ? "border-teal bg-teal/[0.07]"
              : "border-black/10 hover:border-teal/40"
            : correct.has(i)
              ? "border-green bg-green/[0.08]"
              : isPicked
                ? "border-red-500/50 bg-red-500/[0.06]"
                : "border-black/10 opacity-70";
          return (
            <button
              key={i}
              type="button"
              onClick={() => toggle(i)}
              aria-pressed={isPicked}
              className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-left text-[0.95rem] text-ink transition ${state}`}
            >
              <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-black/[0.05] text-xs font-semibold text-muted">
                {String.fromCharCode(65 + i)}
              </span>
              <span><Rich text={option} /></span>
            </button>
          );
        })}
      </div>
      {failed && <p role="alert" className="mt-4 text-sm text-danger-ink">{t.failed}</p>}
      {key && (
        <div className={`mt-4 rounded-xl px-4 py-3 text-sm ${ok ? "bg-green/[0.08]" : "bg-red-500/[0.07]"}`}>
          <p className={`font-semibold ${ok ? "text-green-ink" : "text-danger-ink"}`}>{ok ? t.right : t.wrong}</p>
          <p className="mt-1 leading-relaxed text-ink/85"><Rich text={key.explanation} /></p>
        </div>
      )}
    </div>
  );
}

export default function QuizBlock({
  course,
  quiz,
  questions,
  lang,
  previous,
  last = false,
  onComplete,
  onContinue,
}: {
  course: string;
  quiz: string;
  questions: QuizQuestion[];
  lang: "fr" | "en";
  /** Best earlier attempt, if any. */
  previous?: { score: number; total: number };
  /** Last step of the course: there is no next chapter to unlock. */
  last?: boolean;
  /** Called once every question is answered. */
  onComplete: (score: number, total: number) => void;
  /** Moves on to the next step (shown once the quiz is passed). */
  onContinue: () => void;
}) {
  const t = T[lang];
  const [results, setResults] = useState<Record<number, boolean>>({});
  const [round, setRound] = useState(0);
  const done = Object.keys(results).length;
  const score = Object.values(results).filter(Boolean).length;
  const total = questions.length;
  const needed = quizThreshold(total);
  const passed = score >= needed;
  const reported = useRef(-1);
  // Questions sit side by side in a horizontal strip, one in view at a time:
  // swipe on a phone, arrows or dots elsewhere.
  const track = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const show = (i: number) => {
    const el = track.current;
    if (!el) return;
    const target = Math.max(0, Math.min(total - 1, i));
    el.scrollTo({ left: target * el.clientWidth, behavior: "smooth" });
    setCurrent(target);
  };

  useEffect(() => {
    if (done === total && reported.current !== round) {
      reported.current = round;
      onComplete(score, total);
    }
  }, [done, total, score, round, onComplete]);

  function retry() {
    setResults({});
    setRound((r) => r + 1);
    setCurrent(0);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div key={round} data-no-zone className="flex flex-col gap-4">
      <p className="text-sm text-muted">
        {t.rule(needed, total)}
        {previous && quizPassed(previous) && done < total ? ` ${t.already(previous.score, previous.total)}` : ""}
      </p>
      <div
        ref={track}
        onScroll={(e) => {
          const el = e.currentTarget;
          setCurrent(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
        }}
        className="course-noscrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
      >
        {questions.map((q, i) => (
          <div key={i} className="w-full shrink-0 snap-center px-0.5 py-0.5" aria-hidden={i !== current} inert={i !== current}>
            <Question
              course={course}
              quiz={quiz}
              q={q}
              n={i + 1}
              total={total}
              lang={lang}
              onResult={(ok) => setResults((r) => ({ ...r, [i]: ok }))}
            />
          </div>
        ))}
      </div>
      <div className="flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => show(current - 1)}
          disabled={current === 0}
          aria-label={t.prevQ}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white text-ink transition hover:bg-black/[0.04] disabled:opacity-30"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
        <div className="flex gap-1.5">
          {questions.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => show(i)}
              aria-label={`Question ${i + 1}`}
              aria-current={i === current}
              className={`h-2.5 rounded-full transition-all ${
                i === current
                  ? "w-6 bg-teal"
                  : i in results
                    ? results[i]
                      ? "w-2.5 bg-green/70"
                      : "w-2.5 bg-red-500/80"
                    : "w-2.5 bg-black/15"
              }`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => show(current + 1)}
          disabled={current === total - 1}
          aria-label={t.nextQ}
          className="flex h-9 w-9 items-center justify-center rounded-full border border-black/10 bg-white text-ink transition hover:bg-black/[0.04] disabled:opacity-30"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
            <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </button>
      </div>
      {done === total && (
        <div
          className={`flex items-center gap-3 rounded-xl border py-2 pl-4 pr-2 ${
            passed ? "border-green/30 bg-green/[0.07]" : "border-red-500/30 bg-red-500/[0.07]"
          }`}
        >
          <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3">
            <p className={`font-display text-base font-semibold ${passed ? "text-green-ink" : "text-danger-ink"}`}>
              {passed ? t.passed : t.score(score, total)}
              {passed && <span className="ml-2 rounded-full bg-green/15 px-2 py-0.5 text-sm tabular-nums">{score} / {total}</span>}
            </p>
            <p className="text-sm text-ink/80">{passed ? (last ? t.lastText : t.passedText) : t.failedText(needed)}</p>
          </div>
          <button
            type="button"
            onClick={retry}
            aria-label={t.retry}
            title={t.retry}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition ${
              passed
                ? "border border-black/10 bg-white text-ink hover:bg-black/[0.04]"
                : "brand-gradient text-white hover:opacity-90"
            }`}
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
              <path d="M3 3v5h5" />
            </svg>
          </button>
          {passed && (
            <button
              type="button"
              onClick={onContinue}
              className="brand-gradient shrink-0 rounded-full px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
            >
              {t.continue}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
