import { motion } from "motion/react";
import lampasLogo from "../../assets/lampas-badge.webp";
import { CERT_LOGOS } from "../../data/certLogos";
import type { QuizRun } from "../../hooks/useQuizRun";
import { useLanguage } from "../../i18n";
import { localize } from "../../lib/i18nText";
import { formatTime, type QuizMode } from "../../lib/quizRun";

/** Top of a run: certification, timer, points and progress. */
export default function RunHeader({ run, mode }: { run: QuizRun; mode: QuizMode }) {
  const { slug, cert, isPro, clock, points, answeredCount, runSize, remainingFlagged, goToFirstFlagged } = run;
  const { lang, t } = useLanguage();

  return (
    <>
      <div className="mt-4 flex w-full min-w-0 flex-wrap items-center justify-between gap-4 border-b border-black/[0.06] pb-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <img src={CERT_LOGOS[slug] ?? lampasLogo} alt="" className="h-8 w-8 object-contain" />
          <h1 className="flex flex-wrap items-baseline gap-x-1.5 font-display text-base font-semibold leading-tight text-ink">
            {localize(cert.name, lang)}
            <span className="text-[11px] font-medium uppercase tracking-wide text-muted">
              · {mode === "exam" ? t.quiz.modeExamTitle : t.quiz.modeTrainingTitle}
            </span>
          </h1>
        </div>

        <div className="flex max-w-full flex-nowrap items-center gap-2.5 overflow-x-auto">
          {mode === "exam" && clock.endsAt ? (
            <>
              <span
                className={`inline-block min-w-[4rem] rounded-full px-2.5 py-1.5 text-center text-xs font-semibold tabular-nums ${
                  clock.remaining <= 60
                    ? "bg-red-600 text-white"
                    : "brand-gradient gradient-fill text-white"
                }`}
                title={t.quiz.examTimeLeft}
              >
                {formatTime(clock.remaining)}
              </span>
              <button
                type="button"
                onClick={clock.togglePause}
                title={clock.paused ? t.quiz.resumeExamTimer : t.quiz.pauseExamTimer}
                aria-label={clock.paused ? t.quiz.resumeExamTimer : t.quiz.pauseExamTimer}
                className="min-w-[2.25rem] rounded-full border border-black/10 bg-white px-2.5 py-1.5 text-xs font-medium text-ink shadow-sm transition hover:border-black/20 hover:bg-black/[0.02]"
              >
                {clock.paused ? "▶" : "⏸"}
              </button>
              <button
                type="button"
                onClick={clock.restart}
                title={t.quiz.resetExamTimer}
                aria-label={t.quiz.resetExamTimer}
                className="rounded-full border border-black/10 bg-white px-2.5 py-1.5 text-xs font-medium text-ink shadow-sm transition hover:border-black/20 hover:bg-black/[0.02]"
              >
                ↺
              </button>
            </>
          ) : mode === "exam" ? (
            <button
              type="button"
              onClick={clock.start}
              className="brand-gradient rounded-full px-3 py-1.5 text-xs font-medium text-white transition hover:opacity-90"
            >
              {t.quiz.startExamTimer}
            </button>
          ) : (
            isPro && (
              <span className="inline-block min-w-[4rem] brand-gradient gradient-fill rounded-full px-2.5 py-1.5 text-center text-xs font-semibold tabular-nums text-white">
                {formatTime(clock.elapsed)}
              </span>
            )
          )}
          {mode === "exam" && (
            <button
              type="button"
              onClick={clock.end}
              className="rounded-full border border-black/10 bg-white px-2.5 py-1.5 text-xs font-medium text-ink shadow-sm transition hover:border-black/20 hover:bg-black/[0.02]"
            >
              {t.quiz.endExam}
            </button>
          )}
          <div className="brand-gradient gradient-fill flex items-center gap-1.5 rounded-full px-3 py-1.5 text-white">
            <span className="font-display text-sm font-semibold leading-none">{points}</span>
            <span className="text-[11px] font-medium uppercase tracking-wide opacity-90">
              {points === 0 ? t.quiz.score.replace(/s$/, "") : t.quiz.score}
            </span>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-3 flex w-full max-w-3xl flex-wrap items-center justify-between gap-2 text-xs font-medium text-muted">
        <span>
          {t.quiz.answeredCount(answeredCount, runSize)}
        </span>
        {remainingFlagged > 0 && (
          <button
            type="button"
            onClick={goToFirstFlagged}
            className="font-medium text-amber underline decoration-amber/40 underline-offset-2 transition hover:text-amber/80"
          >
            {t.quiz.reviewFlagged(remainingFlagged)}
          </button>
        )}
      </div>

      <div className="mx-auto mt-1.5 h-0.5 w-full max-w-3xl overflow-hidden rounded-full bg-black/[0.06]">
        <motion.div
          className="brand-gradient gradient-fill h-full rounded-full"
          animate={{ width: `${runSize > 0 ? (answeredCount / runSize) * 100 : 0}%` }}
          transition={{ type: "spring", stiffness: 120, damping: 20 }}
        />
      </div>
    </>
  );
}
