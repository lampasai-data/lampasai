import { useEffect, useRef, useState } from "react";

/** "scroll": a long page scrolls. "split": it is cut into several screens. */
export type PresentMode = "scroll" | "split";

const T = {
  fr: {
    present: "Présenter",
    scroll: ["Avec défilement", "Les pages longues défilent"],
    split: ["Sans défilement", "Coupées en plusieurs écrans"],
  },
  en: {
    present: "Present",
    scroll: ["With scrolling", "Long pages scroll down"],
    split: ["Without scrolling", "Cut into several screens"],
  },
};

const line = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;
const ICONS = {
  scroll: <><rect x="5" y="3" width="14" height="18" rx="2.500" /><path d="M12 8v8M9 13l3 3 3-3" /></>,
  split: <><rect x="3" y="4" width="18" height="7" rx="1.800" /><rect x="3" y="13.500" width="18" height="7" rx="1.800" /></>,
};

/** Starts the presentation, in one of two ways; the last one used is marked. */
export default function PresentButton({ lang, mode, onStart }: { lang: "fr" | "en"; mode: PresentMode; onStart: (mode: PresentMode) => void }) {
  const t = T[lang];
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div ref={root} className="relative hidden sm:block">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-label={t.present}
        title={open ? undefined : t.present}
        aria-haspopup="menu"
        aria-expanded={open}
        className={`flex h-8 w-8 items-center justify-center rounded-full border transition ${open ? "border-teal/50 bg-teal/12 text-teal-dark" : "border-black/10 text-ink hover:border-teal/40 hover:bg-teal/[0.07] hover:text-teal-dark"}`}
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" {...line}>
          <path d="M3 4h18M4.500 4v10a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V4M12 16v2.500M8.500 21l3.500-2.500 3.500 2.500" />
          <path d="m10.500 7.500 4 2.500-4 2.500z" fill="currentColor" />
        </svg>
      </button>
      {open && (
        <div role="menu" className="fixed top-[3.6rem] right-4 z-50 w-max animate-[course-step-in_.18s_ease-out] rounded-2xl border border-black/10 bg-white p-1.5 shadow-xl sm:right-6">
          {(["scroll", "split"] as const).map((key) => (
            <button
              key={key}
              type="button"
              role="menuitemradio"
              aria-checked={mode === key}
              onClick={() => {
                setOpen(false);
                onStart(key);
              }}
              className={`flex w-full items-center gap-3 rounded-xl py-1.5 pr-4 pl-2 text-left whitespace-nowrap transition hover:bg-teal/10 ${mode === key ? "bg-teal/[0.07]" : ""}`}
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-teal/12 text-teal-dark">
                <svg viewBox="0 0 24 24" className="h-[1.15rem] w-[1.15rem]" {...line}>{ICONS[key]}</svg>
              </span>
              <span>
                <span className="block text-sm leading-tight font-semibold text-ink">{t[key][0]}</span>
                <span className="mt-0.5 block text-xs leading-tight text-muted">{t[key][1]}</span>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
