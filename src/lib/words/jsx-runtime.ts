import type { ElementType, Key } from "react";
import { Fragment, jsx as reactJsx, jsxs as reactJsxs } from "react/jsx-runtime";
import { tr } from "./words";

// The JSX of the course drawings (files starting with "@jsxImportSource"):
// React's own, with every visible text looked up in the English word list.
// Hundreds of labels stay written in place, in plain French.

const TEXT_PROPS = ["label", "aria-label", "alt", "title", "sub", "caption", "note", "text", "placeholder"];

const words = (v: unknown): unknown => (typeof v === "string" ? tr(v) : v);

function translated(props: Record<string, unknown>) {
  const out = { ...props };
  for (const p of TEXT_PROPS) if (typeof out[p] === "string") out[p] = words(out[p]);
  const c = out.children;
  out.children = Array.isArray(c) ? c.map(words) : words(c);
  if (out.children === undefined) delete out.children;
  return out;
}

type Props = Record<string, unknown>;
export const jsx = (type: ElementType, props: Props, key?: Key) => reactJsx(type, translated(props), key);
export const jsxs = (type: ElementType, props: Props, key?: Key) => reactJsxs(type, translated(props), key);
export { Fragment };
export type { JSX } from "react/jsx-runtime";
