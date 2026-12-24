import { Fragment, useState, type ReactNode } from "react";
import type { Block, FileLink } from "../../lib/courses";
import Diagram from "./Diagrams";
import { InlineArrow } from "./Arrows";
import { ShotFigure, ShotTabs } from "./Shots";
import { Goals, Reveal, Takeaways, TryIt } from "./InteractiveBlocks";

// Inline marks used in the course text: `code`, **bold** and *italic*.
export function Rich({ text }: { text: string }) {
  // A sequence written "step → step" gets drawn arrows between its steps.
  if (text.includes("\u00a0→ ")) {
    const steps = text.split("\u00a0→ ");
    return (
      <>
        {steps.map((step, i) => (
          <Fragment key={i}>
            {i > 0 && <InlineArrow />}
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
    <div className="overflow-hidden rounded-2xl border border-[#2a2b3d] bg-[#151624] shadow-sm">
      <div className="flex items-center gap-2 border-b border-white/[0.07] px-4 py-2.5">
        <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f57]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#febc2e]" />
        <span className="h-2.5 w-2.5 rounded-full bg-[#28c840]" />
        <span className="ml-2 font-mono text-xs text-[#9b9db3]">{title}</span>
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
            className={`ml-auto flex h-7 w-7 items-center justify-center rounded-md transition hover:bg-white/10 ${
              copied ? "text-[#28c840]" : "text-[#9b9db3] hover:text-white"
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

export function SlideBlock({ block }: { block: Block }) {
  if ("p" in block) return <p className="text-[1.05rem] leading-relaxed text-ink/85"><Rich text={block.p} /></p>;

  if ("ul" in block)
    return (
      <ul className="space-y-2.5 pl-5 text-[1.05rem] leading-relaxed text-ink/85 marker:text-teal list-disc">
        {block.ul.map((item, i) => (
          <li key={i} className="pl-1"><Rich text={item} /></li>
        ))}
      </ul>
    );

  if ("steps" in block)
    return (
      <ol className="space-y-3">
        {block.steps.map((item, i) => (
          <li key={i} className="flex gap-3">
            <span className="brand-gradient mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-display text-sm font-semibold text-white">
              {i + 1}
            </span>
            <span className="pt-0.5 text-[1.05rem] leading-relaxed text-ink/85"><Rich text={item} /></span>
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
            <span className="text-[0.95rem] leading-relaxed text-ink/80"><Rich text={c.desc} /></span>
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
                <div key={i} className="text-[#7c7f99] italic">{line.cmd}</div>
              ) : (
                <div key={i} className="text-[#f1f1f7]">
                  <span className="mr-2 select-none text-[#6fc3d1]">$</span>
                  {line.cmd}
                </div>
              )
            ) : (
              <div key={i} className="whitespace-pre text-[#a3a6bf]">{line.out}</div>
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
            <div key={i} className={CONFLICT_MARK.test(line) ? "font-semibold text-[#febc2e]" : "text-[#f1f1f7]"}>
              {line || " "}
            </div>
          ))}
        </pre>
      </Panel>
    );

  if ("compare" in block)
    return (
      <div className={`grid gap-4 ${block.compare.length === 3 ? "lg:grid-cols-3" : "sm:grid-cols-2"}`}>
        {block.compare.map((col) => (
          <div key={col.title} className="rounded-2xl border border-black/8 bg-white p-5 shadow-sm">
            <p className="flex items-center gap-2 font-display text-base font-semibold text-ink">
              <span
                className={`h-2.5 w-2.5 rounded-full ${
                  col.tone === "ok" ? "bg-green" : col.tone === "warn" ? "bg-amber" : "bg-teal"
                }`}
              />
              {col.title}
            </p>
            <ul className="mt-3 space-y-2 text-[0.95rem] leading-relaxed text-ink/80">
              {col.items.map((item, i) => (
                <li key={i} className="flex gap-2">
                  <span className="text-teal" aria-hidden="true">·</span>
                  <span><Rich text={item} /></span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    );

  if ("timeline" in block)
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

  if ("cards" in block)
    return (
      <div className={`grid gap-4 sm:grid-cols-2 ${block.cards.length === 3 ? "lg:grid-cols-3" : ""}`}>
        {block.cards.map((card) => (
          <div key={card.title} className="rounded-2xl border border-black/8 bg-white p-5 shadow-sm">
            <p className="font-display text-base font-semibold text-ink">{card.title}</p>
            <p className="mt-2 text-[0.95rem] leading-relaxed text-ink/80"><Rich text={card.text} /></p>
          </div>
        ))}
      </div>
    );

  if ("callout" in block) {
    const warn = block.tone === "warn";
    return (
      <div
        className={`flex gap-3 rounded-2xl border px-5 py-4 ${
          warn ? "border-amber-500/30 bg-amber-500/[0.08]" : "border-teal/25 bg-teal/[0.06]"
        }`}
      >
        <span
          className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
            warn ? "bg-amber-500/20 text-amber-700" : "bg-teal/15 text-teal-dark"
          }`}
          aria-hidden="true"
        >
          {warn ? "!" : "i"}
        </span>
        <p className="text-[0.98rem] leading-relaxed text-ink/85"><Rich text={block.callout} /></p>
      </div>
    );
  }

  if ("download" in block) return <Download file={block.download} />;
  if ("diagram" in block) return <Diagram name={block.diagram} />;
  if ("shot" in block) return <ShotFigure shot={block.shot} />;
  if ("shots" in block) return <ShotTabs shots={block.shots} />;
  if ("goals" in block) return <Goals items={block.goals} />;
  if ("takeaways" in block) return <Takeaways items={block.takeaways} />;
  if ("reveal" in block) return <Reveal q={block.reveal.q} a={block.reveal.a} />;
  if ("try" in block) return <TryIt exercise={block.try} />;
  return null;
}
