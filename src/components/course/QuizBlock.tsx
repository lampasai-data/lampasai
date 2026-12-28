import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { courseAnswer, quizThreshold, type QuizAnswer, type QuizQuestion } from "../../lib/courses";
import { Rich } from "./SlideBlocks";

// End-of-chapter quiz: every question on one page, each corrected on its own,
// with the explanation shown once answered. The answer comes from the server at
// that moment: it is not in the page before. At least 2 correct answers out of 3
// pass it, which unlocks the next chapter (CourseViewer keeps the score).

const T = {
  fr: { several: (n: number) => `${n} réponses à choisir`, right: "Bonne réponse", wrong: "Pas tout à fait", failed: "Réponse non vérifiée : connexion à contrôler, puis nouvel essai.", score: (a: number, b: number) => `${a} / ${b} bonnes réponses`, retry: "Recommencer",
    continue: "Continuer",
    passed: "Notion validée",
    passedText: "Le chapitre suivant est débloqué.",
    lastText: "C'était le dernier quiz de la formation.",
    failedText: (n: number) => `Il en faut au moins ${n} pour continuer : explications à relire, puis nouvel essai.`,
  },
  en: { several: (n: number) => `Pick ${n} answers`, right: "Correct", wrong: "Not quite", failed: "Answer not checked: check the connection, then try again.", score: (a: number, b: number) => `${a} / ${b} correct`, retry: "Try again",
    continue: "Continue",
    passed: "Topic passed",
    passedText: "The next chapter is unlocked.",
    lastText: "That was the last quiz of the course.",
    failedText: (n: number) => `At least ${n} needed to continue: read the explanations, then try again.`,
  },
};

const RIGHT = "m5 12.5 4.5 4.5L19 7.5";
const WRONG = "M7 7l10 10M17 7 7 17";
const Mark = ({ ok, className = "h-4 w-4" }: { ok: boolean; className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={ok ? RIGHT : WRONG} />
  </svg>
);

/** Short answers sit two by two; a long one keeps the whole width. */
const isShort = (option: string) => option.replace(/[*`]/g, "").length <= 38;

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
    <div className="@container flex flex-col rounded-2xl border border-black/8 bg-white p-5 shadow-sm sm:p-7">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <p className="rounded-full bg-teal/12 px-3 py-1 text-xs font-semibold text-teal-dark">
          Question {n} / {total}
        </p>
        {multi && (
          <p className="text-xs font-medium text-muted">
            {t.several(q.pick)}
            {!checked && picked.length > 0 ? ` - ${picked.length} / ${q.pick}` : ""}
          </p>
        )}
      </div>
      <p className="mt-3.5 font-display text-lg font-medium leading-snug text-ink sm:text-xl"><Rich text={q.q} /></p>
      <div className={`mt-5 grid gap-3 ${q.options.every(isShort) ? "@min-[600px]:grid-cols-2" : ""}`}>
        {q.options.map((option, i) => {
          const isPicked = picked.includes(i);
          const isRight = correct.has(i);
          const [box, badge] = !checked
            ? isPicked
              ? ["border-teal bg-teal/[0.08] shadow-sm", "bg-teal text-white"]
              : ["border-black/10 hover:-translate-y-px hover:border-teal/50 hover:bg-teal/[0.03] hover:shadow-sm", "bg-black/[0.05] text-ink/70 group-hover:bg-teal/15 group-hover:text-teal-dark"]
            : isRight
              ? ["border-green bg-green/[0.08]", "bg-green text-white"]
              : isPicked
                ? ["border-red-500/50 bg-red-500/[0.06]", "bg-red-500 text-white"]
                : ["border-black/8 opacity-60", "bg-black/[0.05] text-ink/70"];
          return (
            <button
              key={i}
              type="button"
              onClick={() => toggle(i)}
              aria-pressed={isPicked}
              className={`group flex items-center gap-3.5 rounded-xl border px-4 py-3.5 text-left text-[0.9375rem] leading-snug text-ink transition ${box} ${checked ? "cursor-default" : ""} ${asking && isPicked ? "animate-pulse" : ""}`}
            >
              <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg font-display text-sm font-semibold transition ${badge}`}>
                {checked && (isRight || isPicked) ? <Mark ok={isRight} /> : String.fromCharCode(65 + i)}
              </span>
              <span className="min-w-0"><Rich text={option} /></span>
            </button>
          );
        })}
      </div>
      {failed && <p role="alert" className="mt-4 text-sm text-danger-ink">{t.failed}</p>}
      {key && (
        <div className={`mt-5 animate-[course-step-in_.25s_ease-out] rounded-xl px-4 py-3.5 text-[0.9375rem] ${ok ? "bg-green/[0.08]" : "bg-red-500/[0.07]"}`}>
          <p className={`font-semibold ${ok ? "text-green-ink" : "text-danger-ink"}`}>{ok ? t.right : t.wrong}</p>
          <p className="mt-0.5 leading-relaxed text-ink/85"><Rich text={key.explanation} /></p>
        </div>
      )}
    </div>
  );
}

