import type { ReactNode } from "react";

// Small dark label shown under an element on hover and keyboard focus, in
// place of the browser's plain `title` bubble. It opens downwards by default: the
// dashboard cards clip anything that sticks out of their top edge. `align`
// keeps the label inside the card when the element sits near a side. `keys`
// shows a keyboard shortcut next to the label.
export default function Tooltip({
  label,
  align = "center",
  side = "bottom",
  keys,
  children,
}: {
  label: string;
  align?: "start" | "center" | "end";
  side?: "top" | "bottom";
  keys?: string;
  children: ReactNode;
}) {
  const place =
    align === "start" ? "left-0" : align === "end" ? "right-0" : "left-1/2 -translate-x-1/2";
  const arrow =
    align === "start" ? "left-4" : align === "end" ? "right-4" : "left-1/2 -translate-x-1/2";
  return (
    <span className="group/tip relative inline-flex">
      {children}
      <span
        role="tooltip"
        className={`pointer-events-none absolute z-40 whitespace-nowrap rounded-lg bg-ink px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg ring-1 ring-black/10 transition duration-150 group-focus-within/tip:translate-y-0 group-focus-within/tip:opacity-100 group-hover/tip:translate-y-0 group-hover/tip:opacity-100 ${side === "top" ? "bottom-full mb-2.5 translate-y-1" : "top-full mt-2.5 -translate-y-1"} ${place}`}
      >
        <span aria-hidden="true" className={`absolute h-2 w-2 rotate-45 bg-ink ${side === "top" ? "-bottom-1" : "-top-1"} ${arrow}`} />
        {label}
        {keys && <kbd className="ml-2 rounded bg-white/20 px-1.5 py-0.5 font-sans text-[11px]">{keys}</kbd>}
      </span>
    </span>
  );
}
