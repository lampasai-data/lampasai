import { useEffect, useId, useRef, useState } from "react";

export interface FilterOption {
  value: string;
  label: string;
  /** Logo or dot drawn before the label. */
  mark?: React.ReactNode;
  /** Small heading above the option, for the first one of a group. */
  heading?: string;
}

// The browser's own dropdown list can't be styled. Same keys as a native one:
// arrows, Home, End, Enter, Space, Escape. Focus stays on the button.
export default function FilterSelect({
  label,
  options,
  value,
  onChange,
  align = "left",
  className = "",
  listClassName = "max-w-[80vw]",
  disabled = false,
}: {
  label: string;
  options: FilterOption[];
  value: string;
  onChange: (value: string) => void;
  align?: "left" | "right";
  className?: string;
  /** Widest the list may get. */
  listClassName?: string;
  disabled?: boolean;
}) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLUListElement>(null);
  const [open, setOpen] = useState(false);
  const [cursor, setCursor] = useState(0);
  const selected = Math.max(0, options.findIndex((o) => o.value === value));
  const current = options[selected];

  useEffect(() => {
    if (!open) return;
    const close = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false);
    document.addEventListener("pointerdown", close);
    return () => document.removeEventListener("pointerdown", close);
  }, [open]);

  useEffect(() => {
    if (open) list.current?.querySelector(`[data-index="${cursor}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, cursor]);

  const show = () => {
    setCursor(selected);
    setOpen(true);
  };
  const pick = (i: number) => {
    onChange(options[i].value);
    setOpen(false);
  };
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        show();
      }
      return;
    }
    const last = options.length - 1;
    const moves: Record<string, number> = { ArrowDown: Math.min(cursor + 1, last), ArrowUp: Math.max(cursor - 1, 0), Home: 0, End: last };
    if (e.key in moves) {
      e.preventDefault();
      setCursor(moves[e.key]);
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      pick(cursor);
    } else if (e.key === "Escape") {
      e.preventDefault();
      setOpen(false);
    }
  };

  return (
    <div ref={root} className={`relative ${className}`}>
      <button
        type="button"
        role="combobox"
        disabled={disabled}
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-activedescendant={open ? `${id}-${cursor}` : undefined}
        onClick={() => (open ? setOpen(false) : show())}
        onKeyDown={onKeyDown}
        onBlur={() => setOpen(false)}
        className={`flex h-10 w-full items-center gap-2 rounded-lg border bg-white px-3 text-sm font-medium text-ink shadow-sm transition disabled:opacity-60 ${
          open ? "border-teal/60 ring-2 ring-teal/15" : "border-black/12 enabled:hover:border-teal/40"
        }`}
      >
        {current?.mark}
        <span className="truncate">{current?.label}</span>
        <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className={`ml-auto h-4 w-4 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`}>
          <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <ul
          ref={list}
          id={`${id}-list`}
          role="listbox"
          aria-label={label}
          // Keeps the focus on the button, so a click isn't lost to its blur.
          onMouseDown={(e) => e.preventDefault()}
          className={`absolute top-full z-30 mt-1.5 max-h-72 w-max ${listClassName} min-w-full overflow-y-auto rounded-xl border border-black/10 bg-white p-1.5 text-sm font-normal shadow-lg ${
            align === "right" ? "left-0 sm:right-0 sm:left-auto" : "left-0"
          }`}
        >
          {options.map((o, i) => (
            <li key={o.value} role="presentation">
              {o.heading && <p className="mt-1.5 border-t border-black/8 px-2.5 pt-2.5 pb-1 text-xs font-semibold text-muted">{o.heading}</p>}
              <div
                id={`${id}-${i}`}
                data-index={i}
                role="option"
                aria-selected={i === selected}
                onClick={() => pick(i)}
                onMouseMove={() => cursor !== i && setCursor(i)}
                className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 ${i === cursor ? "bg-teal/10" : ""} ${
                  i === selected ? "font-semibold text-teal-dark" : "text-ink"
                }`}
              >
                {o.mark}
                <span className="min-w-0 truncate">{o.label}</span>
                {i === selected && (
                  <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" className="ml-auto h-4 w-4 shrink-0">
                    <path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
