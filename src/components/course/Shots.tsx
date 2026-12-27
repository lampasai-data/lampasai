/** @jsxImportSource ../../lib/words */
import { tr } from "../../lib/words/words";
import { useRef, useState, type KeyboardEvent } from "react";
import { createPortal } from "react-dom";
import type { Shot } from "../../lib/courses";
import { Choices } from "./DataDiagrams";
import { Rich } from "./SlideBlocks";

// Screenshots of the tools. A wide one takes the width of the slide and opens
// in large on click; a narrow one (a menu, a side pane) keeps its real size,
// with its caption beside it.

const NARROW = 430;

function Zoomable({ shot }: { shot: Shot }) {
  const [open, setOpen] = useState(false);
  const dialog = useRef<HTMLDialogElement | null>(null);
  const image = (
    <img src={shot.src} width={shot.w} height={shot.h} alt={shot.alt} loading="lazy" decoding="async" className="block h-auto w-full" />
  );
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`${tr("Agrandir")} : ${shot.alt}`}
        style={{ maxWidth: shot.w }}
        title="Agrandir"
        className="group relative block w-full cursor-zoom-in overflow-hidden rounded-xl border border-black/12 bg-[#ffffff] shadow-sm"
      >
        {image}
        <span className="absolute right-2 bottom-2 flex h-8 w-8 items-center justify-center rounded-full bg-[#14142b]/75 text-[#ffffff] shadow-md transition group-hover:scale-110 group-hover:bg-[#3a6b77]">
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" />
          </svg>
        </span>
      </button>
      {shot.caption && (
        <figcaption className="max-w-3xl text-center text-sm leading-relaxed text-muted">
          <Rich text={shot.caption} />
        </figcaption>
      )}
      {open &&
        createPortal(
          // Its key presses stay here: the arrows must not turn the slides behind.
          <dialog
            ref={(el) => {
              dialog.current = el;
              if (el && !el.open) el.showModal();
            }}
            data-no-zone
            aria-label={shot.alt}
            onClose={() => setOpen(false)}
            onClick={() => dialog.current?.close()}
            onKeyDown={(e) => e.stopPropagation()}
            className="m-auto max-h-[96dvh] max-w-[96vw] cursor-zoom-out overflow-auto rounded-xl bg-[#ffffff] backdrop:bg-[#000000]/75"
          >
            <img src={shot.src} width={shot.w} height={shot.h} alt={shot.alt} className="block h-auto w-[max(94vw,46rem)]" style={{ maxWidth: Math.round(shot.w * 1.3) }} />
            <button type="button" className="sr-only" autoFocus>
              Fermer
            </button>
          </dialog>,
          document.body
        )}
    </>
  );
}

export function ShotFigure({ shot }: { shot: Shot }) {
  if (shot.w < NARROW)
    return (
      <figure data-no-zone className="flex flex-col items-center gap-4 rounded-2xl border border-black/10 bg-white p-5 shadow-sm sm:flex-row sm:gap-7">
        <img
          src={shot.src}
          width={shot.w}
          height={shot.h}
          alt={shot.alt}
          loading="lazy"
          decoding="async"
          className="block h-auto max-h-[26rem] w-auto shrink-0 rounded-lg border border-black/10 bg-[#ffffff]"
        />
        {shot.caption && <figcaption className="text-[0.98rem] leading-relaxed text-ink/85"><Rich text={shot.caption} /></figcaption>}
      </figure>
    );
  return (
    <figure data-no-zone className="flex flex-col items-center gap-2.5">
      <Zoomable shot={shot} />
    </figure>
  );
}

export function ShotTabs({ shots }: { shots: (Shot & { label: string; text?: string })[] }) {
  const [label, setLabel] = useState(shots[0].label);
  const shot = shots.find((s) => s.label === label) ?? shots[0];
  return (
    <div data-no-zone className="flex flex-col gap-4">
      <Choices label="Captures" value={shot.label} onChange={setLabel} options={shots.map((s) => [s.label, s.label])} />
      {shot.text && <p className="text-[1.05rem] leading-relaxed text-ink/85"><Rich text={shot.text} /></p>}
      <ShotFigure key={shot.src} shot={shot} />
    </div>
  );
}

export function ShotSlides({ shots }: { shots: (Shot & { label: string; text: string })[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const last = shots.length - 1;

  function show(i: number) {
    const el = track.current;
    if (!el) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: Math.min(last, Math.max(0, i)) * el.clientWidth, behavior: calm ? "auto" : "smooth" });
  }

  // Past either end, the arrow is left to the course: previous or next page.
  function onKey(e: KeyboardEvent) {
    const next = e.key === "ArrowRight" ? at + 1 : e.key === "ArrowLeft" ? at - 1 : -1;
    if (next < 0 || next > last) return;
    e.preventDefault();
    e.stopPropagation();
    show(next);
  }

  const arrow = (label: string, to: number, d: string) => (
    <button
      type="button"
      aria-label={label}
      disabled={to < 0 || to > last}
      onClick={() => show(to)}
      className="flex h-9 w-9 items-center justify-center rounded-full border border-teal/40 text-teal-dark transition enabled:hover:bg-teal/10 disabled:opacity-35"
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
    </button>
  );
  return (
    <div data-no-zone role="group" aria-label="Pages du rapport" onKeyDown={onKey} className="overflow-hidden rounded-2xl border border-black/10 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-3 px-4 pt-4 sm:px-5">
        <Choices label="Pages du rapport" value={String(at)} onChange={(k) => show(Number(k))} options={shots.map((s, i): [string, string] => [String(i), s.label])} />
        <div className="hidden shrink-0 items-center gap-2 sm:flex">
          {arrow("Précédent", at - 1, "m15 5-7 7 7 7")}
          {arrow("Suivant", at + 1, "m9 5 7 7-7 7")}
        </div>
      </div>
      <div
        ref={track}
        onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="course-noscrollbar flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain"
      >
        {shots.map((s) => (
          <figure key={s.src} className="flex w-full shrink-0 snap-start snap-always flex-col gap-3 p-4 sm:px-5">
            <Zoomable shot={{ ...s, caption: undefined }} />
            <figcaption className="text-center text-[0.95rem] leading-relaxed text-ink/85"><Rich text={s.text} /></figcaption>
          </figure>
        ))}
      </div>
    </div>
  );
}
