import type { Lang } from "../../i18n";

// The drawings and labels of src/components/course are written in French. Their
// English version is a word list, French text -> English text, in
// src/data/en/diagrams.json. (The lessons have theirs next to it, applied when
// they are published: scripts/lib/course-content.mjs.)

export type Words = Record<string, string>;

let drawing: Words | null = null;

/** Loads the words of the drawings; call the result to put them in use, right before rendering. */
export async function drawingWords(lang: Lang): Promise<() => void> {
  const words = lang === "en" ? ((await import("../../data/en/diagrams.json")).default as Words) : null;
  return () => {
    drawing = words;
  };
}

// "2 938 089 €" -> "€2,938,089", "12,7 %" -> "12.7%"
const FIGURE = /^([+-]?)(\d{1,3}(?:[   ]\d{3})*|\d+)(?:,(\d+))?[   ]?(M€|k€|€|%)?$/;

/** A text of the drawings in the language in use. */
export function tr(text: string): string {
  if (!drawing) return text;
  const bare = text.replace(/[  ]/g, " ").trim();
  if (!bare) return text;
  if (bare === "%") return "%";
  if (bare === ":") return ": ";
  const known = drawing[bare];
  if (known !== undefined) {
    const start = /^\s/.test(text) && !/^[.,:]/.test(known) ? " " : "";
    return start + known + (/\s$/.test(text) ? " " : "");
  }
  const f = FIGURE.exec(bare);
  if (!f) return text;
  const [, sign, whole, decimals, unit = ""] = f;
  const n = whole.replace(/\s/g, ",") + (decimals ? `.${decimals}` : "");
  return unit.endsWith("€") ? `${sign}€${n}${unit.slice(0, -1)}` : `${sign}${n}${unit}`;
}
