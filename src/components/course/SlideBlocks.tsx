/** @jsxImportSource ../../lib/words */
import CardArt from "./CardArt";
import HistoryStrip from "./HistoryStrip";
import { Fragment, useState, type CSSProperties, type ReactNode } from "react";
import type { Block, FileLink } from "../../lib/courses";
import Diagram from "./Diagrams";
import { Chevron } from "./Arrows";
import { Reader, type Job } from "./People";
import { ShotFigure, ShotSlides, ShotTabs } from "./Shots";
import { Goals, Reveal, Takeaways, TryIt } from "./InteractiveBlocks";

/** Where to click in the menus: always on a line of its own, the last entry highlighted. */
function MenuPath({ path }: { path: string }) {
  const items = path.split(" > ");
  return (
    <span className="my-1.5 flex w-fit max-w-full flex-wrap items-center gap-y-1 rounded-xl border border-teal/25 bg-teal/[0.06] py-1 pr-1 pl-2.5 text-sm leading-normal">
      <svg viewBox="0 0 24 24" className="mr-2 h-4 w-4 shrink-0 text-teal" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden="true">
        <path d="M5 3.5 19 11l-6 2-2.5 6z" />
      </svg>
      {items.map((item, i) => (
        <span key={i} className="flex items-center">
          {i > 0 && (
            <><Chevron className="!mx-1" /><span className="sr-only">puis</span></>
          )}
          <span className={i === items.length - 1 ? "rounded-lg bg-teal/15 px-2 py-0.5 font-semibold text-teal-dark" : "px-1 py-0.5 text-ink/85"}>
            <Rich text={item} />
          </span>
        </span>
      ))}
    </span>
  );
}

