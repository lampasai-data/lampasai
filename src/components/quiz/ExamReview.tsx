import { useState } from "react";
import type { Question } from "../../data/types";
import { useLanguage } from "../../i18n";
import { localize } from "../../lib/i18nText";
import type { AnswerLog } from "../../lib/quizRun";
import AnswerSummary from "./AnswerSummary";
import QuestionText from "./QuestionText";

const REVIEW_PAGE_SIZE = 5;

/** Every answered question of an exam with its correction, five per page. */
export default function ExamReview({
  questions,
  results,
  answerLog,
  flagged,
}: {
  questions: Question[];
  results: Record<number, boolean>;
  answerLog: Record<number, AnswerLog>;
  flagged: Set<number>;
}) {
  const { lang, t } = useLanguage();
  const [expandedReview, setExpandedReview] = useState<Set<number>>(new Set());
  const [reviewErrorsOnly, setReviewErrorsOnly] = useState(false);
  const [reviewPage, setReviewPage] = useState(0);

  const reviewIds = Object.keys(results)
    .map(Number)
    .sort((a, b) => a - b)
    .filter((qi) => !reviewErrorsOnly || !results[qi]);
  const reviewPageCount = Math.max(1, Math.ceil(reviewIds.length / REVIEW_PAGE_SIZE));
  const currentReviewPage = Math.min(reviewPage, reviewPageCount - 1);
  const pagedReviewIds = reviewIds.slice(
    currentReviewPage * REVIEW_PAGE_SIZE,
    (currentReviewPage + 1) * REVIEW_PAGE_SIZE,
  );

  return (
    <div className="mt-8 text-left">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display text-base font-semibold text-ink">{t.quiz.reviewTitle}</h2>
        {reviewPageCount > 1 && (
          <div className="flex items-center gap-3 text-sm">
            <button
              type="button"
              onClick={() => setReviewPage((p) => Math.max(0, p - 1))}
              disabled={currentReviewPage === 0}
              className="rounded-full border border-black/10 px-4 py-1.5 text-xs font-medium text-ink transition hover:border-black/20 disabled:opacity-40"
            >
              {t.quiz.leaderboardPrev}
            </button>
            <span className="text-xs text-muted">
              {t.quiz.leaderboardPageOf(currentReviewPage + 1, reviewPageCount)}
            </span>
            <button
              type="button"
              onClick={() => setReviewPage((p) => Math.min(reviewPageCount - 1, p + 1))}
              disabled={currentReviewPage >= reviewPageCount - 1}
              className="rounded-full border border-black/10 px-4 py-1.5 text-xs font-medium text-ink transition hover:border-black/20 disabled:opacity-40"
            >
              {t.quiz.leaderboardNext}
            </button>
          </div>
        )}
        <button
          type="button"
          onClick={() => {
            setReviewErrorsOnly((v) => !v);
            setReviewPage(0);
          }}
          className="rounded-full border border-black/10 px-4 py-1.5 text-xs font-medium text-ink transition hover:border-black/20"
        >
          {reviewErrorsOnly ? t.quiz.reviewAll : t.quiz.reviewErrorsOnly}
        </button>
      </div>
      <div className="space-y-2">
        {pagedReviewIds.map((qi) => {
          const q = questions[qi];
          const correct = results[qi];
          const isExpanded = expandedReview.has(qi);
          return (
            <div
              key={qi}
              className={`overflow-hidden rounded-2xl border border-l-4 border-black/8 bg-white shadow-sm transition hover:shadow-md ${
                correct ? "border-l-green" : "border-l-red-400"
              }`}
            >
              <button
                type="button"
                onClick={() =>
                  setExpandedReview((prev) => {
                    const next = new Set(prev);
                    if (next.has(qi)) next.delete(qi);
                    else next.add(qi);
                    return next;
                  })
                }
                className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-sm"
              >
                <span className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                      correct ? "bg-green/15 text-green" : "bg-red-100 text-red-600"
                    }`}
                  >
                    <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5" aria-hidden="true">
                      <path
                        d={correct ? "M5 12.5l4.5 4.5L19 7.5" : "M6 6l12 12M18 6L6 18"}
                        stroke="currentColor"
                        strokeWidth="3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  {flagged.has(qi) && <span className="shrink-0">🚩</span>}
                  <span className="truncate font-medium text-ink">{localize(q.question, lang)}</span>
                </span>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  className={`h-4 w-4 shrink-0 text-muted transition-transform ${isExpanded ? "rotate-180" : ""}`}
                  aria-hidden="true"
                >
                  <path
                    d="M6 9l6 6 6-6"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
              {isExpanded && (
                <div className="border-t border-black/8 px-4 py-4">
                  <AnswerSummary question={q} log={answerLog[qi]} />
                  {q.explanation && (
                    <div className="mt-4 rounded-xl border border-teal/25 bg-teal/[0.06] p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-teal-dark">
                        {t.quiz.explanationLabel}
                      </p>
                      <p className="mt-2 text-sm leading-relaxed text-ink/80">
                        <QuestionText text={localize(q.explanation, lang)} />
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
