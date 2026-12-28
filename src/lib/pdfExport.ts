import jsPDF from "jspdf";
import inter400 from "../assets/fonts/pdf/inter-400.ttf?url";
import inter600 from "../assets/fonts/pdf/inter-600.ttf?url";
import grotesk700 from "../assets/fonts/pdf/space-grotesk-700.ttf?url";
import lampasBadge from "../assets/lampas-badge.webp";
import { CERT_LOGOS } from "../data/certLogos";
import { CERTIFICATION_DOMAINS } from "../data/certificationDomains";
import type { Question } from "../data/types";
import type { Lang } from "../i18n";
import { localize } from "./i18nText";
import { splitInlineCode } from "./inlineCode";
import { shuffledIndexes } from "./quizRun";
import { looksLikeCode } from "./quizText";

export interface PdfOptions {
  /** Answers under each question, or gathered at the end to practise first. */
  answers: "inline" | "end";
  explanations: boolean;
  /** Questions grouped by rubric rather than in the order of the bank. */
  byDomain: boolean;
}

type RGB = readonly [number, number, number];
type Face = "body" | "strong" | "title";

// A4 geometry, in millimetres.
const PAGE_W = 210;
const PAGE_H = 297;
const MARGIN_X = 18;
const CONTENT_W = PAGE_W - MARGIN_X * 2;
const RIGHT = PAGE_W - MARGIN_X;
const COVER_H = 152;
const BODY_TOP = 27;
const FOOTER_RULE_Y = PAGE_H - 16;
const BODY_BOTTOM = FOOTER_RULE_Y - 7;

// Left gutter of the question numbers: everything else is on one line.
const GUTTER = 14;
const BODY_X = MARGIN_X + GUTTER;
const BODY_W = CONTENT_W - GUTTER;

// Brand palette, mirroring the --color-* tokens in src/index.css.
const WHITE: RGB = [255, 255, 255];
const INK: RGB = [20, 20, 43];
const MUTED: RGB = [91, 91, 112];
const TEAL_DARK: RGB = [58, 107, 119];
const TEAL_LIGHT: RGB = [124, 196, 212];
const TEAL_TINT: RGB = [240, 246, 247];
const GREEN: RGB = [23, 131, 95];
const GREEN_TINT: RGB = [232, 247, 241];
const SURFACE: RGB = [246, 245, 241];
const HAIRLINE: RGB = [226, 225, 232];

const PT_TO_MM = 25.4 / 72;
const LINE_FACTOR = 1.36;
const lineHeight = (size: number) => size * PT_TO_MM * LINE_FACTOR;

const OPTION_LETTERS = "ABCDEFGHIJKLMNOP";

/**
 * Formulas are set in jsPDF's own Courier, which only speaks WinAnsi: a single
 * character outside it (an arrow, a tick, a circled digit) prints as s p a c e d
 * - o u t letters *and* breaks the width measurement. The fonts of the site,
 * used for everything else, are cut down to about the same characters. Everything drawn goes
 * through `clean()` first.
 */
const SUBSTITUTIONS: [RegExp, string][] = [
  [/[→⇒]/g, "->"],
  [/[←⇐]/g, "<-"],
  [/[✓✔]/g, ""],
  [/[✗✘]/g, "x"],
  [/≥/g, ">="],
  [/≤/g, "<="],
  [/≠/g, "!="],
  [/≡/g, "="],
  [/≈/g, "~"],
  [/…/g, "..."],
  [/[\u2013\u2014]/g, "-"],
  // French punctuation never starts a line on its own.
  [/[ \u202f](?=[?!:;»])/g, "\u00a0"],
  [/« /g, "«\u00a0"],
  // The blank placeholder in fill-in-the-expression questions.
  [/⬚/g, "____"],
  [/⣿/g, ""],
];

// Circled digits ①-⑳ (U+2460-U+2473, "1" through "20") used elsewhere in the
// app (see withCircledNumbers) to number sub-parts of a question - handled
// as a range rather than hardcoding a handful, so a question needing more
// than the first few doesn't silently lose that digit to clean()'s WinAnsi
// filter below (it'd just vanish as a stripped space instead of "(6)", "(7)"...).
function expandCircledDigits(text: string): string {
  return text.replace(/[①-⑳]/g, (ch) => `(${ch.codePointAt(0)! - 0x2460 + 1})`);
}

