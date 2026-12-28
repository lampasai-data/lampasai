import { useState } from "react";
import type { Question } from "../../data/types";
import { useLanguage } from "../../i18n";
import { localize } from "../../lib/i18nText";
import { CircledText } from "./QuestionText";

/** "match" question: items of a pool dragged, or clicked, onto their targets. */
export default function MatchAnswer({
  question,
  assigned: assignment,
  submitted,
  onAssign,
}: {
  question: Question;
  /** assigned[targetIndex] = pool index dropped there, or null. */
  assigned: (number | null)[];
  submitted: boolean;
  onAssign: (targetIndex: number, poolIndex: number | null) => void;
}) {
  const { lang, t } = useLanguage();
  const [dragPool, setDragPool] = useState<number | null>(null);

  return (
    <div className="mt-6 space-y-6">
      <div className="flex flex-wrap gap-2">
        {(question.pool ?? []).map((item, pi) => {
          // Already assigned to a target - drop it from the pool so
          // it can't be dragged onto a second target, and so the
          // pool only ever shows what's still up for grabs.
          if (assignment.includes(pi)) return null;
          return (
            // A plain <div> rather than a <button> - native drag-and-drop on
            // form controls (<button>/<input>) renders a blank/transparent
            // drag ghost in several browsers, since the OS-native widget
            // chrome interferes with the snapshot the browser captures for
            // the cursor to carry.
            <div
              key={localize(item, lang)}
              role="button"
              tabIndex={submitted ? -1 : 0}
              draggable={!submitted}
              onDragStart={() => setDragPool(pi)}
              onDragEnd={() => setDragPool(null)}
              onClick={() => {
                if (submitted) return;
                setDragPool((cur) => (cur === pi ? null : pi));
              }}
              onKeyDown={(e) => {
                if (submitted) return;
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setDragPool((cur) => (cur === pi ? null : pi));
                }
              }}
              className={`select-none rounded-lg border px-3 py-2 text-sm font-medium transition ${
                dragPool === pi
                  ? "border-teal bg-teal/10 text-ink"
                  : "border-black/10 bg-white text-ink/80 hover:border-teal/30"
              } ${submitted ? "opacity-60" : "cursor-grab active:cursor-grabbing"}`}
            >
              <CircledText text={localize(item, lang)} />
            </div>
          );
        })}
      </div>
      <div className="space-y-3">
        {(question.targets ?? []).map((target, ti) => {
          const assigned = assignment[ti];
          const isRight = submitted && assigned === target.correctPoolIndex;
          const isWrong = submitted && !isRight;
          return (
            <div
              key={localize(target.label, lang)}
              onDragOver={(e) => {
                if (!submitted) e.preventDefault();
              }}
              onDrop={() => {
                if (submitted || dragPool === null) return;
                onAssign(ti, dragPool);
                setDragPool(null);
              }}
              onClick={() => {
                if (submitted) return;
                if (dragPool !== null) {
                  onAssign(ti, dragPool);
                  setDragPool(null);
                } else if (assigned !== null) {
                  onAssign(ti, null);
                }
              }}
              className={`flex flex-col gap-1.5 rounded-xl border px-4 py-3 transition sm:flex-row sm:items-center sm:gap-2 ${
                submitted
                  ? isRight
                    ? "border-green/40 bg-green/10"
                    : "border-red-400/50 bg-red-50"
                  : dragPool !== null
                    ? "cursor-pointer border-dashed border-teal/50 bg-teal/[0.04]"
                    : "border-black/10 bg-white"
              }`}
            >
              <span className="text-sm font-medium text-ink/70 sm:w-1/3">
                <CircledText text={localize(target.label, lang)} />
              </span>
              <span
                className={`flex flex-1 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm ${
                  assigned !== null
                    ? isWrong
                      ? "border-red-300 bg-white text-red-600"
                      : "border-teal/30 bg-white text-ink"
                    : "border-dashed border-black/15 bg-black/[0.02] text-muted"
                }`}
              >
                <span>{assigned !== null ? localize((question.pool ?? [])[assigned], lang) : t.quiz.dropHere}</span>
                {assigned !== null && !submitted && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onAssign(ti, null);
                    }}
                    title={t.quiz.removeMatch}
                    aria-label={t.quiz.removeMatch}
                    className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-ink/40 transition hover:bg-black/[0.06] hover:text-ink"
                  >
                    ×
                  </button>
                )}
              </span>
              {isWrong && (
                <span className="text-xs font-medium text-green sm:w-1/4">
                  ✓ {localize((question.pool ?? [])[target.correctPoolIndex], lang)}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
