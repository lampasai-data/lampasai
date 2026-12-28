import { Fragment } from "react";
import type { Question } from "../../data/types";
import { useLanguage } from "../../i18n";
import { localize } from "../../lib/i18nText";
import { looksLikeCode } from "../../lib/quizText";
import CustomSelect from "../CustomSelect";
import { CircledText } from "./QuestionText";

/** "hotspot" question: a list of choices to fill in each blank. */
export default function HotspotAnswer({
  question,
  picks,
  submitted,
  onPick,
}: {
  question: Question;
  /** picks[blankIndex] = option chosen, or null. */
  picks: (number | null)[];
  submitted: boolean;
  onPick: (blankIndex: number, optionIndex: number) => void;
}) {
  const { lang, t } = useLanguage();
  const blanks = question.blanks ?? [];
  const renderSelect = (bi: number, code: boolean) => {
    const pick = picks[bi];
    const isRight = submitted && pick === blanks[bi].correctIndex;
    return (
      <CustomSelect
        options={blanks[bi].options.map((opt) => localize(opt, lang))}
        value={pick}
        disabled={submitted}
        placeholder={t.quiz.choosePlaceholder}
        onChange={(index) => onPick(bi, index)}
        className="inline-block w-auto min-w-[10rem] max-w-full align-middle"
        triggerClassName={`${code ? "font-mono text-[12px]" : ""} ${
          submitted
            ? isRight
              ? "border-green/40 bg-green/10 text-green"
              : "border-red-400/50 bg-red-50 text-red-600"
            : "border-black/15 bg-white text-ink"
        }`}
        optionsClassName={code ? "font-mono text-[12px]" : ""}
      />
    );
  };

  // When every blank is a fragment of the same formula (e.g. a
  // DAX expression split across several dropdowns), render them
  // all on one continuous line instead of one boxed row each.
  // Fragments are short and don't end with a sentence period;
  // full statements (even ones that reference a bracketed
  // column, like "[Accounts] montre ... l'année.") do, so they
  // keep their own row instead of being merged together.
  const blankLabels = blanks.map((b) => (b.label ? localize(b.label, lang) : ""));
  const allFormula =
    blanks.length > 1 &&
    blankLabels.every((text) => !text.trim().endsWith(".")) &&
    blankLabels.some((text) => looksLikeCode(text));

  if (allFormula) {
    const anyWrong = submitted && blanks.some((b, bi) => picks[bi] !== b.correctIndex);
    return (
      <div className="mt-6 rounded-xl border border-black/8 bg-white px-4 py-4">
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-2 font-mono text-[13px] tracking-tight text-ink/80">
          {blanks.map((blank, bi) => {
            const labelText = blank.label ? localize(blank.label, lang) : "";
            const [before, after] = labelText.includes("⬚") ? labelText.split("⬚") : [labelText, null];
            return (
              <Fragment key={bi}>
                {before && (
                  <span>
                    <CircledText text={before} />
                  </span>
                )}
                {renderSelect(bi, true)}
                {after && (
                  <span>
                    <CircledText text={after} />
                  </span>
                )}
              </Fragment>
            );
          })}
        </div>
        {anyWrong && (
          <div className="mt-3 space-y-1">
            {blanks.map(
              (blank, bi) =>
                picks[bi] !== blank.correctIndex && (
                  <p key={bi} className="text-xs font-medium text-green">
                    ✓ {localize(blank.options[blank.correctIndex], lang)}
                  </p>
                ),
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-3">
      {blanks.map((blank, bi) => {
        const pick = picks[bi];
        const isRight = submitted && pick === blank.correctIndex;
        const isWrong = submitted && !isRight;
        const labelText = blank.label ? localize(blank.label, lang) : "";
        const code = looksLikeCode(labelText);
        const [before, after] = labelText.includes("⬚") ? labelText.split("⬚") : [labelText, null];
        return (
          <div key={bi} className="flex flex-col gap-1.5 rounded-xl border border-black/8 bg-white px-4 py-3">
            <div
              className={`flex flex-wrap items-center gap-2 ${
                code ? "font-mono text-[13px] tracking-tight" : "text-sm"
              } text-ink/80`}
            >
              {before && (
                <span>
                  <CircledText text={before} />
                </span>
              )}
              {renderSelect(bi, code)}
              {after && (
                <span>
                  <CircledText text={after} />
                </span>
              )}
            </div>
            {isWrong && (
              <span className="text-xs font-medium text-green">
                ✓ {localize(blank.options[blank.correctIndex], lang)}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
