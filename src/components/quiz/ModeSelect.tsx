import { useNavigate } from "react-router-dom";
import type { QuizRun } from "../../hooks/useQuizRun";
import { useLanguage } from "../../i18n";
import { FREE_QUESTION_LIMIT } from "../../lib/freeQuota";
import { certificationsPath } from "../../lib/localePath";
import BackLink from "../BackLink";
import { ClockIcon, ExamIcon, PodiumIcon } from "./icons";
import QuestionCountSlider from "./QuestionCountSlider";

/** First screen: free training or exam, and the run to resume if there is one. */
export default function ModeSelect({ run }: { run: QuizRun }) {
  const {
    slug,
    user,
    cert,
    isPro,
    queue,
    results,
    setup,
    pendingResume,
    backLabel,
    resume,
    startExam,
    startTraining,
    unlock,
  } = run;
  const { lang, t } = useLanguage();
  const navigate = useNavigate();

  return (
    <>
      <section className="quiz-cursors mx-auto max-w-3xl px-6 pt-10 pb-24">
        <BackLink to={certificationsPath(lang)} label={backLabel} />
        <h1 className="mt-6 font-display text-2xl font-semibold text-ink">{t.quiz.modeSelectTitle}</h1>

        {pendingResume && (
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-teal/25 bg-teal/5 px-5 py-4">
            {/* Names the mode and the progress: "resume" on its own left
                the user guessing whether they were about to fall back into
                the free run or the exam. */}
            <span className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-sm">
              <span className="text-muted">{t.quiz.resumeRunHint}</span>
              <span className="rounded-full border border-teal/30 bg-white px-3 py-1 text-xs font-semibold text-teal-dark">
                {pendingResume.mode === "exam" ? t.quiz.modeExamTitle : t.quiz.modeTrainingTitle}
              </span>
              <span className="text-ink/80">
                {t.quiz.answeredCount(Object.keys(results).length, queue.length)}
              </span>
            </span>
            <button
              type="button"
              onClick={resume}
              className="shrink-0 rounded-full border border-teal/40 bg-white px-5 py-2 text-sm font-medium text-teal-dark transition hover:bg-teal/5"
            >
              {t.quiz.resumeRun}
            </button>
          </div>
        )}

        <div className={`mt-6 grid grid-cols-1 gap-5 ${isPro ? "" : "sm:grid-cols-2"}`}>
          {/* Free (quota-limited) training, for anyone without access to this
              certification, signed in or not: the end of a course leads
              here to choose between the free questions and the paid exam. */}
          {!isPro && (
            <div className="flex h-full flex-col rounded-2xl border border-black/8 bg-white p-6 shadow-sm">
              <h3 className="font-display text-lg font-medium text-ink">
                {t.quiz.modeTrainingTitle}
                <span className="ml-2 text-sm font-normal text-muted">
                  {t.quiz.domainQuestionCount(
                    Math.min(FREE_QUESTION_LIMIT, cert.questions.filter((q) => !q.examOnly).length),
                  )}
                </span>
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{t.quiz.modeTrainingDesc}</p>
              <button
                type="button"
                onClick={startTraining}
                className="brand-gradient mt-5 rounded-full px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90"
              >
                {t.quiz.startTraining}
              </button>
            </div>
          )}

          <div className="flex h-full flex-col rounded-2xl border border-teal/25 bg-white p-6 shadow-sm">
            <h3 className="flex items-center gap-2 font-display text-lg font-medium text-ink">
              {t.quiz.modeExamTitle}
              <ClockIcon className="h-4 w-4 text-teal-dark" />
            </h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">{t.quiz.modeExamDesc}</p>
            {isPro ? (
              <>
                <QuestionCountSlider poolCount={setup.poolCount} value={setup.count} onChange={setup.setCount} />
                <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={startExam}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-teal/40 px-5 py-2.5 text-sm font-medium text-teal-dark transition hover:bg-teal/5"
                  >
                    <ExamIcon className="h-4 w-4" />
                    {t.quiz.startExam}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/formations/${slug}/classement`)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-green/40 bg-green/5 px-5 py-2.5 text-sm font-medium text-green transition hover:bg-green/10"
                  >
                    <PodiumIcon className="h-4 w-4" />
                    {t.quiz.viewLeaderboard}
                  </button>
                </div>
              </>
            ) : (
              <button
                type="button"
                onClick={unlock}
                className="brand-gradient mt-5 rounded-full px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90"
              >
                {/* Logged out, we have no idea whether this visitor already
                    owns this certification - so don't assert they need to
                    unlock it. Once signed in, purchasedIds is known and
                    "unlock" is accurate. */}
                {user ? t.quiz.modeExamLocked : t.quiz.modeExamSignIn}
              </button>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