// Characters above U+00FF that WinAnsi still covers.
const WINANSI_EXTRAS =
  "€‚ƒ„…†‡ˆ‰Š‹ŒŽ" +
  "‘’“”•–-˜™š›œžŸ";

function clean(text: string): string {
  let out = expandCircledDigits(text);
  for (const [pattern, replacement] of SUBSTITUTIONS) out = out.replace(pattern, replacement);
  return Array.from(out)
    .map((ch) => (ch.charCodeAt(0) <= 0xff || WINANSI_EXTRAS.includes(ch) ? ch : " "))
    .join("")
    .replace(/ {3,}/g, "  ")
    .trim();
}

const COPY = {
  fr: {
    practice: "Questions d'entraînement",
    contents: { full: "Avec corrigé et explications", answers: "Avec corrigé" },
    questions: "questions",
    domains: "rubriques",
    answers: { inline: "après chaque question", end: "en fin de document" },
    answerKey: "Corrigé",
    programme: "Au programme",
    preparedFor: (name: string) => `Préparé pour ${name}`,
    otherDomain: "Autres questions",
    selectN: (n: number) => `${n} réponses attendues`,
    order: "Ordre à retrouver",
    orderAnswer: "Ordre correct",
    match: "Éléments à associer",
    matchAnswer: "Associations correctes",
    hotspot: "Réponse à choisir pour chaque ligne",
    hotspotAnswer: "Réponses correctes",
    explanation: "Explication",
    disclaimer: "Questions d'entraînement Lampas .ai - ne remplacent pas l'examen officiel",
  },
  en: {
    practice: "Practice questions",
    contents: { full: "With answers and explanations", answers: "With answers" },
    questions: "questions",
    domains: "topics",
    answers: { inline: "after each question", end: "at the end" },
    answerKey: "Answers",
    programme: "What is inside",
    preparedFor: (name: string) => `Prepared for ${name}`,
    otherDomain: "Other questions",
    selectN: (n: number) => `${n} answers expected`,
    order: "Order to find",
    orderAnswer: "Correct order",
    match: "Items to match",
    matchAnswer: "Correct matches",
    hotspot: "Answer to choose for each line",
    hotspotAnswer: "Correct answers",
    explanation: "Explanation",
    disclaimer: "Lampas .ai practice questions - they do not replace the official exam",
  },
} as const;

/**
 * "<slot> : <answer>" for match/hotspot rows. Labels often already end in a
 * colon or an arrow of their own, so the trailing punctuation is dropped and a
 * distinct separator is used to keep the answer unambiguous.
 */
function slotAnswer(label: string, answer: string): string {
  const trimmed = label.replace(/[\s:]+$/, "");
  return trimmed ? `${trimmed} : ${answer}` : answer;
}

function fileSlug(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// ---- Pictures and fonts ----

interface Picture {
  data: string;
  type: "PNG" | "JPEG";
  width: number;
  height: number;
}

/** A picture of the site, redrawn in a format a PDF accepts; null if missing. */
async function picture(src: string | undefined, type: Picture["type"]): Promise<Picture | null> {
  if (!src) return null;
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = src;
    await img.decode();
    const canvas = document.createElement("canvas");
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    canvas.getContext("2d")!.drawImage(img, 0, 0);
    return {
      data: canvas.toDataURL(type === "PNG" ? "image/png" : "image/jpeg", 0.88),
      type,
      width: canvas.width,
      height: canvas.height,
    };
  } catch {
    return null;
  }
}

/** The dark background of the cover, with the same soft lights as the shared result. */
function coverBackground(): string {
  const canvas = document.createElement("canvas");
  canvas.width = PAGE_W * 6;
  canvas.height = COVER_H * 6;
  const ctx = canvas.getContext("2d")!;
  const { width: w, height: h } = canvas;
  ctx.fillStyle = "#14142b";
  ctx.fillRect(0, 0, w, h);
  for (const [x, y, colour] of [
    [w, 0, "74,136,150"],
    [0, h, "160,98,58"],
  ] as const) {
    const glow = ctx.createRadialGradient(x, y, 0, x, y, w * 0.8);
    glow.addColorStop(0, `rgba(${colour},0.55)`);
    glow.addColorStop(1, `rgba(${colour},0)`);
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  }
  return canvas.toDataURL("image/jpeg", 0.9);
}

