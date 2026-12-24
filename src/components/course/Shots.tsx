import { useRef, useState } from "react";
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
        aria-label={`Agrandir : ${shot.alt}`}
        style={{ maxWidth: shot.w }}
        className="block w-full cursor-zoom-in overflow-hidden rounded-xl border border-black/12 bg-[#ffffff] shadow-sm"
      >
        {image}
      </button>
      <figcaption className="max-w-3xl text-center text-sm leading-relaxed text-muted">
        {shot.caption && <Rich text={shot.caption} />}{" "}
        {/* Reachable through the image itself, so left out of the tab order. */}
        <button type="button" tabIndex={-1} onClick={() => setOpen(true)} className="font-medium whitespace-nowrap text-teal-dark hover:underline">
          Agrandir
        </button>
      </figcaption>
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
