import { motion } from "motion/react";
import type { Question } from "../../data/types";
import { useLanguage } from "../../i18n";
import { localize } from "../../lib/i18nText";
import { looksLikeCode } from "../../lib/quizText";

/** "choice" question: one or several options to pick. */
export default function ChoiceAnswer({
  question,
  picked,
  submitted,
  onToggle,
}: {
  question: Question;
  picked: number[];
  submitted: boolean;
  onToggle: (optionIndex: number) => void;
}) {
  const { lang } = useLanguage();

  return (
    <div className="mt-6 flex flex-col gap-2.5">
      {(question.options ?? []).map((option, i) => {
        const isCorrect = (question.correctIndexes ?? []).includes(i);
        const isPicked = picked.includes(i);
        const label = localize(option, lang);
        const letter = String.fromCharCode(65 + i);

        return (
          <motion.button
            key={label}
            type="button"
            whileTap={{ scale: 0.98 }}
            onClick={() => onToggle(i)}
            disabled={submitted}
            className={`flex items-center gap-3.5 rounded-xl border px-4 py-3 text-left text-[13px] transition ${
              submitted && isCorrect
                ? "border-green/40 bg-green/10 text-green"
                : submitted && isPicked
                  ? "border-red-400/50 bg-red-50 text-red-600"
                  : !submitted && isPicked
                    ? "border-teal/50 bg-teal/10 text-ink"
                    : "border-black/10 bg-white text-ink/80 hover:border-teal/30 hover:bg-black/[0.02]"
            }`}
          >
            <span
              className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                submitted && isCorrect
                  ? "bg-green/20 text-green"
                  : submitted && isPicked
                    ? "bg-red-100 text-red-600"
                    : !submitted && isPicked
                      ? "bg-teal/20 text-teal-dark"
                      : "bg-black/[0.04] text-muted"
              }`}
            >
              {letter}
            </span>
            <span className={looksLikeCode(label) ? "font-mono text-[13px] tracking-tight" : ""}>{label}</span>
            {submitted && (isCorrect || isPicked) && (
              <span className="ml-auto shrink-0 text-base leading-none">{isCorrect ? "✓" : "✕"}</span>
            )}
          </motion.button>
        );
      })}
    </div>
  );
}
