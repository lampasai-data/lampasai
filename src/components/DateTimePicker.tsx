import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from "react";

// Date and time field in the style of the site, in place of the browser's own
// calendar. The value has the same shape as <input type="datetime-local">
// ("2026-12-28T09:00", local time). Past days and times cannot be picked.
const T = {
  fr: {
    previous: "Mois précédent",
    next: "Mois suivant",
    time: "Heure",
    done: "Terminé",
    tonight: "Ce soir",
    tomorrow: "Demain matin",
    monday: "Lundi prochain",
  },
  en: {
    previous: "Previous month",
    next: "Next month",
    time: "Time",
    done: "Done",
    tonight: "This evening",
    tomorrow: "Tomorrow morning",
    monday: "Next Monday",
  },
};

const pad = (n: number) => String(n).padStart(2, "0");
const dayKey = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const SLOTS = Array.from({ length: 48 }, (_, i) => `${pad(Math.floor(i / 2))}:${i % 2 ? "30" : "00"}`);

/** "9", "9h30", "930" or "09:30" typed by hand, as "09:30" (null if not a time). */
function parseTime(text: string): string | null {
  const m = text.trim().match(/^(\d{1,2})(?:\s*[:hH.]?\s*(\d{2}))?\s*[hH]?$/);
  if (!m || Number(m[1]) > 23 || Number(m[2] ?? 0) > 59) return null;
  return `${pad(Number(m[1]))}:${m[2] ?? "00"}`;
}

