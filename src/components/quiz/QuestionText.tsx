import { splitInlineCode } from "../../lib/inlineCode";
import { looksLikeCode } from "../../lib/quizText";

// Circled-digit glyphs (①②③...) render illegibly small/inconsistent across
// fonts (especially monospace). Replace each with a proper styled badge
// instead of relying on the glyph.
const CIRCLED_DIGIT_RE = /([①-⑳])/;

function withCircledNumbers(text: string) {
  return text.split(CIRCLED_DIGIT_RE).map((part, i) => {
    const cp = part.codePointAt(0);
    if (part.length === 1 && cp !== undefined && cp >= 0x2460 && cp <= 0x2473) {
      return (
        <span
          key={i}
          className="mx-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-teal/15 align-middle text-[10px] font-semibold text-teal-dark"
        >
          {cp - 0x2460 + 1}
        </span>
      );
    }
    return part;
  });
}

/** Text whose circled numbers (①②③) are drawn as badges. */
export function CircledText({ text }: { text: string }) {
  return <>{withCircledNumbers(text)}</>;
}

function renderInlineCode(text: string, keyPrefix: string) {
  return splitInlineCode(text).map((seg, i) =>
    seg.code ? (
      <code key={`${keyPrefix}-${i}`} className="rounded bg-black/5 px-1 py-0.5 font-mono text-[0.92em] tracking-tight">
        {seg.text}
      </code>
    ) : (
      seg.text
    ),
  );
}

/**
 * Text of a question or an explanation. Fragments that look like code are set
 * in monospace, and a line that is a formula on its own becomes a code block.
 */
export default function QuestionText({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <>
      {lines.map((line, i) => {
        // A whole line of DAX/SQL/etc. reads as an actual formula, not just
        // monospaced prose - give it a real code-block look (its own row,
        // background, horizontal scroll for long lines) rather than just
        // switching the font, so it visually reads as "this is code" the way a
        // code editor would show it.
        if (looksLikeCode(line)) {
          return (
            <code
              key={i}
              className="my-1.5 block overflow-x-auto rounded-lg bg-black/[0.045] px-3 py-2 font-mono text-[13px] leading-relaxed tracking-tight text-ink/90"
            >
              {withCircledNumbers(line)}
            </code>
          );
        }
        return (
          <span key={i}>
            {withCircledNumbers(line).flatMap((part, pi) =>
              typeof part === "string" ? renderInlineCode(part, `${i}-${pi}`) : [part],
            )}
            {i < lines.length - 1 ? "\n" : ""}
          </span>
        );
      })}
    </>
  );
}
