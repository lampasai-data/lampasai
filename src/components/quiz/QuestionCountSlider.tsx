import type { CSSProperties } from "react";
import { useLanguage } from "../../i18n";
import { countSteps } from "../../lib/quizRun";

/** Number of questions of an exam, by steps of 20. `value` null = all of them. */
export default function QuestionCountSlider({
  poolCount,
  value,
  onChange,
}: {
  poolCount: number;
  value: number | null;
  onChange: (count: number | null) => void;
}) {
  const { t } = useLanguage();
  const stepValues = countSteps(poolCount);
  if (stepValues.length <= 1) return null;
  const sliderIndex =
    value === null
      ? stepValues.length - 1
      : Math.max(
          0,
          stepValues.findIndex((v) => v === value),
        );
  return (
    <div className="mt-5">
      <div className="flex items-end justify-between gap-3">
        <span className="text-sm font-medium text-muted">{t.quiz.questionCountLabel}</span>
        <span className="font-display text-2xl leading-none font-semibold text-ink tabular-nums">
          {value === null ? poolCount : value}
        </span>
      </div>
      <input
        type="range"
        min={0}
        max={stepValues.length - 1}
        step={1}
        value={sliderIndex}
        onChange={(e) => {
          const v = stepValues[Number(e.target.value)];
          onChange(v >= poolCount ? null : v);
        }}
        aria-label={t.quiz.questionCountLabel}
        className="thin-range mt-3 w-full cursor-pointer"
        style={{ "--filled": `${(sliderIndex / (stepValues.length - 1)) * 100}%` } as CSSProperties}
      />
      <div className="mt-1 flex justify-between text-[11px] text-muted tabular-nums">
        <span>{stepValues[0]}</span>
        <span>{poolCount}</span>
      </div>
    </div>
  );
}