// Inline marks used in the course text: `code`, **bold**, *italic* and
// [[Menu > Entry]] for a path through the menus.
export function Rich({ text }: { text: string }) {
  if (text.includes("[[")) {
    return (
      <>
        {text.split(/(\[\[.+?\]\])/).map((part, i) =>
          part.startsWith("[[") ? <MenuPath key={i} path={part.slice(2, -2)} /> : part.trim() && <Rich key={i} text={part.trim()} />,
        )}
      </>
    );
  }
  // A sequence written "step → step" gets a chevron between its steps.
  if (text.includes("\u00a0→ ")) {
    const steps = text.split("\u00a0→ ");
    return (
      <>
        {steps.map((step, i) => (
          <Fragment key={i}>
            {i > 0 && <Chevron />}
            <Rich text={step} />
          </Fragment>
        ))}
      </>
    );
  }
  const parts = text.split(/(`[^`]+`|\*\*[^*]+\*\*|\*[^*]+\*)/).filter(Boolean);
  return (
    <>
      {parts.map((part, i): ReactNode => {
        if (part.startsWith("`") && part.endsWith("`"))
          return (
            // Short commands stay on one line (no "git log -" / "-oneline" split); long ones wrap
            // between words, and only a long unbroken string (a URL) may break anywhere.
            <code
              key={i}
              className={`rounded-md bg-teal/10 px-1.5 py-0.5 font-mono text-[0.88em] text-teal-dark ${
                part.length <= 26 ? "whitespace-nowrap" : part.includes(" ") ? "" : "break-all"
              }`}
            >
              {part.length > 26 && part.includes(" ")
                ? part
                    .slice(1, -1)
                    .split(" ")
                    .map((word, w, all) => (
                      <Fragment key={w}>
                        <span className="whitespace-nowrap">{word}</span>
                        {w < all.length - 1 ? " " : ""}
                      </Fragment>
                    ))
                : part.slice(1, -1)}
            </code>
          );
        if (part.startsWith("**") && part.endsWith("**"))
          return <strong key={i} className="font-semibold text-ink">{part.slice(2, -2)}</strong>;
        if (part.startsWith("*") && part.endsWith("*") && part.length > 2) return <em key={i}>{part.slice(1, -1)}</em>;
        return <Fragment key={i}>{part}</Fragment>;
      })}
    </>
  );
}

// Terminal and code panels keep fixed dark colours in both themes.
export function Panel({ title, children, copy }: { title: string; children: ReactNode; copy?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl border border-code-line bg-code shadow-sm">
      <div className="flex items-center gap-2 border-b border-code-line px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
        <span className="ml-2 font-mono text-xs text-code-soft">{title}</span>
        {copy && (
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(copy).then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 1500);
              });
            }}
            aria-label={copied ? "Copié" : "Copier les commandes"}
            title={copied ? "Copié" : "Copier les commandes"}
            className={`ml-auto flex h-7 w-7 items-center justify-center rounded-md transition hover:bg-black/[0.07] ${
              copied ? "text-green-ink" : "text-code-soft hover:text-code-ink"
            }`}
          >
            {copied ? (
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
                <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                <rect x="8.5" y="8.5" width="11" height="11" rx="2.2" />
                <path d="M15.5 8.5V6.7a2.2 2.2 0 0 0-2.2-2.2H6.7a2.2 2.2 0 0 0-2.2 2.2v6.6a2.2 2.2 0 0 0 2.2 2.2h1.8" />
              </svg>
            )}
          </button>
        )}
      </div>
      <div className="overflow-x-auto px-4 py-3.5">{children}</div>
    </div>
  );
}

export function Download({ file }: { file: FileLink }) {
  return (
    <a
      href={file.href}
      download
      className="flex items-center gap-4 rounded-2xl border border-teal/30 bg-white px-5 py-4 shadow-sm transition hover:border-teal"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal/10 text-teal-dark">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19.5h14" />
        </svg>
      </span>
      <span className="min-w-0">
        <span className="block font-display font-semibold text-ink">{file.label}</span>
        <span className="block text-sm text-muted">{file.desc}</span>
      </span>
    </a>
  );
}

const CONFLICT_MARK = /^(<{7}|={7}|>{7})/;

/**
 * The readers of a report, photo on top. Every line stays on one line: the
 * type shrinks with the card (the longest line is about 21 times its size),
 * and the cards stack, photo on the left, before it gets too small.
 */
function Readers({ cols }: { cols: { title: string; reader?: Job; items: string[] }[] }) {
  return (
    <div className="@container">
      <div className="grid gap-4 text-[min(0.9rem,calc((100cqw-34px)/21))] @min-[480px]:text-[0.9rem] @min-[860px]:grid-cols-3 @min-[860px]:text-[min(0.95rem,calc((100cqw-134px)/63))]">
        {cols.map((col) => (
          <div
            key={col.title}
            className="overflow-hidden rounded-2xl border border-black/8 bg-white shadow-sm @min-[480px]:grid @min-[480px]:grid-cols-[2fr_3fr] @min-[480px]:items-center @min-[860px]:block"
          >
            <div className="bg-teal/[0.07] @min-[480px]:self-stretch @min-[860px]:border-b @min-[860px]:border-black/8">
              {col.reader && <Reader job={col.reader} />}
              <p className="px-4 py-2 text-center font-display text-base font-semibold text-ink">{col.title}</p>
            </div>
            <ul className="divide-y divide-black/[0.06] px-4 leading-relaxed whitespace-nowrap text-ink/80">
              {col.items.map((item) => (
                <li key={item} className="py-2.5"><Rich text={item} /></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SlideBlock({ block }: { block: Block }) {
  // First: a list ("ul", "cmds") next to a diagram is only shown by a version of the site that does not know the diagram yet.
  if ("diagram" in block) return <Diagram name={block.diagram} />;
  if ("photo" in block)
    return (
      <div className="@container">
        <div className="grid items-center gap-6 @min-[640px]:grid-cols-[2fr_3fr]">
          <img
            src={block.photo.src}
            alt={block.photo.alt}
            width={800}
            height={600}
            loading="lazy"
            className="block aspect-[16/9] h-auto w-full rounded-2xl object-cover shadow-sm @min-[640px]:aspect-[4/3]"
          />
          <SlideBlock block={block.beside} />
        </div>
      </div>
    );

  if ("p" in block && block.oneLine)
    return (
      <div className="@container">
        <p style={{ "--len": block.oneLine } as CSSProperties} className="text-[1.05rem] leading-relaxed text-ink/85 @min-[760px]:text-[min(1.05rem,calc(100cqw/var(--len)))] @min-[760px]:whitespace-nowrap">
          <Rich text={block.p} />
        </p>
      </div>
    );

  if ("p" in block) return <p className="text-[1.05rem] leading-relaxed text-ink/85"><Rich text={block.p} /></p>;

  if ("ul" in block)
    return (
      <ul className="list-disc space-y-1.5 pl-5 text-[0.9375rem] leading-relaxed text-ink/85 marker:text-teal">
        {block.ul.map((item, i) => (
          <li key={i} className="pl-1"><Rich text={item} /></li>
        ))}
      </ul>
    );

  if ("steps" in block)
    return (
      <ol className="space-y-2.5">
        {block.steps.map((item, i) => (
          <li key={i} className="flex gap-3">
            <span className="brand-gradient mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-display text-sm font-semibold text-white">
              {i + 1}
            </span>
            <span className="pt-1 text-[0.9375rem] leading-relaxed text-ink/85"><Rich text={item} /></span>
          </li>
        ))}
      </ol>
    );

  if ("cmds" in block)
    return (
      <ul className="divide-y divide-black/[0.06] overflow-hidden rounded-2xl border border-black/8 bg-white shadow-sm">
        {block.cmds.map((c) => (
          <li key={c.cmd} className="flex flex-col gap-1.5 px-5 py-3.5 sm:flex-row sm:items-baseline sm:gap-5">
            <code className="w-fit shrink-0 whitespace-nowrap rounded-lg bg-teal/10 px-2.5 py-1 font-mono text-sm font-semibold text-teal-dark sm:w-64">
              {c.cmd}
            </code>
            <span className="text-[0.9375rem] leading-relaxed text-ink/80"><Rich text={c.desc} /></span>
          </li>
        ))}
      </ul>
    );

  if ("terminal" in block) {
    const commands = block.terminal.flatMap((l) => ("cmd" in l && !l.cmd.startsWith("#") ? [l.cmd] : []));
    return (
      <Panel title="Terminal" copy={commands.join("\n")}>
        <pre className="font-mono text-[0.85rem] leading-relaxed">
          {block.terminal.map((line, i) =>
            "cmd" in line ? (
              line.cmd.startsWith("#") ? (
                <div key={i} className="text-code-soft italic">{line.cmd}</div>
              ) : (
                <div key={i} className="text-code-ink">
                  <span className="mr-2 select-none text-code-mark">$</span>
                  {line.cmd}
                </div>
              )
            ) : (
              <div key={i} className="whitespace-pre text-code-soft">{line.out}</div>
            )
          )}
        </pre>
      </Panel>
    );
  }

  if ("code" in block)
    return (
      <Panel title={block.title ?? "code"}>
        <pre className="font-mono text-[0.85rem] leading-relaxed">
          {block.code.split("\n").map((line, i) => (
            <div key={i} className={CONFLICT_MARK.test(line) ? "font-semibold text-code-warn" : "text-code-ink"}>
              {line || " "}
            </div>
          ))}
        </pre>
      </Panel>
    );

  if ("compare" in block) {
    if (block.compare.every((c) => c.reader)) return <Readers cols={block.compare} />;
    const three = block.compare.length === 3;
    // Side by side, the columns share their rows: line 2 of one faces line 2
    // of the other, even when a text wraps.
    const rows = { "--rows": Math.max(...block.compare.map((c) => c.items.length)) } as CSSProperties;
    return (
      <div style={rows} className={`grid gap-4 ${three ? "lg:grid-cols-3 lg:gap-y-0" : "sm:grid-cols-2 sm:gap-y-0"}`}>
        {block.compare.map((col) => (
          <div
            key={col.title}
            className={`overflow-hidden rounded-2xl border border-black/8 bg-white shadow-sm ${
              three ? "lg:row-[span_calc(var(--rows)+1)] lg:grid lg:grid-rows-subgrid" : "sm:row-[span_calc(var(--rows)+1)] sm:grid sm:grid-rows-subgrid"
            }`}
          >
            <div className="border-b border-black/8 bg-teal/[0.07]">
              <p className="px-5 py-3 font-display text-base font-semibold text-ink">{col.title}</p>
            </div>
            <ul
              className={`divide-y divide-black/[0.06] px-5 text-[0.9375rem] leading-relaxed text-ink/80 ${
                three ? "lg:row-[span_var(--rows)] lg:grid lg:grid-rows-subgrid" : "sm:row-[span_var(--rows)] sm:grid sm:grid-rows-subgrid"
              }`}
            >
              {col.items.map((item, i) => (
                <li key={i} className="py-3"><Rich text={item} /></li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    );
  }

  if ("timeline" in block) {
    if (block.timeline.some((t) => t.art)) return <HistoryStrip items={block.timeline} />;
    return (
      <ol className="relative space-y-5 border-l-2 border-teal/25 pl-6">
        {block.timeline.map((t) => (
          <li key={t.when} className="relative">
            <span className="absolute top-1 -left-[1.95rem] h-3.5 w-3.5 rounded-full border-2 border-teal bg-white" />
            <p className="font-display text-lg font-semibold text-teal-dark">{t.when}</p>
            <p className="mt-0.5 text-[1rem] leading-relaxed text-ink/85"><Rich text={t.text} /></p>
          </li>
        ))}
      </ol>
    );
  }

  if ("cards" in block)
    return (
      <div className={`grid gap-4 sm:grid-cols-2 ${block.cards.length === 3 ? "lg:grid-cols-3" : ""}`}>
        {block.cards.map((card) => (
          <div key={card.title} className="rounded-2xl border border-black/8 bg-white p-5 shadow-sm">
            {card.art && <CardArt name={card.art} />}
            <p className="font-display text-base font-semibold text-ink">{card.title}</p>
            <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink/80"><Rich text={card.text} /></p>
          </div>
        ))}
      </div>
    );

  if ("callout" in block) {
    const warn = block.tone === "warn";
    return (
      <div
        className={`flex gap-3 rounded-xl border px-4 py-2.5 ${
          warn ? "border-amber-500/30 bg-amber-500/[0.08]" : "border-teal/25 bg-teal/[0.06]"
        }`}
      >
        <span
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
            warn ? "bg-amber-500/20 text-amber-ink" : "bg-teal/15 text-teal-dark"
          }`}
          aria-hidden="true"
        >
          {warn ? "!" : "i"}
        </span>
        <p className="text-[0.9375rem] leading-relaxed text-ink/85"><Rich text={block.callout} /></p>
      </div>
    );
  }

  if ("download" in block) return <Download file={block.download} />;
  if ("shot" in block) return <ShotFigure shot={block.shot} />;
  if ("shots" in block) return <ShotTabs shots={block.shots} />;
  if ("slides" in block) return <ShotSlides shots={block.slides} />;
  if ("goals" in block) return <Goals items={block.goals} />;
  if ("takeaways" in block) return <Takeaways items={block.takeaways} />;
  if ("reveal" in block) return <Reveal q={block.reveal.q} a={block.reveal.a} />;
  if ("try" in block) return <TryIt exercise={block.try} />;
  return null;
}
