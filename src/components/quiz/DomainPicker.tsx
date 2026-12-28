import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { SkillDomain } from "../../data/certificationDomains";
import { useLanguage } from "../../i18n";
import { localize } from "../../lib/i18nText";

// Floating list of rubrics. It is the only part of the exam window that
// scrolls: it takes the room left on its best side, below or above.
function DomainList({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    const place = () => {
      const list = ref.current;
      const anchor = list?.parentElement?.getBoundingClientRect();
      if (!list || !anchor) return;
      const below = window.innerHeight - anchor.bottom - 20;
      const above = anchor.top - 20;
      const up = below < 220 && above > below;
      list.style.maxHeight = `${Math.max(140, Math.min(320, up ? above : below))}px`;
      list.style.top = up ? "auto" : "calc(100% + 8px)";
      list.style.bottom = up ? "calc(100% + 8px)" : "auto";
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  });
  return (
    <ul
      ref={ref}
      role="listbox"
      aria-multiselectable="true"
      className="course-scroll absolute inset-x-0 z-30 overflow-y-auto overscroll-contain rounded-2xl border border-black/10 bg-white p-1.5 shadow-xl"
    >
      {children}
    </ul>
  );
}

function PickBox({ on }: { on: boolean }) {
  return (
    <span
      className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-md border transition ${
        on ? "border-teal bg-teal text-white" : "border-black/25 bg-white"
      }`}
      aria-hidden="true"
    >
      {on && (
        <svg viewBox="0 0 24 24" fill="none" className="h-3 w-3">
          <path
            d="M5 12.5l4.5 4.5L19 7.5"
            stroke="currentColor"
            strokeWidth="3.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      )}
    </span>
  );
}

/**
 * Rubric choice: a selector that opens a floating list with a check box per
 * rubric. Hidden while no question carries a rubric, as in the offline bank or
 * a certification not yet tagged.
 */
export default function DomainPicker({
  domains,
  counts,
  total,
  selected,
  onToggle,
  onClear,
  showDomain,
  onToggleShowDomain,
}: {
  domains: SkillDomain[];
  counts: Map<string, number>;
  total: number;
  selected: string[];
  onToggle: (key: string) => void;
  onClear: () => void;
  showDomain: boolean;
  onToggleShowDomain: () => void;
}) {
  const { lang, t } = useLanguage();
  const [open, setOpen] = useState(false);
  if (domains.length === 0) return null;

  return (
    <div className="mt-6 text-left">
      <div className="relative">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-haspopup="listbox"
          className={`flex w-full items-center justify-between gap-3 rounded-2xl border bg-white px-4 py-3 text-left shadow-sm transition ${
            open ? "border-teal ring-2 ring-teal/20" : "border-black/12 hover:border-teal/50"
          }`}
        >
          <span className="min-w-0">
            <span className="block text-[11px] font-semibold tracking-wide text-teal-dark uppercase">
              {t.quiz.domainFilterLabel}
            </span>
            <span className="mt-0.5 block truncate text-sm font-semibold text-ink">
              {selected.length === 0
                ? t.quiz.domainFilterAll
                : domains
                    .filter((d) => selected.includes(d.key))
                    .map((d) => localize(d.shortLabel, lang))
                    .join(", ")}
            </span>
          </span>
          <span className="flex shrink-0 items-center gap-2">
            {selected.length > 0 && (
              <span className="rounded-full bg-teal/15 px-2 py-0.5 text-[11px] font-bold text-teal-dark">
                {selected.length}
              </span>
            )}
            <svg
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
              className={`h-4 w-4 text-muted transition-transform ${open ? "rotate-180" : ""}`}
            >
              <path
                d="M6 9l6 6 6-6"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </span>
        </button>

        {open && (
          <>
            {/* Click anywhere else to close the list. */}
            <button
              type="button"
              aria-hidden="true"
              tabIndex={-1}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-20 cursor-default"
            />
            <DomainList>
              <li>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected.length === 0}
                  onClick={onClear}
                  className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-teal/[0.07] ${
                    selected.length === 0 ? "bg-teal/[0.08]" : ""
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <PickBox on={selected.length === 0} />
                    <span className="truncate text-sm font-medium text-ink">{t.quiz.domainFilterAll}</span>
                  </span>
                  <span className="shrink-0 text-xs text-muted">{t.quiz.domainQuestionCount(total)}</span>
                </button>
              </li>
              {domains.map((d) => {
                const on = selected.includes(d.key);
                return (
                  <li key={d.key}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={on}
                      onClick={() => onToggle(d.key)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-teal/[0.07] ${
                        on ? "bg-teal/[0.08]" : ""
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <PickBox on={on} />
                        <span className="truncate text-sm font-medium text-ink">{localize(d.shortLabel, lang)}</span>
                      </span>
                      <span className="shrink-0 text-xs text-muted">
                        {t.quiz.domainQuestionCount(counts.get(d.key) ?? 0)}
                      </span>
                    </button>
                  </li>
                );
              })}
            </DomainList>
          </>
        )}
      </div>

      <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs text-muted">
        <input type="checkbox" checked={showDomain} onChange={onToggleShowDomain} className="h-3.5 w-3.5 accent-teal" />
        {t.quiz.showDomainLabel}
      </label>
    </div>
  );
}
