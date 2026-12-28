import type { Question } from "../../data/types";
import { useLanguage } from "../../i18n";
import { localize } from "../../lib/i18nText";
import type { AnswerLog } from "../../lib/quizRun";
import { looksLikeCode } from "../../lib/quizText";
import { CircledText } from "./QuestionText";
import { CheckCircleIcon } from "./icons";

const rowClass = (isRight: boolean) =>
  `rounded-lg border px-3 py-2 ${
    isRight ? "border-green/30 bg-green/5 text-ink/80" : "border-red-300 bg-red-50 text-red-600"
  }`;

/** The answer given to a question next to the right one, in the exam review. */
export default function AnswerSummary({ question: q, log }: { question: Question; log: AnswerLog | undefined }) {
  const { lang, t } = useLanguage();

  if (q.type === "order") {
    const order = log?.order ?? [];
    return (
      <div className="mt-3 space-y-1.5 text-sm">
        {(q.correctOrder ?? []).map((correctOptIdx, i) => {
          const userOptIdx = order[i];
          const isRight = userOptIdx === correctOptIdx;
          return (
            <div key={i} className={rowClass(isRight)}>
              <span className="font-medium text-ink/60">{i + 1}.</span>{" "}
              {userOptIdx !== undefined ? localize((q.options ?? [])[userOptIdx], lang) : "-"}
              {!isRight && (
                <span className="mt-1 block text-xs font-medium text-green">
                  <CheckCircleIcon className="mr-1.5 inline h-3.5 w-3.5 align-[-2px]" />
                  {localize((q.options ?? [])[correctOptIdx], lang)}
                </span>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  if (q.type === "match") {
    return (
      <div className="mt-3 space-y-1.5 text-sm">
        {(q.targets ?? []).map((target, ti) => {
          const assigned = log?.match?.[ti] ?? null;
          const isRight = assigned === target.correctPoolIndex;
          return (
            <div key={ti} className={rowClass(isRight)}>
              <span className="font-medium text-ink/70">
                <CircledText text={localize(target.label, lang)} />
              </span>
              {" -> "}
              {assigned !== null ? localize((q.pool ?? [])[assigned], lang) : t.quiz.dropHere}
              {!isRight && (
                <span className="mt-1 block text-xs font-medium text-green">
                  <CheckCircleIcon className="mr-1.5 inline h-3.5 w-3.5 align-[-2px]" />
                  {localize((q.pool ?? [])[target.correctPoolIndex], lang)}
                </span>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  if (q.type === "hotspot") {
    return (
      <div className="mt-3 space-y-1.5 text-sm">
        {(q.blanks ?? []).map((blank, bi) => {
          const pick = log?.hotspot?.[bi] ?? null;
          const isRight = pick === blank.correctIndex;
          const labelText = blank.label ? localize(blank.label, lang) : "";
          const answerText = pick !== null ? localize(blank.options[pick], lang) : "…";
          const filled = labelText.includes("⬚")
            ? labelText.replace("⬚", answerText)
            : `${labelText} ${answerText}`.trim();
          return (
            <div key={bi} className={`${rowClass(isRight)} ${looksLikeCode(labelText) ? "font-mono text-[13px]" : ""}`}>
              <CircledText text={filled} />
              {!isRight && (
                <span className="mt-1 block text-xs font-medium text-green">
                  <CheckCircleIcon className="mr-1.5 inline h-3.5 w-3.5 align-[-2px]" />
                  {localize(blank.options[blank.correctIndex], lang)}
                </span>
              )}
            </div>
          );
        })}
      </div>
    );
  }

  const picked = log?.picked ?? [];
  return (
    <div className="mt-3 space-y-1.5 text-sm">
      {(q.options ?? []).map((option, i) => {
        const isCorrect = (q.correctIndexes ?? []).includes(i);
        const isPicked = picked.includes(i);
        return (
          <div
            key={i}
            className={`rounded-lg border px-3 py-2 ${
              isCorrect
                ? "border-green/30 bg-green/5 text-green"
                : isPicked
                  ? "border-red-300 bg-red-50 text-red-600"
                  : "border-black/10 text-ink/70"
            }`}
          >
            {localize(option, lang)}
          </div>
        );
      })}
    </div>
  );
}
