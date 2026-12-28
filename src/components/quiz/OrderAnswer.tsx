import { Reorder } from "motion/react";
import { useEffect } from "react";
import type { Question } from "../../data/types";
import { setGrabbing } from "../../hooks/useMouseDrag";
import { useLanguage } from "../../i18n";
import { localize } from "../../lib/i18nText";
import { looksLikeCode } from "../../lib/quizText";

/** "order" question: items dragged into the right order. */
export default function OrderAnswer({
  question,
  arrangement,
  submitted,
  onReorder,
}: {
  question: Question;
  /** Option indexes in their current order. */
  arrangement: number[];
  submitted: boolean;
  onReorder: (arrangement: number[]) => void;
}) {
  const { lang } = useLanguage();
  useEffect(() => () => setGrabbing(false), []);

  return (
    <Reorder.Group axis="y" values={arrangement} onReorder={onReorder} className="mt-6 flex flex-col gap-3">
      {arrangement.map((optIdx, position) => {
        const isCorrectPos = submitted && question.correctOrder?.[position] === optIdx;
        const isWrongPos = submitted && !isCorrectPos;
        const label = localize((question.options ?? [])[optIdx], lang);

        return (
          <Reorder.Item
            key={optIdx}
            value={optIdx}
            drag={!submitted}
            onDragStart={() => setGrabbing(true)}
            onDragEnd={() => setGrabbing(false)}
            whileDrag={{ scale: 1.02, boxShadow: "0 8px 24px rgba(0,0,0,0.12)" }}
            className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm select-none transition-colors ${
              submitted
                ? isCorrectPos
                  ? "border-green/40 bg-green/10 text-green"
                  : "border-red-400/50 bg-red-50 text-red-600"
                : "cursor-grab border-black/10 bg-white text-ink/80"
            }`}
          >
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                isWrongPos ? "bg-red-100 text-red-600" : "bg-black/5 text-ink/60"
              }`}
            >
              {position + 1}
            </span>
            <span className={`flex-1 ${looksLikeCode(label) ? "font-mono text-[13px] tracking-tight" : ""}`}>
              {label}
            </span>
            {!submitted && (
              <span className="text-muted" aria-hidden="true">
                ⠿
              </span>
            )}
          </Reorder.Item>
        );
      })}
    </Reorder.Group>
  );
}
