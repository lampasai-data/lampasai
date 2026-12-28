import { useCallback, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import type { Block } from "../../lib/courses";
import { shareOut } from "../../lib/slides";
import { SlideBlock } from "./SlideBlocks";

/** A block that announces the next one: never left alone at the foot of a slide. */
const announces = (block: Block, next?: Block) => Boolean(next) && "p" in block && !("p" in next!) && !("callout" in next!) && !("reveal" in next!);
/** A page is made a little smaller to save a slide; past three slides, down to this. */
const SCALES = [1, 0.93, 0.87, 0.81];
/** Under this, a block taller than the screen would be hard to read: it scrolls. */
const SMALLEST = 0.5;

/**
 * A page of a course: its title, then its content. With `split` (presenting
 * without scrolling), only the blocks of slide `slide` show: the page is
 * measured, shared out over as many slides as it needs, and measured again when
 * the window changes.
 */
export default function StepBlocks({ title, blocks, split, slide, onSlides }: { title: ReactNode; blocks: Block[]; split: boolean; slide: number; onSlides: (count: number) => void }) {
  const page = useRef<HTMLElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [plan, setPlan] = useState<{ blocks: number[]; scale: number }[] | null>(null);

  const measure = useCallback(() => {
    const section = page.current;
    const el = box.current;
    const stage = el?.closest<HTMLElement>("[data-stage]");
    if (!split || !section || !el || !stage) {
      setPlan(null);
      onSlides(1);
      return;
    }
    // Pictures of the slides to come are loaded now, or the page would be shared out again on the way.
    el.querySelectorAll<HTMLImageElement>("img[loading=lazy]").forEach((img) => (img.loading = "eager"));
    // Everything shown at its normal size, for the time of the measure.
    const parts = [...el.children] as HTMLElement[];
    const before = parts.map((p) => p.hidden);
    const { zoom, width } = section.style;
    section.style.zoom = "1";
    section.style.width = "100%";
    parts.forEach((p) => (p.hidden = false));
    const rects = parts.map((p) => p.getBoundingClientRect());
    const top = el.getBoundingClientRect().top - section.getBoundingClientRect().top;
    parts.forEach((p, i) => (p.hidden = before[i]));
    section.style.zoom = zoom;
    section.style.width = width;

    const { paddingTop, paddingBottom } = getComputedStyle(stage);
    const screen = window.innerHeight - parseFloat(paddingTop) - parseFloat(paddingBottom) - 8;
    const gap = rects.length > 1 ? Math.max(0, rects[1].top - rects[0].bottom) : 0;
    const tied = blocks.map((b, i) => announces(b, blocks[i + 1]));
    const cut = (scale: number) => shareOut(rects.map((r) => r.height), gap, screen / scale - top, tied);
    let scale = 1;
    let slides = cut(1);
    for (const smaller of SCALES.slice(1)) {
      const fewer = cut(smaller);
      if (fewer.length < slides.length && (smaller === SCALES[1] || slides.length > 3)) {
        slides = fewer;
        scale = smaller;
      }
    }
    setPlan(slides.map((s) => ({ blocks: s.blocks, scale: Math.max(SMALLEST, Math.min(scale, screen / (top + s.height))) })));
    onSlides(Math.max(1, slides.length));
  }, [split, blocks, onSlides]);

  useLayoutEffect(() => {
    measure();
    if (!split) return;
    const el = box.current;
    window.addEventListener("resize", measure);
    // A picture that comes in late changes the height of its block.
    el?.addEventListener("load", measure, true);
    return () => {
      window.removeEventListener("resize", measure);
      el?.removeEventListener("load", measure, true);
    };
  }, [measure, split]);

  const shown = split ? plan?.[Math.min(slide, plan.length - 1)] : undefined;
  return (
    // Smaller as a whole, pictures included: the width follows the scale.
    <section
      ref={page}
      className="course-step-in mx-auto animate-[course-step-in_.25s_ease-out]"
      style={shown && shown.scale < 1 ? { zoom: shown.scale, width: `${shown.scale * 100}%` } : undefined}
    >
      {title}
      <div ref={box} className="mt-7 flex flex-col gap-6">
        {blocks.map((block, i) => (
          <div key={i} hidden={shown ? !shown.blocks.includes(i) : undefined}>
            <SlideBlock block={block} />
          </div>
        ))}
      </div>
    </section>
  );
}
