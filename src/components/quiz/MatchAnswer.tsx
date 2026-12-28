import { useState } from "react";
import { createPortal } from "react-dom";
import type { Question } from "../../data/types";
import { useMouseDrag } from "../../hooks/useMouseDrag";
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
  // Item picked with a click, waiting for its target.
  const [pickedItem, setPickedItem] = useState<number | null>(null);
  const { drag, press, endedDrag } = useMouseDrag((item, target) => {
    onAssign(target, item);
    setPickedItem(null);
  });
  const pool = question.pool ?? [];

  return (
    <div className="mt-6 space-y-6">
      <div className="flex flex-wrap gap-2">
        {pool.map((item, pi) => {
          // Already assigned to a target - drop it from the pool so
          // it can't be dragged onto a second target, and so the
          // pool only ever shows what's still up for grabs.
          if (assignment.includes(pi)) return null;
          return (
            <div
              key={localize(item, lang)}
              role="button"
              tabIndex={submitted ? -1 : 0}
              onPointerDown={(e) => {
                if (!submitted) press(pi, e);
              }}
              onClick={() => {
                if (submitted || endedDrag()) return;
                setPickedItem((cur) => (cur === pi ? null : pi));
              }}
              onKeyDown={(e) => {
                if (submitted) return;
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setPickedItem((cur) => (cur === pi ? null : pi));
                }
              }}
              className={`select-none rounded-lg border px-3 py-2 text-sm font-medium transition ${
                pickedItem === pi || drag?.item === pi
                  ? "border-teal bg-teal/10 text-ink"
                  : "border-black/10 bg-white text-ink/80 hover:border-teal/30"
              } ${submitted ? "opacity-60" : drag?.item === pi ? "opacity-40" : "cursor-grab"}`}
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
              data-drop={submitted ? undefined : ti}
              onClick={() => {
                if (submitted) return;
                if (pickedItem !== null) {
                  onAssign(ti, pickedItem);
                  setPickedItem(null);
                } else if (assigned !== null) {
                  onAssign(ti, null);
                }
              }}
              className={`flex flex-col gap-1.5 rounded-xl border px-4 py-3 transition sm:flex-row sm:items-center sm:gap-2 ${
                submitted
                  ? isRight
                    ? "border-green/40 bg-green/10"
                    : "border-red-400/50 bg-red-50"
                  : drag?.over === ti
                    ? "border-teal bg-teal/10"
                    : pickedItem !== null || drag
                      ? "cursor-pointer border-dashed border-teal/50 bg-teal/[0.04]"
                      : assigned !== null
                        ? "cursor-pointer border-black/10 bg-white"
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
                <span>{assigned !== null ? localize(pool[assigned], lang) : t.quiz.dropHere}</span>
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
                  ✓ {localize(pool[target.correctPoolIndex], lang)}
                </span>
              )}
            </div>
          );
        })}
      </div>
      {/* In <body>: the question card is animated, which would offset it. */}
      {drag &&
        createPortal(
          <div
            aria-hidden="true"
            style={{ left: drag.x, top: drag.y, width: drag.width }}
            className="pointer-events-none fixed z-50 rounded-lg border border-teal bg-white px-3 py-2 text-sm font-medium text-ink shadow-lg"
          >
            <CircledText text={localize(pool[drag.item], lang)} />
          </div>,
          document.body,
        )}
    </div>
  );
}
