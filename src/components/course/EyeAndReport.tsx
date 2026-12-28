/** @jsxImportSource ../../lib/words */
import { useState, type ReactNode } from "react";
import PickTiles from "./PickTiles";

// Visual rules gone through one at a time: what the eye sees, next to what it
// changes in a report. The report is a function: its words follow the language.

export interface VisualRule {
  key: string;
  label: string;
  rule: string;
  tip: string;
  /** In a 136 x 76 box. */
  eye: ReactNode;
  /** In a 320 x 180 box. */
  report: () => ReactNode;
}

function Panel({ name, text, accent = false, children }: { name: string; text: string; accent?: boolean; children: ReactNode }) {
  return (
    <figure className={`flex flex-col rounded-xl p-4 sm:p-5 ${accent ? "bg-teal/[0.07]" : "bg-black/[0.025]"}`}>
      <p className={`text-xs font-semibold ${accent ? "text-teal-dark" : "text-muted"}`}>{name}</p>
      <div className="my-3 flex flex-1 items-center justify-center">{children}</div>
      <figcaption className="text-center text-[0.9375rem] font-medium leading-snug text-ink">{text}</figcaption>
    </figure>
  );
}

export default function EyeAndReport({ label, rules }: { label: string; rules: VisualRule[] }) {
  const [key, setKey] = useState(rules[0].key);
  const r = rules.find((x) => x.key === key)!;
  const Report = r.report;
  return (
    <div data-no-zone className="@container rounded-2xl border border-black/10 bg-white p-5 shadow-sm sm:p-6">
      <PickTiles
        label={label}
        value={key}
        onChange={setKey}
        options={rules.map((x) => ({
          key: x.key,
          label: x.label,
          icon: <svg viewBox="8 4 120 68" className="h-9 w-full" aria-hidden="true">{x.eye}</svg>,
        }))}
      />
      <div key={key} className="mt-4 grid animate-[course-step-in_.25s_ease-out] gap-4 @min-[620px]:grid-cols-2">
        <Panel name="Ce que l'œil voit" text={r.rule}>
          <svg viewBox="0 0 136 76" className="h-44 w-full @min-[620px]:h-52" aria-hidden="true">{r.eye}</svg>
        </Panel>
        <Panel accent name="Dans ton rapport" text={r.tip}>
          <svg viewBox="0 0 320 180" className="h-44 w-full rounded-lg border border-black/8 bg-white @min-[620px]:h-52" aria-hidden="true"><Report /></svg>
        </Panel>
      </div>
    </div>
  );
}
