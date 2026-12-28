import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

// One modern bubble for every `title` of the site, in place of the browser's own.
// While the mouse is on an element, its title is taken off (or the browser would
// show its bubble too) and put back on leaving, so nothing changes for React or
// for a screen reader. `data-tip` does the same where there is no title (charts).

const DELAY_MS = 280;
const GAP = 9;

type Shown = { text: string; anchor: DOMRect; /** The open dialog holding the element: only what is inside shows above it. */ into: Element; /** In a list ([data-tips=right]), beside the element: under it, it would hide the next one. */ beside: boolean };

export default function SiteTips() {
  const [shown, setShown] = useState<Shown | null>(null);
  const bubble = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState<{ left: number; top: number; arrow: number | null; above: boolean } | null>(null);

  useEffect(() => {
    let el: Element | null = null;
    let taken: string | null = null;
    let timer = 0;
    let watch: MutationObserver | null = null;

    const text = () => taken ?? el?.getAttribute("title") ?? el?.getAttribute("data-tip") ?? "";
    const show = () => {
      if (!el?.isConnected || !text().trim()) return;
      setShown({ text: text(), anchor: el.getBoundingClientRect(), into: el.closest("dialog[open]") ?? document.body, beside: Boolean(el.closest("[data-tips=right]")) });
    };
    const leave = () => {
      window.clearTimeout(timer);
      watch?.disconnect();
      watch = null;
      if (el && taken !== null && !el.hasAttribute("title")) el.setAttribute("title", taken);
      el = null;
      taken = null;
      setShown(null);
    };
    const enter = (next: Element, mouse: boolean) => {
      if (next === el) return;
      leave();
      el = next;
      if (mouse && el.hasAttribute("title")) {
        taken = el.getAttribute("title");
        el.removeAttribute("title");
        // The label changed meanwhile ("Copy" to "Copied"): the bubble follows.
        watch = new MutationObserver(() => {
          const now = el?.getAttribute("title");
          if (now === null || now === undefined) return;
          taken = now;
          el?.removeAttribute("title");
          show();
        });
        watch.observe(el, { attributes: true, attributeFilter: ["title"] });
      }
      timer = window.setTimeout(show, mouse ? DELAY_MS : 0);
    };
    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const target = e.target as Element | null;
      if (el && target && el.contains(target)) {
        const inner = target.closest("[title], [data-tip]");
        if (!inner || inner === el || !el.contains(inner)) return;
      }
      const next = target?.closest?.("[title], [data-tip]") ?? null;
      if (next) enter(next, true);
      else if (el) leave();
    };
    const onFocus = (e: FocusEvent) => {
      const target = e.target as Element;
      if (target.matches?.("[title]:focus-visible, [data-tip]:focus-visible")) enter(target, false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setShown(null);
    const hide = () => {
      window.clearTimeout(timer);
      setShown(null);
    };
    document.addEventListener("pointerover", onOver);
    document.documentElement.addEventListener("pointerleave", leave);
    document.addEventListener("pointerdown", hide);
    document.addEventListener("focusin", onFocus);
    document.addEventListener("focusout", leave);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", hide, true);
    return () => {
      leave();
      document.removeEventListener("pointerover", onOver);
      document.documentElement.removeEventListener("pointerleave", leave);
      document.removeEventListener("pointerdown", hide);
      document.removeEventListener("focusin", onFocus);
      document.removeEventListener("focusout", leave);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", hide, true);
    };
  }, []);

  // Under the element, above it when there is no room, always inside the window.
  useLayoutEffect(() => {
    const box = bubble.current;
    if (!shown || !box) return setAt(null);
    const { anchor } = shown;
    if (shown.beside && anchor.right + GAP + box.offsetWidth < window.innerWidth - 8) {
      const middle = anchor.top + anchor.height / 2;
      setAt({ left: anchor.right + GAP, top: middle - box.offsetHeight / 2, arrow: null, above: false });
      return;
    }
    const middle = anchor.left + anchor.width / 2;
    const left = Math.max(8, Math.min(window.innerWidth - box.offsetWidth - 8, middle - box.offsetWidth / 2));
    const above = anchor.bottom + GAP + box.offsetHeight > window.innerHeight - 8;
    setAt({ left, top: above ? anchor.top - GAP - box.offsetHeight : anchor.bottom + GAP, arrow: Math.max(12, Math.min(box.offsetWidth - 12, middle - left)), above });
  }, [shown]);

  if (!shown) return null;
  return createPortal(
    <div
      ref={bubble}
      aria-hidden="true"
      className="tip fixed z-[200] w-max max-w-72"
      style={{ left: at?.left ?? 0, top: at?.top ?? 0, visibility: at ? undefined : "hidden", animation: at ? undefined : "none" }}
    >
      <span className="tip-arrow" style={at?.arrow == null ? { left: 0, top: "calc(50% - 0.3rem)" } : { left: at.arrow, [at.above ? "bottom" : "top"]: -4 }} />
      {shown.text}
    </div>,
    shown.into
  );
}