export default function QuizBlock({
  title,
  course,
  quiz,
  questions,
  lang,
  last = false,
  onComplete,
  onContinue,
}: {
  title: string;
  course: string;
  quiz: string;
  questions: QuizQuestion[];
  lang: "fr" | "en";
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
  // swipe on a phone, or the numbered steps above. Once answered, the next number lights up.
  const track = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  /** Width of the strip at the last measure: a resize must not turn into a move. */
  const width = useRef(0);
  const show = (i: number) => {
    const el = track.current;
    if (!el) return;
    const target = Math.max(0, Math.min(total - 1, i));
    el.scrollTo({ left: target * el.clientWidth, behavior: "smooth" });
    setCurrent(target);
  };

  // The strip is as tall as the question in view, not as the tallest one, and
  // grows when its explanation comes in.
  useLayoutEffect(() => {
    const el = track.current;
    const slide = el?.children[current] as HTMLElement | undefined;
    if (!el || !slide) return;
    const fit = () => {
      el.style.height = `${slide.offsetHeight}px`;
      if (width.current === el.clientWidth) return;
      width.current = el.clientWidth;
      el.scrollLeft = current * el.clientWidth;
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(slide);
    return () => watch.disconnect();
  }, [current, round]);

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
      {/* The title and, on the same line, one step per question: where the reader
          is, what is right or wrong so far. */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
        <h1 className="font-display text-2xl leading-tight font-semibold text-ink sm:text-[2rem]">{title}</h1>
        <ol className="flex shrink-0 items-center">
          {questions.map((_, i) => {
            const answered = i in results;
            return (
              <li key={i} className="flex items-center">
                {i > 0 && <span aria-hidden="true" className={`h-0.5 w-5 sm:w-7 ${i - 1 in results ? "bg-teal/45" : "bg-black/10"}`} />}
                <button
                  type="button"
                  onClick={() => show(i)}
                  aria-label={`Question ${i + 1}`}
                  aria-current={i === current ? "step" : undefined}
                  className={`flex h-8 w-8 items-center justify-center rounded-full border-2 font-display text-sm font-semibold transition ${
                    answered
                      ? results[i]
                        ? "border-green bg-green text-white"
                        : "border-red-500 bg-red-500 text-white"
                      : i === current
                        ? "border-teal bg-teal/12 text-teal-dark"
                        : i === current + 1 && current in results
                          ? "border-teal bg-white text-teal-dark hover:bg-teal/12"
                          : "border-black/12 bg-white text-muted hover:border-teal/50"
                  } ${i === current ? "ring-4 ring-teal/15" : ""}`}
                >
                  {answered ? <Mark ok={results[i]} /> : i + 1}
                </button>
              </li>
            );
          })}
        </ol>
      </div>
      <div
        ref={track}
        onScroll={(e) => {
          const el = e.currentTarget;
          if (el.clientWidth !== width.current) return;
          setCurrent(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
        }}
        className="course-noscrollbar flex snap-x snap-mandatory items-start overflow-x-auto overflow-y-hidden overscroll-x-contain transition-[height] duration-300 ease-out motion-reduce:transition-none"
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
      {done === total && (
        <div
          className={`flex animate-[course-step-in_.25s_ease-out] items-center gap-3.5 rounded-2xl border px-4 py-3.5 ${
            passed ? "border-green/30 bg-green/[0.07]" : "border-red-500/30 bg-red-500/[0.07]"
          }`}
        >
          <span className={`hidden h-10 w-10 shrink-0 items-center justify-center rounded-full text-white sm:flex ${passed ? "bg-green" : "bg-red-500"}`}>
            <Mark ok={passed} className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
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
