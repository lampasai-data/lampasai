// Tells a line of code (DAX, SQL...) from a sentence, for the quiz texts: code
// reads much better in a monospace font than in the prose font.

// French/English connector words that never appear inside a bare DAX/SQL
// formula - their presence is a reliable signal that a line is prose with
// an embedded reference ([Status], 'Sales'[Amount]) rather than a standalone
// formula. Deliberately excludes words that double as DAX/SQL keywords
// (if, as, on, at, by, from, when, then, else, in, is) to avoid misreading
// a real formula line as prose.
const PROSE_STOPWORDS = new Set([
  "la",
  "les",
  "une",
  "des",
  "et",
  "du",
  "où",
  "qui",
  "que",
  "qu",
  "dans",
  "pour",
  "avec",
  "sont",
  "être",
  "cette",
  "cet",
  "ces",
  "ses",
  "leur",
  "leurs",
  "ne",
  "pas",
  "plus",
  "moins",
  "très",
  "aussi",
  "ainsi",
  "donc",
  "car",
  "si",
  "aux",
  "tout",
  "tous",
  "toute",
  "toutes",
  "chaque",
  "chacun",
  "sinon",
  "alors",
  "comme",
  "quand",
  "dont",
  "celui",
  "celle",
  "ceux",
  "celles",
  "nous",
  "vous",
  "il",
  "elle",
  "ils",
  "elles",
  "je",
  "tu",
  "the",
  "and",
  "or",
  "of",
  "to",
  "for",
  "with",
  "this",
  "that",
  "be",
  "which",
  "who",
  "whose",
  "using",
  "use",
  "uses",
  "here",
  "there",
  "its",
  "it's",
  "each",
  "every",
  "other",
  "either",
  "given",
  "into",
]);

export function looksLikeCode(text: string) {
  const trimmed = text.trim();
  // A bare type/length token like "VARCHAR(25)" or "CHARACTER(25)" isn't a
  // real code snippet - it reads better in the normal font than monospace.
  if (/^[A-Z_]+\(\d+\)$/.test(trimmed)) return false;
  // Square/curly brackets ([Column], {values}) or an UPPERCASE function call
  // (USERNAME(), CALCULATE(...)) are strong DAX/SQL signals. Plain
  // parenthesised words like "(ribbon)" or "(scatter)" are not.
  const hasCodeSignal = /[[\]{}]/.test(text) || /\b[A-Z][A-Z0-9_]*\(/.test(text);
  if (!hasCodeSignal) return false;
  // A French/English explanation sentence often references a column or table
  // ([Status], 'Sales'[Amount]) without itself being a standalone formula.
  // Strip every code-like fragment (refs, quoted strings, function calls,
  // circled numbers) and check the leftover words for a prose connector -
  // a real formula line never contains one, a sentence always does.
  const stripped = trimmed
    .replace(/[①②③④⑤⑥⑦⑧⑨]/g, "")
    .replace(/\[[^\]]*\]/g, "")
    .replace(/"[^"]*"/g, "")
    .replace(/'[^']*'/g, "")
    .replace(/\b[A-Z][A-Z0-9_]*\([^)]*\)/g, "")
    .replace(/[-+&(),.:;=<>/*«»%!]/g, " ");
  const words = stripped.split(/\s+/).map((w) => w.toLowerCase().replace(/['’]/g, ""));
  return !words.some((w) => PROSE_STOPWORDS.has(w));
}
