import { useNavigate } from "react-router-dom";
import type { QuizRun } from "../../hooks/useQuizRun";
import { useLanguage } from "../../i18n";
import { USER_T } from "../../i18n/userArea";
import { accentOf } from "../../lib/certAccent";
import { GOAL_RATIO, getOfficialPass } from "../../lib/goals";
import { formatNumber } from "../../lib/i18nText";
import { domainScores, formatTime, type QuizMode } from "../../lib/quizRun";
import DomainBreakdown from "./DomainBreakdown";
import { ClockIcon, InfoIcon, PodiumIcon, RestartIcon, ShareIcon, TrophyIcon } from "./icons";
import ScoreRing from "./ScoreRing";

/**
 * Score, points and score per rubric of a finished run. `compact` is the
 * version shown next to the locked correction of a free run.
 */
export default function VerdictCard({
  run,
  mode,
  compact,
  onShare,
}: {
  run: QuizRun;
  mode: QuizMode;
  compact: boolean;
  onShare: () => void;
}) {
  const { slug, user, cert, isPro, results, runSize, score, points, clock, restart } = run;
  const { lang, t } = useLanguage();
  const navigate = useNavigate();
  const ratio = runSize > 0 ? score / runSize : 0;
  const officialPass = getOfficialPass(slug);
  const passed = mode === "exam" && ratio >= GOAL_RATIO;
  const doingWell = ratio >= GOAL_RATIO;

  return (
    <div className="overflow-hidden rounded-3xl border border-black/8 bg-white text-left shadow-sm">
      {/* Verdict: the ring on the left (how much), the verdict and the
            score on the right (what it means). */}
      <div
        className={`flex flex-wrap items-center justify-center gap-x-5 gap-y-3 sm:justify-start ${compact ? "px-5 py-4 lg:flex-nowrap" : "px-7 py-7 sm:flex-nowrap"}`}
        style={{
          background: `linear-gradient(120deg, ${
            (mode === "exam" ? passed : doingWell) ? "#1d9e7530" : accentOf(slug) + "30"
          } 0%, transparent 75%)`,
        }}
      >
        <ScoreRing
          pct={Math.round(ratio * 100)}
          goal={Math.round(GOAL_RATIO * 100)}
          className={compact ? "h-24 w-24 shrink-0" : "h-32 w-32 shrink-0"}
        />
        <div className="min-w-0 text-center sm:text-left">
          <span
            className={`inline-flex items-center rounded-full font-semibold whitespace-nowrap ${compact ? "px-2.5 py-1 text-xs" : "px-4 py-1.5 text-sm"} ${
              (mode === "exam" ? passed : doingWell)
                ? "border border-green/30 bg-green/10 text-green"
                : "border border-red-300 bg-red-50 text-red-600"
            }`}
          >
            {mode === "exam"
              ? passed
                ? t.quiz.trainingSuccess
                : t.quiz.trainingFail
              : doingWell
                ? t.quiz.goalReached
                : t.quiz.goalNotReached}
          </span>
          <p
            className={`font-display leading-none font-semibold text-ink tabular-nums ${compact ? "mt-2 text-3xl" : "mt-3 text-4xl"}`}
          >
            {score}
            <span className={compact ? "text-xl text-muted" : "text-2xl text-muted"}> / {runSize}</span>
          </p>
          <p className="mt-1 text-sm text-muted">{t.quiz.finishedScore}</p>
          {mode === "exam" && (
            <p className="mt-2 text-xs font-medium text-muted sm:text-[11px] sm:whitespace-nowrap">
              {t.quiz.passThresholdNote(Math.round(GOAL_RATIO * 100))}
            </p>
          )}
        </div>
        {/* Points earned, at the top right, level with the verdict (under it
              on a phone). */}
        <div className="flex shrink-0 flex-col items-stretch justify-between gap-3 sm:ml-auto sm:self-stretch">
          <div className="flex items-center gap-2.5 rounded-2xl border border-black/8 bg-white/70 px-3.5 py-2.5 shadow-sm">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-amber-ink">
              <TrophyIcon className="h-6 w-6" />
            </span>
            <span>
              <span className="block font-display text-2xl leading-tight font-semibold text-ink tabular-nums">
                {formatNumber(points, lang)}
              </span>
              <span className="block text-[11px] text-muted">{t.quiz.finishedPoints}</span>
            </span>
          </div>
          {/* Under the points, so the card has no row of its own for them. */}
          <div className="flex items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={restart}
              title={t.quiz.restart}
              aria-label={t.quiz.restart}
              className="brand-gradient flex h-10 w-10 items-center justify-center rounded-full text-white transition hover:opacity-90"
            >
              <RestartIcon className="h-[18px] w-[18px]" />
            </button>
            {mode === "exam" && user && (
              <button
                type="button"
                onClick={onShare}
                title={USER_T[lang].share.button}
                aria-label={USER_T[lang].share.button}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-black/12 bg-white text-ink shadow-sm transition hover:bg-black/[0.04]"
              >
                <ShareIcon className="h-[18px] w-[18px]" />
              </button>
            )}
            {mode === "exam" && (
              <button
                type="button"
                onClick={() => navigate(`/formations/${slug}/classement`)}
                title={t.quiz.viewLeaderboard}
                aria-label={t.quiz.viewLeaderboard}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-teal/40 bg-white text-teal-dark shadow-sm transition hover:bg-teal/5"
              >
                <PodiumIcon className="h-[18px] w-[18px]" />
              </button>
            )}
          </div>
        </div>
      </div>

      <div className={compact ? "px-4 pt-3 pb-4" : "px-7 pt-5 pb-7"}>
        {isPro && clock.timed && (
          <div className="grid grid-cols-2 gap-3 sm:max-w-[16rem] sm:grid-cols-1">
            <div className="flex items-center gap-3 rounded-2xl border border-black/8 bg-white px-3.5 py-3 shadow-sm">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-teal-dark">
                <ClockIcon className="h-5 w-5" />
              </span>
              <span>
                <span className="block font-display text-lg leading-tight font-semibold text-ink tabular-nums">
                  {formatTime(clock.elapsed)}
                </span>
                <span className="block text-[11px] text-muted">{t.quiz.finishedTime}</span>
              </span>
            </div>
          </div>
        )}

        {!isPro && (
          <p
            className={`mt-4 rounded-2xl border border-teal/25 bg-teal/5 px-4 py-3 text-sm leading-relaxed text-ink/80 ${
              // Always one line from tablet width up; side by side the cards
              // are half the page each, so the text shrinks to 10.5px to fit.
              doingWell && !compact ? "" : "sm:text-center sm:text-[13px] sm:whitespace-nowrap lg:px-2 lg:text-[10.5px]"
            }`}
          >
            {doingWell ? t.quiz.quotaCongrats : t.quiz.quotaEncourage}
          </p>
        )}

        {mode === "exam" && officialPass !== null && (
          <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-muted">
            <InfoIcon className="mt-px h-[18px] w-[18px] shrink-0 text-teal-dark" />
            {t.quiz.officialPassNote(Math.round(officialPass * 100))}
          </p>
        )}

        <DomainBreakdown slug={slug} rows={domainScores(slug, cert.questions, results)} mode={mode} compact={compact} />
      </div>
    </div>
  );
}
