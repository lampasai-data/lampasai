import { useEffect, useRef, useState } from "react";

/** Shows the closed hand everywhere while something is being dragged (index.css). */
export function setGrabbing(on: boolean) {
  document.documentElement.toggleAttribute("data-grabbing", on);
}

// Movement before a press becomes a drag, and the band at the top and bottom of
// the window in which dragging scrolls the page.
const THRESHOLD = 4;
const EDGE = 70;

export interface MouseDrag {
  item: number;
  /** Top left corner of the copy that follows the mouse. */
  x: number;
  y: number;
  width: number;
  /** Target under the mouse: the `data-drop` of the element, or null. */
  over: number | null;
}

/**
 * Drags an item onto an element carrying `data-drop`. The browser's own drag
 * and drop imposes its cursor and a see-through copy, and neither can be
 * styled. Mouse only: on a touch screen a finger scrolls, and a tap picks.
 */
export function useMouseDrag(onDrop: (item: number, target: number) => void) {
  const [drag, setDrag] = useState<MouseDrag | null>(null);
  const moved = useRef(false);
  const stop = useRef<(() => void) | null>(null);
  const drop = useRef(onDrop);
  useEffect(() => {
    drop.current = onDrop;
  });
  useEffect(() => () => stop.current?.(), []);

  function press(item: number, e: React.PointerEvent<HTMLElement>) {
    moved.current = false;
    if (e.pointerType === "touch" || e.button !== 0) return;
    stop.current?.();
    const box = e.currentTarget.getBoundingClientRect();
    const start = { x: e.clientX, y: e.clientY };
    let mouse = start;
    let over: number | null = null;
    let frame = 0;

    const update = () => {
      const target = document.elementFromPoint(mouse.x, mouse.y)?.closest<HTMLElement>("[data-drop]");
      over = target ? Number(target.dataset.drop) : null;
      setDrag({
        item,
        x: box.left + mouse.x - start.x,
        y: box.top + mouse.y - start.y,
        width: box.width,
        over,
      });
    };
    const scrollAtEdge = () => {
      const below = mouse.y - (window.innerHeight - EDGE);
      const above = EDGE - mouse.y;
      const speed = below > 0 ? below : above > 0 ? -above : 0;
      if (speed) {
        window.scrollBy({ top: speed / 5, behavior: "instant" });
        update();
      }
      frame = requestAnimationFrame(scrollAtEdge);
    };
    const onMove = (ev: PointerEvent) => {
      mouse = { x: ev.clientX, y: ev.clientY };
      if (!moved.current) {
        if (Math.hypot(mouse.x - start.x, mouse.y - start.y) < THRESHOLD) return;
        moved.current = true;
        setGrabbing(true);
        frame = requestAnimationFrame(scrollAtEdge);
      }
      update();
    };
    const end = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", end);
      window.removeEventListener("blur", end);
      cancelAnimationFrame(frame);
      setGrabbing(false);
      setDrag(null);
      stop.current = null;
    };
    const onUp = () => {
      const target = moved.current ? over : null;
      end();
      if (target !== null) drop.current(item, target);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", end);
    window.addEventListener("blur", end);
    stop.current = end;
  }

  /** True for the click that ends a drag, which must not also pick the item. */
  const endedDrag = () => moved.current;

  return { drag, press, endedDrag };
}
