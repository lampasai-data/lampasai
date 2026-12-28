/** @jsxImportSource ../../lib/words */
import type { KeyboardEvent, ReactNode } from "react";

const COLUMNS: Record<number, string> = {
  3: "grid-cols-3",
  4: "grid-cols-2 @min-[640px]:grid-cols-4",
  5: "grid-cols-2 @min-[430px]:grid-cols-3 @min-[720px]:grid-cols-5",
  6: "grid-cols-2 @min-[430px]:grid-cols-3 @min-[720px]:grid-cols-6",
};

/**
 * A row of tiles, a drawing above a short name, one picked at a time. Once
 * inside, the arrow keys go from one to the next; past either end they are
 * left to the course (previous or next page).
 */
export default function PickTiles<K extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: { key: K; label: string; icon: ReactNode }[];
  value: K;
  onChange: (key: K) => void;
}) {
  function onKey(e: KeyboardEvent<HTMLDivElement>) {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    const next = options.findIndex((o) => o.key === value) + step;
    if (!step || !options[next]) return;
    e.preventDefault();
    e.stopPropagation();
    onChange(options[next].key);
    e.currentTarget.querySelectorAll("button")[next].focus();
  }

  return (
    <div role="group" aria-label={label} onKeyDown={onKey} className={`grid gap-2.5 ${COLUMNS[options.length] ?? COLUMNS[6]}`}>
      {options.map((o) => (
        <button
          key={o.key}
          type="button"
          aria-pressed={value === o.key}
          onClick={() => onChange(o.key)}
          className={`flex flex-col items-center gap-1.5 rounded-xl border px-1 py-3 text-center text-sm leading-tight font-medium transition @min-[430px]:whitespace-nowrap ${
            value === o.key ? "border-teal bg-teal/12 text-teal-dark shadow-sm" : "border-black/10 text-ink/75 hover:border-teal/50 hover:bg-teal/[0.04]"
          }`}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  );
}
