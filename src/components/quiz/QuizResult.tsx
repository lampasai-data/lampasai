import { useState } from "react";
import type { QuizRun } from "../../hooks/useQuizRun";
import { useLanguage } from "../../i18n";
import { GOAL_RATIO } from "../../lib/goals";
import { CERT_LOGOS } from "../../data/certLogos";
import { localize } from "../../lib/i18nText";
import { certificationsPath } from "../../lib/localePath";
import { domainScores, type QuizMode } from "../../lib/quizRun";
import AuthPanel from "../AuthPanel";
import BackLink from "../BackLink";
import LockedReview from "../LockedReview";
import PodiumBanner from "../PodiumBanner";
import ProUpsell from "../ProUpsell";
import ShareResultModal from "../ShareResultModal";
import ExamReview from "./ExamReview";
import VerdictCard from "./VerdictCard";

/** Last screen of a run: the verdict, then the correction or the offer to unlock it. */
export default function QuizResult({ run, mode }: { run: QuizRun; mode: QuizMode }) {
  const {
    slug,
    user,
    profile,
    cert,
    isPro,
    results,
    runSize,
    score,
    points,
    flagged,
    answerLog,
    podiumRank,
    closePodium,
    backLabel,
    unlock,
  } = run;
  const { lang, t } = useLanguage();
  const [shareOpen, setShareOpen] = useState(false);

  // Free run: the result and the blurred correction sit side by side, so the
  // person sees what they would unlock without scrolling.
  const showLockedReview = !isPro && mode !== "exam" && Object.keys(results).length > 0;

  return (
    <section className={`quiz-cursors mx-auto px-6 py-10 text-center ${showLockedReview ? "max-w-5xl" : "max-w-2xl"}`}>
      {/* Back link lifted out of the card and flush with its left edge: sitting
          inside the p-10 padding it was inset twice over, and it cost the card
          a full row of height for a control that isn't part of the result. */}
      <div className="mb-4 text-left">
        <BackLink to={certificationsPath(lang)} label={backLabel} />
      </div>
      {podiumRank !== null && (
        <div className="mb-4">
          <PodiumBanner
            name={profile?.first_name ?? null}
            rank={podiumRank}
            certName={localize(cert.name, lang)}
            onClose={closePodium}
          />
        </div>
      )}
      <div className={showLockedReview ? "grid items-stretch gap-6 lg:grid-cols-2" : ""}>
        <VerdictCard run={run} mode={mode} compact={showLockedReview} onShare={() => setShareOpen(true)} />

        {showLockedReview && (
          <LockedReview
            outcomes={Object.keys(results)
              .map(Number)
              .sort((x, y) => x - y)
              .map((qi) => results[qi])}
            onUnlock={unlock}
          />
        )}
      </div>

      {shareOpen && (
        <ShareResultModal
          certName={localize(cert.name, lang)}
          certLogo={CERT_LOGOS[slug] ?? null}
          points={points}
          domains={domainScores(slug, cert.questions, results)
            .reverse()
            .slice(0, 3)
            .map((row) => ({ label: localize(row.label, lang), pct: row.pct }))}
          score={score}
          total={runSize}
          goal={Math.round(GOAL_RATIO * 100)}
          firstName={profile?.first_name ?? null}
          avatarUrl={profile?.avatar_url ?? null}
          onClose={() => setShareOpen(false)}
        />
      )}

      {mode === "exam" && (
        <ExamReview questions={cert.questions} results={results} answerLog={answerLog} flagged={flagged} />
      )}

      {!isPro && (
        <div className="mt-6 text-left">
          <p className="mb-4 text-center text-sm font-medium text-teal-dark">{t.quiz.quotaUnlockHint}</p>
          {user ? <ProUpsell certName={localize(cert.name, lang)} certSlug={slug} /> : <AuthPanel afterFreeQuota />}
        </div>
      )}
    </section>
  );
}