/** Teal to brown, stretched to any bar of the document. */
function gradientStrip(): string {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 1;
  const ctx = canvas.getContext("2d")!;
  const fill = ctx.createLinearGradient(0, 0, 256, 0);
  fill.addColorStop(0, "#4a8896");
  fill.addColorStop(1, "#a0623a");
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, 256, 1);
  return canvas.toDataURL("image/png");
}

async function fontData(url: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Font not loaded: ${url}`);
  const bytes = new Uint8Array(await response.arrayBuffer());
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

/** Registers the fonts of the site; Helvetica stands in if they do not load. */
async function loadFonts(doc: jsPDF): Promise<Record<Face, [string, string]>> {
  try {
    const files = await Promise.all([inter400, inter600, grotesk700].map(fontData));
    (["body", "strong", "title"] as const).forEach((face, i) => {
      doc.addFileToVFS(`${face}.ttf`, files[i]);
      doc.addFont(`${face}.ttf`, face, "normal");
    });
    return { body: ["body", "normal"], strong: ["strong", "normal"], title: ["title", "normal"] };
  } catch {
    return { body: ["helvetica", "normal"], strong: ["helvetica", "bold"], title: ["helvetica", "bold"] };
  }
}

// ---- Document ----

export async function exportCertificationPdf({
  slug,
  certName,
  questions,
  lang,
  personName,
  options,
}: {
  slug: string;
  certName: string;
  questions: Question[];
  lang: Lang;
  personName: string | null;
  options: PdfOptions;
}) {
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  const t = COPY[lang];
  const title = clean(certName);
  const [fonts, badge, certLogo, exhibits] = await Promise.all([
    loadFonts(doc),
    picture(lampasBadge, "PNG"),
    picture(CERT_LOGOS[slug], "PNG"),
    Promise.all(questions.map(async (q) => [q.id, await picture(q.image, "JPEG")] as const)).then((list) => new Map(list)),
  ]);

  // Sections: one per rubric, in the order of the official programme, or a
  // single one without a title.
  const domains = CERTIFICATION_DOMAINS[slug] ?? [];
  const groups = [
    ...domains.map((d) => ({
      label: clean(localize(d.shortLabel, lang)),
      questions: questions.filter((q) => q.domain === d.key),
    })),
    { label: t.otherDomain as string, questions: questions.filter((q) => !domains.some((d) => d.key === q.domain)) },
  ].filter((g) => g.questions.length > 0);
  const sections = options.byDomain ? groups : [{ label: "", questions }];
  const domainOf = (q: Question) => groups.find((g) => g.questions.includes(q))?.label ?? "";

  doc.setLineHeightFactor(LINE_FACTOR);
  doc.setProperties({ title: `Lampas .ai - ${title}`, subject: t.practice, author: "Lampas .ai", creator: "Lampas .ai" });

  let y = 0;

  const setFill = (c: RGB) => doc.setFillColor(c[0], c[1], c[2]);
  const setText = (c: RGB) => doc.setTextColor(c[0], c[1], c[2]);
  const setDraw = (c: RGB) => doc.setDrawColor(c[0], c[1], c[2]);
  const setFace = (face: Face, size: number) => {
    doc.setFont(...fonts[face]);
    doc.setFontSize(size);
  };
  const box = (x: number, top: number, w: number, h: number, r: number, fill: RGB) => {
    setFill(fill);
    doc.roundedRect(x, top, w, h, r, r, "F");
  };
  /** One line of text, `at` being its vertical centre. */
  const line = (text: string, x: number, at: number, face: Face, size: number, color: RGB, align: "left" | "center" | "right" = "left") => {
    setFace(face, size);
    setText(color);
    // Half the height of a capital: centred to the eye, whatever the font.
    doc.text(text, x, at + size * PT_TO_MM * 0.36, { align });
  };
  /** A picture inside a square, whole and centred. */
  const contain = (img: Picture, x: number, top: number, size: number) => {
    const scale = size / Math.max(img.width, img.height);
    const [w, h] = [img.width * scale, img.height * scale];
    doc.addImage(img.data, img.type, x + (size - w) / 2, top + (size - h) / 2, w, h, img.data.slice(-40));
  };

  type RichToken = { text: string; code: boolean; underline: boolean };

  // Sentinel pair marking an underlined span: the answer merged into a
  // fill-in-the-blank sentence. Control characters, never drawn: they are
  // dropped while tokenizing.
  const UNDERLINE_START = "\u0001";
  const UNDERLINE_END = "\u0002";

  function tokenizeRich(text: string): RichToken[] {
    const tokens: RichToken[] = [];
    const pushSegments = (chunk: string, underline: boolean) => {
      for (const seg of splitInlineCode(chunk)) {
        for (const part of seg.text.split(/([^\S\u00a0]+)/)) {
          if (part.length > 0) tokens.push({ text: part, code: seg.code, underline });
        }
      }
    };
    const underlineParts = text.split(UNDERLINE_START);
    pushSegments(underlineParts[0], false);
    for (let i = 1; i < underlineParts.length; i++) {
      const [underlined, rest = ""] = underlineParts[i].split(UNDERLINE_END);
      pushSegments(underlined, true);
      pushSegments(rest, false);
    }
    return tokens;
  }

  const setTokenFace = (token: RichToken, face: Face, size: number) => {
    if (token.code) {
      doc.setFont("courier", face === "body" ? "normal" : "bold");
      doc.setFontSize(size);
    } else setFace(face, size);
  };

  /** Text cut into lines, once for both measuring and drawing. */
  function layoutRich(text: string, width: number, size: number, face: Face): RichToken[][] {
    const lines: RichToken[][] = [];
    for (const paragraph of text.split(/\s*\n\s*/)) {
      // As on the site, a line that is a formula is set in monospace whole.
      const formula = looksLikeCode(paragraph);
      let current: RichToken[] = [];
      let cursor = 0;
      lines.push(current);
      for (const part of tokenizeRich(paragraph)) {
        const token = formula ? { ...part, code: true } : part;
        const isSpace = /^\s+$/.test(token.text);
        if (isSpace && current.length === 0) continue; // never start a line with a space
        setTokenFace(token, face, size);
        const w = doc.getTextWidth(token.text);
        if (cursor > 0 && cursor + w > width) {
          current = [];
          lines.push(current);
          cursor = 0;
          if (isSpace) continue; // dropped at the wrap point
        }
        current.push(token);
        cursor += w;
      }
    }
    return lines;
  }

  const measure = (text: string, width: number, size: number, face: Face) =>
    layoutRich(text, width, size, face).length * lineHeight(size);

  /** Draws wrapped text with `y` as its top edge, and advances `y`. */
  function write(text: string, x: number, width: number, size: number, face: Face, color: RGB) {
    for (const tokens of layoutRich(text, width, size, face)) {
      let cx = x;
      const baseline = y + lineHeight(size) * 0.74;
      setText(color);
      for (const token of tokens) {
        setTokenFace(token, face, size);
        doc.text(token.text, cx, baseline);
        const w = doc.getTextWidth(token.text);
        if (token.underline) {
          setDraw(color);
          doc.setLineWidth(0.2);
          doc.line(cx, baseline + 0.7, cx + w, baseline + 0.7);
        }
        cx += w;
      }
      y += lineHeight(size);
    }
  }

  function newPage() {
    doc.addPage();
    y = BODY_TOP;
  }

  function ensure(height: number) {
    if (y + height > BODY_BOTTOM) newPage();
  }

  /** Thin bar going from teal to brown, like the progress bars of the site. */
  const gradient = gradientStrip();
  const gradientBar = (x: number, top: number, width: number, height: number) =>
    doc.addImage(gradient, "PNG", x, top, width, height, "gradient");

  function cover() {
    doc.addImage(coverBackground(), "JPEG", 0, 0, PAGE_W, COVER_H);

    // Brand and date
    setFill(WHITE);
    doc.circle(MARGIN_X + 7, 25, 7, "F");
    if (badge) contain(badge, MARGIN_X + 2.4, 20.4, 9.2);
    line("Lampas", MARGIN_X + 18, 25, "title", 16, WHITE);
    line(".ai", MARGIN_X + 18 + doc.getTextWidth("Lampas "), 25, "title", 16, TEAL_LIGHT);
    const date = new Date().toLocaleDateString(lang === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long", year: "numeric" });
    line(clean(date), RIGHT, 25, "body", 10, [200, 202, 216], "right");

    // Certification
    box(MARGIN_X, 54, 24, 24, 5.5, WHITE);
    if (certLogo) contain(certLogo, MARGIN_X + 1.5, 55.5, 21);
    line(t.practice, MARGIN_X, 91, "strong", 12, TEAL_LIGHT);
    y = 97;
    write(title, MARGIN_X, CONTENT_W, 30, "title", WHITE);
    y += 2;
    write(options.explanations ? t.contents.full : t.contents.answers, MARGIN_X, CONTENT_W, 12, "body", [214, 215, 226]);

    // Figures
    const stats: [string, string][] = [
      [String(questions.length), t.questions],
      [String(groups.length), t.domains],
      [t.answerKey, t.answers[options.answers]],
    ];
    const gap = 5;
    const w = (CONTENT_W - gap * 2) / 3;
    stats.forEach(([value, label], i) => {
      const x = MARGIN_X + i * (w + gap);
      box(x, COVER_H + 12, w, 25, 4, SURFACE);
      line(value, x + 6, COVER_H + 21, "title", 17, INK);
      line(label, x + 6, COVER_H + 30, "body", 9.5, MUTED);
    });

    // Rubrics, with their share of the questions
    y = COVER_H + 51;
    line(t.programme, MARGIN_X, y, "title", 13, INK);
    const most = Math.max(...groups.map((g) => g.questions.length));
    groups.slice(0, 6).forEach((group, i) => {
      const rowY = y + 10 + i * 8.6;
      line(group.label, MARGIN_X, rowY, "body", 10.5, INK);
      const barX = MARGIN_X + 72;
      const full = CONTENT_W - 72 - 14;
      setFill(HAIRLINE);
      doc.rect(barX, rowY - 0.35, full, 0.7, "F");
      gradientBar(barX, rowY - 0.35, (full * group.questions.length) / most, 0.7);
      line(String(group.questions.length), RIGHT, rowY, "strong", 10.5, INK, "right");
    });

    setDraw(HAIRLINE);
    doc.setLineWidth(0.3);
    doc.line(MARGIN_X, FOOTER_RULE_Y, RIGHT, FOOTER_RULE_Y);
    line(t.disclaimer, MARGIN_X, FOOTER_RULE_Y + 6, "body", 8.5, MUTED);
    line("lampasai.com", RIGHT, FOOTER_RULE_Y + 6, "strong", 9, TEAL_DARK, "right");
    doc.link(RIGHT - 24, FOOTER_RULE_Y + 2, 24, 8, { url: "https://lampasai.com" });
    if (personName) line(clean(t.preparedFor(personName)), MARGIN_X, FOOTER_RULE_Y - 6, "strong", 10, INK);
  }

  function sectionTitle(label: string, detail: string) {
    ensure(46);
    doc.outline.add(null, label, { pageNumber: doc.getNumberOfPages() });
    line(label, MARGIN_X, y + 3.5, "title", 16, INK);
    line(detail, RIGHT, y + 3.5, "body", 9.5, MUTED, "right");
    gradientBar(MARGIN_X, y + 9.5, CONTENT_W, 0.6);
    y += 17;
  }

  function hint(text: string) {
    ensure(12);
    line(clean(text), BODY_X, y + 2, "strong", 8.5, TEAL_DARK);
    y += 6;
  }

  /** One answer: its letter or number in a disc, green when it is the right one. */
  function row(label: string, text: string, state: "neutral" | "correct", detail = "") {
    const size = 9.8;
    const textX = BODY_X + 11;
    const textW = BODY_W - 11 - (state === "correct" ? 11 : 4);
    const face: Face = state === "correct" ? "strong" : "body";
    const detailH = detail ? measure(detail, textW, 9, "body") + 0.6 : 0;
    const height = measure(text, textW, size, face) + detailH + 4;
    ensure(height);
    const top = y;
    if (state === "correct") box(BODY_X, top, BODY_W, height, 2.4, GREEN_TINT);
    else {
      setDraw(HAIRLINE);
      doc.setLineWidth(0.3);
      doc.roundedRect(BODY_X, top, BODY_W, height, 2.4, 2.4, "S");
    }
    const firstLine = top + 2 + lineHeight(size) / 2;
    setFill(state === "correct" ? GREEN : SURFACE);
    doc.circle(BODY_X + 5.5, firstLine, 2.6, "F");
    line(label, BODY_X + 5.5, firstLine, "strong", 8.2, state === "correct" ? WHITE : MUTED, "center");
    if (state === "correct") {
      setDraw(GREEN);
      doc.setLineWidth(0.6);
      doc.setLineCap("round");
      const cx = BODY_X + BODY_W - 6;
      doc.line(cx - 1.4, firstLine + 0.1, cx - 0.4, firstLine + 1.1);
      doc.line(cx - 0.4, firstLine + 1.1, cx + 1.6, firstLine - 1.2);
      doc.setLineCap("butt");
    }
    y = top + 2;
    write(text, textX, textW, size, face, INK);
    if (detail) {
      y += 0.6;
      write(detail, textX, textW, 9, "body", MUTED);
    }
    y = top + height + 1.6;
  }

  function explanationBox(text: string) {
    const innerW = BODY_W - 10;
    const height = measure(text, innerW, 9, "body") + 11.5;
    ensure(height + 1.5);
    y += 1;
    const top = y;
    box(BODY_X, top, BODY_W, height, 2.4, TEAL_TINT);
    line(t.explanation, BODY_X + 5, top + 5, "strong", 8.5, TEAL_DARK);
    y = top + 8;
    write(text, BODY_X + 5, innerW, 9, "body", MUTED);
    y = top + height;
  }

  /** The answers to pick from, without a clue about the right ones. */
  function blankAnswers(question: Question) {
    if (question.type === "match" && question.pool && question.targets) {
      hint(t.match);
      write(question.pool.map((item) => clean(localize(item, lang))).join("   /   "), BODY_X, BODY_W, 9.8, "body", INK);
      y += 2.5;
      question.targets.forEach((target, i) => row(String(i + 1), clean(localize(target.label, lang)), "neutral"));
    } else if (question.type === "hotspot" && question.blanks) {
      hint(t.hotspot);
      question.blanks.forEach((blank, i) => {
        const choices = blank.options.map((o) => clean(localize(o, lang))).join("   /   ");
        const label = blank.label ? clean(localize(blank.label, lang)) : "";
        if (label) row(String(i + 1), label, "neutral", choices);
        else row(String(i + 1), choices, "neutral");
      });
    } else if (question.type === "order" && question.options) {
      hint(t.order);
      // The bank often lists them in the right order.
      shuffledIndexes(question.options.length).forEach((index) => row("", clean(localize(question.options![index], lang)), "neutral"));
    } else {
      const expected = question.correctIndexes?.length ?? 1;
      if (expected > 1) hint(t.selectN(expected));
      question.options?.forEach((option, i) => row(OPTION_LETTERS[i] ?? String(i + 1), clean(localize(option, lang)), "neutral"));
    }
  }

  /** The right answers; `all` also shows the wrong choices around them. */
  function rightAnswers(question: Question, all: boolean) {
    if (question.type === "match" && question.pool && question.targets) {
      hint(t.matchAnswer);
      question.targets.forEach((target, i) =>
        row(
          String(i + 1),
          slotAnswer(clean(localize(target.label, lang)), clean(localize(question.pool![target.correctPoolIndex], lang))),
          "correct",
        ),
      );
    } else if (question.type === "hotspot" && question.blanks) {
      hint(t.hotspotAnswer);
      question.blanks.forEach((blank, i) => {
        const answer = clean(localize(blank.options[blank.correctIndex], lang));
        const label = blank.label ? localize(blank.label, lang) : "";
        // "L'attrition est ⬚ fois plus élevée" reads as a sentence with a gap:
        // the answer goes into it, underlined.
        const [before, after] = label.split("⬚");
        row(
          String(i + 1),
          after === undefined
            ? slotAnswer(clean(label), answer)
            : `${clean(before)} ${UNDERLINE_START}${answer}${UNDERLINE_END} ${clean(after)}`.trim(),
          "correct",
        );
      });
    } else if (question.type === "order" && question.options && question.correctOrder) {
      hint(t.orderAnswer);
      question.correctOrder.forEach((index, i) => row(String(i + 1), clean(localize(question.options![index], lang)), "correct"));
    } else {
      const correct = question.correctIndexes ?? [];
      if (all && correct.length > 1) hint(t.selectN(correct.length));
      question.options?.forEach((option, i) => {
        if (all || correct.includes(i))
          row(OPTION_LETTERS[i] ?? String(i + 1), clean(localize(option, lang)), correct.includes(i) ? "correct" : "neutral");
      });
    }
    if (options.explanations && question.explanation) explanationBox(clean(localize(question.explanation, lang)));
  }

  /** About the height of what follows the text of a question. */
  function answersHeight(question: Question) {
    const texts = question.type === "match" ? question.targets?.map((x) => x.label) : question.type === "hotspot" ? question.blanks?.map((b) => b.label ?? b.options[0]) : question.options;
    const inline = options.answers === "inline";
    const extra = question.type === "hotspot" && !inline ? 5 : 0;
    const rows = (texts ?? []).reduce((sum, text) => sum + measure(clean(localize(text, lang)), BODY_W - 22, 9.8, "strong") + 5.6 + extra, 0);
    const hintH = question.type === "match" && !inline ? 18 : (question.type ?? "choice") !== "choice" || (question.correctIndexes?.length ?? 0) > 1 ? 6 : 0;
    const note = inline && options.explanations && question.explanation ? measure(clean(localize(question.explanation, lang)), BODY_W - 10, 9, "body") + 13 : 0;
    return rows + hintH + note;
  }

  function numberBadge(number: number) {
    box(MARGIN_X, y - 0.3, 10, 6.4, 3.2, TEAL_DARK);
    line(String(number), MARGIN_X + 5, y + 2.9, "strong", 9, WHITE, "center");
  }

  function questionBlock(question: Question, number: number) {
    const heading = clean(localize(question.question, lang));
    const exhibit = exhibits.get(question.id);
    const exhibitScale = exhibit ? Math.min(BODY_W / exhibit.width, 80 / exhibit.height) : 0;
    const exhibitH = exhibit ? exhibit.height * exhibitScale + 4 : 0;
    const domain = options.byDomain ? "" : domainOf(question);

    // A question is kept whole on a page, unless it is a long one: then at
    // least its text, its picture and a first answer stay together.
    const headH = (domain ? 7 : 0) + measure(heading, BODY_W, 10.8, "strong") + exhibitH + 4;
    const whole = headH + answersHeight(question);
    ensure(whole <= 150 ? whole : headH + 16);
    numberBadge(number);
    if (domain) {
      line(domain, BODY_X, y + 2.9, "body", 8.5, MUTED);
      y += 7;
    } else y += 0.3;
    write(heading, BODY_X, BODY_W, 10.8, "strong", INK);
    y += 3;
    if (exhibit) {
      const [w, h] = [exhibit.width * exhibitScale, exhibit.height * exhibitScale];
      doc.addImage(exhibit.data, exhibit.type, BODY_X, y, w, h);
      setDraw(HAIRLINE);
      doc.setLineWidth(0.3);
      doc.rect(BODY_X, y, w, h, "S");
      y += exhibitH;
    }
    if (options.answers === "inline") rightAnswers(question, true);
    else blankAnswers(question);
    y += 9;
  }

  /** Title and brand at the top of every page but the cover, name and number below. */
  function headersAndFooters() {
    const total = doc.getNumberOfPages();
    for (let page = 2; page <= total; page++) {
      doc.setPage(page);
      if (badge) contain(badge, MARGIN_X, 9.5, 8);
      line(title, MARGIN_X + 11, 13.5, "strong", 8.5, INK);
      line("Lampas .ai", RIGHT, 13.5, "title", 9, TEAL_DARK, "right");
      setDraw(HAIRLINE);
      doc.setLineWidth(0.3);
      doc.line(MARGIN_X, 19.5, RIGHT, 19.5);
      doc.line(MARGIN_X, FOOTER_RULE_Y, RIGHT, FOOTER_RULE_Y);
      line(personName ? clean(t.preparedFor(personName)) : "lampasai.com", MARGIN_X, FOOTER_RULE_Y + 6, "body", 8.5, MUTED);
      line(`${page} / ${total}`, RIGHT, FOOTER_RULE_Y + 6, "strong", 8.5, MUTED, "right");
    }
  }

  cover();
  newPage();
  let number = 0;
  const numbers = new Map<Question, number>();
  for (const section of sections) {
    if (section.label) sectionTitle(section.label, `${section.questions.length} ${t.questions}`);
    for (const question of section.questions) {
      numbers.set(question, ++number);
      questionBlock(question, number);
    }
    y += section.label ? 4 : 0;
  }
  if (options.answers === "end") {
    newPage();
    sectionTitle(t.answerKey, `${questions.length} ${t.questions}`);
    for (const [question, n] of numbers) {
      ensure(24);
      numberBadge(n);
      rightAnswers(question, false);
      y += 5;
    }
  }
  headersAndFooters();
  doc.save(`lampasai-${fileSlug(title)}-${questions.length}-questions.pdf`);
}
