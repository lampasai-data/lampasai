// Hand-drawn arrows for the courses, in place of text arrow characters: a
// fine teal line with a rounded head. One shape, turned for each direction.

type Dir = "right" | "left" | "down" | "up" | "both-h" | "both-v";

const ROTATE: Record<Dir, number> = { right: 0, left: 180, down: 90, up: 270, "both-h": 0, "both-v": 90 };

/** Arrow used inside diagrams, between boxes. */
export function DiagramArrow({ dir = "right", className = "" }: { dir?: Dir; className?: string }) {
  const both = dir === "both-h" || dir === "both-v";
  return (
    <svg
      viewBox="0 0 40 16"
      className={`h-4 w-10 shrink-0 text-teal ${className}`}
      style={{ transform: `rotate(${ROTATE[dir]}deg)` }}
      fill="none"
      aria-hidden="true"
    >
      <path d={both ? "M8 8h24" : "M3 8h29"} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M27 3.5 32.5 8 27 12.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      {both && <path d="M13 3.5 7.5 8 13 12.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}

/** Horizontal on wide screens, vertical on phones (when boxes stack). */
export function FlowArrow({ back = false, both = false }: { back?: boolean; both?: boolean }) {
  return (
    <>
      <DiagramArrow dir={both ? "both-v" : back ? "up" : "down"} className="sm:hidden" />
      <DiagramArrow dir={both ? "both-h" : back ? "left" : "right"} className="hidden sm:block" />
    </>
  );
}

/** Small arrow between the steps of a sequence written in the text. */
export function InlineArrow() {
  return (
    <span className="mx-1.5 inline-flex h-5 w-6 translate-y-[-1px] items-center justify-center rounded-full bg-teal/10 align-middle text-teal-dark">
      <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" aria-hidden="true">
        <path d="M3 8h9" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
        <path d="M9 4.5 12.5 8 9 11.5" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