export default function DateTimePicker({
  value,
  onChange,
  lang,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  lang: "fr" | "en";
  label: string;
}) {
  const t = T[lang];
  const locale = lang === "fr" ? "fr-FR" : "en-GB";
  const [day, time] = value.split("T");
  const selected = new Date(`${day}T00:00`);

  const [open, setOpen] = useState(false);
  const [up, setUp] = useState(false);
  const [month, setMonth] = useState(() => new Date(selected.getFullYear(), selected.getMonth(), 1));
  const [typed, setTyped] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const slots = useRef<HTMLDivElement>(null);
  const focusDay = useRef<string | null>(null);

  const now = new Date();
  const today = dayKey(now);
  const isPast = (d: string, h: string) => new Date(`${d}T${h}`).getTime() <= now.getTime();

  useEffect(() => {
    if (!open) return;
    const outside = (e: MouseEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, [open]);

  // Opens on the side of the field with enough room.
  useLayoutEffect(() => {
    if (!open || !root.current || !panel.current) return;
    const field = root.current.getBoundingClientRect();
    const height = panel.current.offsetHeight + 16;
    setUp(window.innerHeight - field.bottom < height && field.top > height);
  }, [open]);

  // On a small screen, the page moves just enough to show it whole.
  useEffect(() => {
    if (!open) return;
    // Next frame: the side it opens on is settled by then.
    const frame = requestAnimationFrame(() => panel.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
    return () => cancelAnimationFrame(frame);
  }, [open, up]);

  // The chosen time is in view, without moving the page.
  useEffect(() => {
    const list = slots.current;
    const current = list?.querySelector<HTMLElement>("[aria-pressed=true]");
    if (!open || !list || !current) return;
    list.scrollTop = current.offsetTop - list.clientHeight / 2 + current.offsetHeight / 2;
    list.scrollLeft = current.offsetLeft - list.clientWidth / 2 + current.offsetWidth / 2;
  }, [open, time]);

  // Arrow keys may lead to another month: the day gets focus once displayed.
  useEffect(() => {
    if (!focusDay.current) return;
    panel.current?.querySelector<HTMLElement>(`[data-day="${focusDay.current}"]`)?.focus();
    focusDay.current = null;
  });

  function toggle() {
    setMonth(new Date(selected.getFullYear(), selected.getMonth(), 1));
    setTyped(null);
    setOpen((v) => !v);
  }

  function pick(d: string, h: string) {
    setTyped(null);
    const date = new Date(`${d}T00:00`);
    setMonth(new Date(date.getFullYear(), date.getMonth(), 1));
    onChange(`${d}T${h}`);
  }

  /** Picks a day; today with an hour already gone moves to the next free slot. */
  function pickDay(d: string) {
    const h = isPast(d, time) ? SLOTS.find((s) => !isPast(d, s)) : time;
    pick(d, h ?? "23:59");
  }

  function commitTyped() {
    if (typed === null) return;
    const h = parseTime(typed);
    if (h) pick(day, h);
    else setTyped(null);
  }

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }

  function onDayKey(e: KeyboardEvent, d: Date) {
    const step = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key];
    if (!step) return;
    e.preventDefault();
    const next = addDays(d, step);
    if (dayKey(next) < today) return;
    focusDay.current = dayKey(next);
    setMonth(new Date(next.getFullYear(), next.getMonth(), 1));
  }

  // Six weeks from the Monday on or before the 1st, so the height never changes.
  const start = addDays(month, -((month.getDay() + 6) % 7));
  const days = Array.from({ length: 42 }, (_, i) => addDays(start, i));
  const firstFree = days.find((d) => d.getMonth() === month.getMonth() && dayKey(d) >= today);
  const tabStop = days.some((d) => dayKey(d) === day) && day >= today ? day : firstFree && dayKey(firstFree);
  const isFirstMonth = dayKey(month) <= today;

  const shortcuts = [
    { label: t.tonight, day: today, time: "18:00" },
    { label: t.tomorrow, day: dayKey(addDays(now, 1)), time: "09:00" },
    { label: t.monday, day: dayKey(addDays(now, ((8 - now.getDay()) % 7) || 7)), time: "09:00" },
  ].filter((s, i, all) => !isPast(s.day, s.time) && all.findIndex((o) => o.day === s.day && o.time === s.time) === i);

  const arrow = "flex h-8 w-8 items-center justify-center rounded-lg text-ink transition hover:bg-black/[0.05] disabled:pointer-events-none disabled:opacity-25";
  const chevron = (d: string) => (
    <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
      <path d={d} stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );

  return (
    <div
      ref={root}
      className="relative"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.stopPropagation();
          close();
        }
      }}
    >
      <button
        ref={trigger}
        type="button"
        onClick={toggle}
        aria-label={`${label}, ${selected.toLocaleDateString(locale, { dateStyle: "full" })}, ${time}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`flex items-center gap-2.5 rounded-xl border bg-white px-3.5 py-2 text-sm text-ink transition hover:border-teal/50 ${open ? "border-teal ring-3 ring-teal/15" : "border-black/12"}`}
      >
        <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4 shrink-0 text-teal-dark" aria-hidden="true">
          <path d="M4 9.5h16M8 3v4M16 3v4M6 5h12a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="font-medium whitespace-nowrap">
          {capital(selected.toLocaleDateString(locale, { weekday: "short", day: "numeric", month: "long", year: "numeric" }))}
        </span>
        <span className="rounded-md bg-teal/13 px-1.5 py-0.5 text-[13px] font-bold text-teal-dark tabular-nums">{time}</span>
      </button>

      {open && (
        <div
          ref={panel}
          role="dialog"
          aria-label={label}
          className={`absolute left-0 z-[60] w-[min(20rem,calc(100vw-3rem))] scroll-my-4 rounded-2xl border border-black/10 bg-white p-4 shadow-2xl sm:w-[26rem] ${up ? "bottom-full mb-2" : "top-full mt-2"}`}
        >
          <div className="mb-3 flex flex-wrap gap-1.5">
            {shortcuts.map((s) => {
              const on = value === `${s.day}T${s.time}`;
              return (
                <button
                  key={s.label}
                  type="button"
                  aria-pressed={on}
                  onClick={() => pick(s.day, s.time)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium transition ${on ? "border-teal/40 bg-teal/13 text-teal-dark" : "border-black/10 text-ink hover:border-teal/40 hover:bg-teal/5"}`}
                >
                  {s.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:gap-4">
            <div className="min-w-0 flex-1">
              <div className="mb-2 flex items-center justify-between">
                <button type="button" aria-label={t.previous} disabled={isFirstMonth} onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} className={arrow}>
                  {chevron("M15 6l-6 6 6 6")}
                </button>
                <p aria-live="polite" className="font-display text-[15px] font-semibold text-ink">
                  {capital(month.toLocaleDateString(locale, { month: "long", year: "numeric" }))}
                </p>
                <button type="button" aria-label={t.next} onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} className={arrow}>
                  {chevron("M9 6l6 6-6 6")}
                </button>
              </div>
              <div className="grid grid-cols-7 justify-items-center gap-y-0.5">
                {days.slice(0, 7).map((d) => (
                  <span key={d.getDay()} aria-hidden="true" className="pb-1 text-[11px] font-semibold text-muted uppercase">
                    {d.toLocaleDateString(locale, { weekday: "narrow" })}
                  </span>
                ))}
                {days.map((d) => {
                  const key = dayKey(d);
                  const on = key === day;
                  return (
                    <button
                      key={key}
                      type="button"
                      data-day={key}
                      disabled={key < today}
                      tabIndex={key === tabStop ? 0 : -1}
                      aria-pressed={on}
                      aria-current={key === today ? "date" : undefined}
                      aria-label={d.toLocaleDateString(locale, { dateStyle: "full" })}
                      onClick={() => pickDay(key)}
                      onKeyDown={(e) => onDayKey(e, d)}
                      className={`h-8 w-8 rounded-full text-[13px] tabular-nums transition disabled:pointer-events-none disabled:opacity-30 ${
                        on
                          ? "brand-gradient font-bold text-[#ffffff]"
                          : `hover:bg-teal/13 ${d.getMonth() === month.getMonth() ? "text-ink" : "text-muted/70"} ${key === today ? "font-bold ring-1 ring-teal/50 ring-inset" : ""}`
                      }`}
                    >
                      {d.getDate()}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex min-w-0 flex-col gap-2 border-black/8 max-sm:border-t max-sm:pt-3 sm:w-24 sm:border-l sm:pl-4">
              <input
                aria-label={t.time}
                inputMode="numeric"
                value={typed ?? time}
                onFocus={(e) => e.target.select()}
                onChange={(e) => setTyped(e.target.value)}
                onBlur={commitTyped}
                onKeyDown={(e) => {
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  commitTyped();
                }}
                className="w-full rounded-lg border border-black/12 bg-white px-2 py-1.5 text-center text-sm font-bold text-ink tabular-nums focus:border-teal focus:outline-none"
              />
              <div ref={slots} className="relative flex gap-1 overflow-auto max-sm:pb-1 sm:h-[204px] sm:flex-col [scrollbar-width:thin]">
                {SLOTS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    aria-pressed={s === time}
                    disabled={isPast(day, s)}
                    onClick={() => pick(day, s)}
                    className={`shrink-0 rounded-lg px-2.5 py-1.5 text-[13px] tabular-nums transition disabled:pointer-events-none disabled:opacity-30 ${s === time ? "bg-teal/13 font-bold text-teal-dark" : "text-ink hover:bg-black/[0.04]"}`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="mt-3 flex justify-end border-t border-black/8 pt-3">
            <button type="button" onClick={close} className="brand-gradient rounded-full px-4 py-1.5 text-sm font-medium text-[#ffffff] transition hover:opacity-90">
              {t.done}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
