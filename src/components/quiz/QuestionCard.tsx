import { motion } from "motion/react";
import type { ReactNode } from "react";
import type { ActiveQuizRun } from "../../hooks/useQuizRun";
import { useLanguage } from "../../i18n";
import { localize } from "../../lib/i18nText";
import { needsValidateButton } from "../../lib/quizRun";
import ChoiceAnswer from "./ChoiceAnswer";
import HotspotAnswer from "./HotspotAnswer";
import { CheckCircleIcon } from "./icons";
import MatchAnswer from "./MatchAnswer";
import OrderAnswer from "./OrderAnswer";
import QuestionText from "./QuestionText";

function AnswerHint({ icon, children }: { icon: ReactNode; children: ReactNode }) {
  return (
    <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-teal/25 bg-teal/[0.08] px-3.5 py-1.5 text-xs font-semibold tracking-wide text-teal-dark">
      <span className="text-sm">{icon}</span>
      {children}
    </div>
  );
}

/** The way to answer, according to the type of question. */
function QuestionAnswer({ run }: { run: ActiveQuizRun }) {
  const { question, draft, submitted } = run;
  if (question.type === "match")
    return <MatchAnswer question={question} assigned={draft.match} submitted={submitted} onAssign={run.assignTarget} />;
  if (question.type === "hotspot")
    return <HotspotAnswer question={question} picks={draft.hotspot} submitted={submitted} onPick={run.pickBlank} />;
  if (question.type === "order")
    return <OrderAnswer question={question} arrangement={draft.order} submitted={submitted} onReorder={run.reorder} />;
  return <ChoiceAnswer question={question} picked={draft.picked} submitted={submitted} onToggle={run.toggleOption} />;
}

/** The current question: its text, the way to answer it, the explanation and the buttons. */
export default function QuestionCard({ run }: { run: ActiveQuizRun }) {
  const {
    mode,
    question,
    questionDomain,
    qIndex,
    pos,
    runSize,
    results,
    submitted,
    setup,
    isFlagged,
    canGoBack,
    canValidate,
    toggleFlag,
    previous,
    next,
    skip,
    validate,
  } = run;
  const { lang, t } = useLanguage();
  const isMulti = (question.correctIndexes?.length ?? 0) > 1;
  const needsValidation = needsValidateButton(question);

  return (
    <>
      <div className="flex items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
          <p className="brand-gradient gradient-fill rounded-full px-3.5 py-1 text-sm font-semibold tracking-wide text-white tabular-nums">
            {t.quiz.questionOf(pos + 1, runSize)}
          </p>
          {/* Neutral grey rather than the teal of the type hints just
              below: this labels where the question comes from, it is not
              an instruction about how to answer it. Training always shows
              it; an exam hides it unless the user opted in, since the real
              exam never tells you which domain a question belongs to. */}
          {questionDomain && (mode === "training" || setup.showDomain) && (
            <span className="inline-flex items-center rounded-full border border-black/10 bg-black/[0.03] px-2.5 py-1 text-[11px] font-medium text-muted">
              {localize(questionDomain.shortLabel, lang)}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={toggleFlag}
          title={isFlagged ? t.quiz.unflag : t.quiz.flag}
          aria-pressed={isFlagged}
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 shadow-sm transition ${
            isFlagged
              ? "border-amber bg-amber/10 text-amber"
              : "border-ink/40 bg-ink/5 text-ink hover:border-ink/70 hover:bg-ink/10"
          }`}
        >
          <span className="text-sm leading-none">{isFlagged ? "🚩" : "⚑"}</span>
        </button>
      </div>
      {question.image && (
        <img src={question.image} alt="" className="mt-3 mb-4 w-full max-w-xl rounded-xl border border-black/8" />
      )}
      <p className="mt-3 max-w-[48rem] whitespace-pre-line font-display text-base font-medium leading-snug text-ink">
        <QuestionText text={localize(question.question, lang)} />
      </p>
      {isFlagged && (
        <p className="mt-1 text-xs font-medium text-amber">
          {submitted ? t.quiz.flaggedAnsweredNotice : t.quiz.flaggedNotice}
        </p>
      )}
      {isMulti && (
        <AnswerHint icon={<CheckCircleIcon />}>
          {t.quiz.selectAnswers} {question.correctIndexes?.length ?? 0}
        </AnswerHint>
      )}
      {question.type === "order" && <AnswerHint icon="⇅">{t.quiz.dragHint}</AnswerHint>}
      {question.type === "match" && <AnswerHint icon="›">{t.quiz.matchHint}</AnswerHint>}
      {question.type === "hotspot" && <AnswerHint icon="▾">{t.quiz.hotspotHint}</AnswerHint>}

      <QuestionAnswer run={run} />

      {!submitted && (
        <div className="mt-5 flex flex-wrap items-center gap-3">
          {canGoBack && (
            <button
              type="button"
              onClick={previous}
              className="rounded-full border border-teal/40 px-4 py-1.5 text-xs font-medium text-teal-dark transition hover:bg-teal/5"
            >
              {t.quiz.previous}
            </button>
          )}
          {needsValidation && (
            <button
              type="button"
              onClick={validate}
              disabled={!canValidate}
              className="brand-gradient rounded-full px-4 py-1.5 text-xs font-medium text-white transition hover:opacity-90 disabled:opacity-40"
            >
              {question.type === "order" ? t.quiz.validateOrder : t.quiz.validate}
            </button>
          )}
          <button
            type="button"
            onClick={skip}
            className="rounded-full border border-teal/40 px-4 py-1.5 text-xs font-medium text-teal-dark transition hover:bg-teal/5"
          >
            {t.quiz.skip}
          </button>
        </div>
      )}

      {submitted && (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="mt-3"
        >
          {results[qIndex] === false && question.explanation && (
            <div className="rounded-2xl border border-red-100 bg-red-50/50 px-6 py-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-red-600">{t.quiz.explanationLabel}</p>
              <p className="mt-2 text-sm leading-relaxed text-ink/80">
                <QuestionText text={localize(question.explanation, lang)} />
              </p>
            </div>
          )}
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {canGoBack && (
              <button
                type="button"
                onClick={previous}
                className="rounded-full border border-teal/40 px-4 py-1.5 text-xs font-medium text-teal-dark transition hover:bg-teal/5"
              >
                {t.quiz.previous}
              </button>
            )}
            <button
              type="button"
              onClick={next}
              className="brand-gradient rounded-full px-4 py-1.5 text-xs font-medium text-white transition hover:opacity-90"
            >
              {t.quiz.next}
            </button>
          </div>
        </motion.div>
      )}
    </>
  );
}
