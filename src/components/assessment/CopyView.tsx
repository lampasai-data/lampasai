import type { ReactNode } from "react";
import { blockTitle, questionLabels, type Answers, type CopyFile, type Part, type Question } from "../../lib/assessments";
import { Rich } from "../course/SlideBlocks";

// Layout of an exam paper, shared by the student's page (answering, then
// reading the feedback) and the teacher's grading screen: only what goes
// under each question changes.

export const fmtPoints = (n: number, lang: "fr" | "en") => n.toLocaleString(lang === "fr" ? "fr-FR" : "en-US", { maximumFractionDigits: 2 });

export function Paper({
  parts,
  lang,
  children,
  hidden,
  proof,
}: {
  parts: Part[];
  lang: "fr" | "en";
  /** Rendered under each question; `hidden` drops a question from the page (numbers stay). */
  children: (q: Question) => ReactNode;
  hidden?: (q: Question) => boolean;
  proof: (p: { id: string; label: string }) => ReactNode;
}) {
  const labels = questionLabels(parts);
  const pts = (x: number) => `${fmtPoints(x, lang)} ${lang === "fr" ? (x >= 2 ? "points" : "point") : x === 1 ? "point" : "points"}`;
  return (
    <>
      {parts.map((part) => {
        const all = part.blocks.flatMap((b) => b.questions);
        // Never a total while one of its points is hidden.
        if (hidden && all.every(hidden)) return null;
        const known = all.every((q) => typeof q.points === "number");
        return (
        <section key={part.title} className="mt-14">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 border-b-2 border-ink pb-2">
            <h2 className="font-display text-2xl font-semibold text-ink">{part.title}</h2>
            {known && <span className="text-sm font-medium text-muted">{pts(all.reduce((s, q) => s + q.points, 0))}</span>}
          </div>
          {part.note && <p className="mt-3 text-muted">{part.note}</p>}
          {part.blocks.map((block, b) => {
            if (hidden && block.questions.every(hidden)) return null;
            return (
            <div key={b} className={block.title ? "mt-9" : "mt-4"}>
              {block.title && <h3 className="font-display text-lg font-semibold text-ink">{blockTitle(part, b)}</h3>}
              <ol className="divide-y divide-black/[0.07]">
                {block.questions.map((q) => {
                  if (hidden?.(q)) return null;
                  return (
                    <li key={q.id} id={q.id} className={`scroll-mt-24 ${q.kind === "choice" ? "py-6" : "py-4"}`}>
                      <div className="flex items-start justify-between gap-5">
                        <p id={`${q.id}-label`} className="min-w-0 text-[1.05rem] leading-relaxed text-ink">
                          <span className="mr-2 font-display font-semibold text-teal-dark">{labels[q.id]}</span>
                          <Rich text={q.text} />
                        </p>
                        {typeof q.points === "number" && <span className="shrink-0 pt-1 text-xs whitespace-nowrap text-muted">{pts(q.points)}</span>}
                      </div>
                      {children(q)}
                    </li>
                  );
                })}
              </ol>
              {block.proof?.label && proof(block.proof)}
            </div>
            );
          })}
        </section>
        );
      })}
    </>
  );
}

/** A choice question, answered: the picked option marked, and the right one when known. */
export function ChoiceResult({ q, value, correct }: { q: Question; value: unknown; correct?: number }) {
  return (
    <ul className="mt-3 flex flex-col gap-1.5 text-[0.95rem]">
      {(q.options ?? []).map((o, i) => (
        <li
          key={i}
          className={`rounded-lg px-3 py-1.5 ${
            correct === i ? "bg-green/12 text-ink" : value === i ? (correct === undefined ? "bg-teal/12 text-ink" : "bg-red-500/10 text-ink") : "text-muted"
          }`}
        >
          <span className="mr-2 font-semibold">{String.fromCharCode(65 + i)}</span>
          <Rich text={o} />
        </li>
      ))}
    </ul>
  );
}

export function TextResult({ value, empty }: { value: unknown; empty: string }) {
  return typeof value === "string" && value.trim() ? (
    <pre className="mt-3 rounded-xl bg-black/[0.045] px-4 py-3 font-mono text-[0.88rem] leading-relaxed whitespace-pre-wrap break-words text-ink">{value}</pre>
  ) : (
    <p className="mt-3 text-sm text-muted italic">{empty}</p>
  );
}

export function FileList({
  files,
  urls,
  onRemove,
  removeLabel,
}: {
  files: CopyFile[];
  urls: Record<string, string>;
  onRemove?: (f: CopyFile) => void;
  removeLabel?: string;
}) {
  if (files.length === 0) return null;
  return (
    <ul className="mt-3 flex flex-wrap gap-3">
      {files.map((f) => {
        const url = urls[f.path];
        const image = !f.path.endsWith(".tar.gz");
        return (
          <li key={f.path} className="relative">
            <a
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className={`block overflow-hidden rounded-xl border border-black/10 bg-white transition hover:border-teal/50 ${image ? "h-32 w-48" : "px-4 py-3 text-sm font-medium text-teal-dark underline underline-offset-4"}`}
            >
              {image ? url ? <img src={url} alt={f.name} className="h-full w-full object-cover object-top" /> : null : f.name}
            </a>
            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(f)}
                aria-label={`${removeLabel} ${f.name}`}
                className="absolute -top-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full border border-black/10 bg-white text-ink shadow-sm transition hover:text-red-600"
              >
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true">
                  <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
                </svg>
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export const filesOf = (answers: Answers, id: string) => answers.files?.[id] ?? [];
