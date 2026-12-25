import type { ReactNode } from "react";

// Drawn headers of the course cards: each course shows its own subject.
// Their colours (--art-*, in index.css) follow the theme: the page's own
// background in the light one, near black in the dark one.

function GitArt() {
  const dot = (x: number, y: number, fill: string) => <circle key={`${x}-${y}`} cx={x} cy={y} r="7" fill={fill} stroke="var(--art-bg)" strokeWidth="3" />;
  return (
    <svg viewBox="0 0 440 150" className="h-full w-full overflow-visible" aria-hidden="true">
      <g fill="none" strokeWidth="3" strokeLinecap="round">
        <path d="M-400 96H840" stroke="var(--art-teal)" />
        <path d="M70 96c26 0 26-50 54-50h96c28 0 28 50 56 50" stroke="var(--art-orange)" />
        <path d="M222 96c22 0 22 34 46 34h62c24 0 24-34 48-34" stroke="var(--art-sand)" />
      </g>
      {[24, 70, 148, 222, 276, 378].map((x) => dot(x, 96, "var(--art-teal)"))}
      {[134, 208].map((x) => dot(x, 46, "var(--art-orange)"))}
      {[286, 326].map((x) => dot(x, 130, "var(--art-sand)"))}
      <g fontFamily="ui-monospace, monospace" fontSize="12" fontWeight="600">
        <rect x="112" y="13" width="118" height="21" rx="6" fill="var(--art-orange)" fillOpacity=".18" />
        <text x="171" y="28" textAnchor="middle" fill="var(--art-orange-ink)">feature/login</text>
        <rect x="355" y="60" width="46" height="21" rx="6" fill="var(--art-teal)" fillOpacity=".18" />
        <text x="378" y="75" textAnchor="middle" fill="var(--art-teal-ink)">main</text>
      </g>
    </svg>
  );
}

// A terminal as it really looks: title bar, coloured prompt, a command and its
// output. Long commands wrap at the edge, as in a real terminal.
function Prompt() {
  return (
    <>
      <b className="font-semibold text-[var(--art-prompt)]">ada@lampas</b>
      <span className="text-[var(--art-text)]">:</span>
      <b className="font-semibold text-[var(--art-path)]">~</b>
      <span className="text-[var(--art-text)]">$ </span>
    </>
  );
}

function LinuxArt() {
  return (
    <div className="flex h-full flex-col" aria-hidden="true">
      <div className="relative flex h-5 shrink-0 items-center justify-center bg-[var(--art-bar)] text-[0.7rem] font-medium text-[var(--art-soft)]">
        ada@lampas: ~
        <span className="absolute right-3 flex gap-1.5">
          <i className="h-2.5 w-2.5 rounded-full bg-[var(--art-btn)]" />
          <i className="h-2.5 w-2.5 rounded-full bg-[var(--art-btn)]" />
          <i className="h-2.5 w-2.5 rounded-full bg-[#e95420]" />
        </span>
      </div>
      <pre className="flex-1 overflow-hidden px-4 pt-1.5 font-mono text-[11px] leading-[1.5] break-all whitespace-pre-wrap text-[var(--art-text)] xl:text-[12.5px]">
        <Prompt />
        {"tail -n +2 ventes.csv | cut -d, -f2 | sort | uniq -c\n     96 Lyon\n    128 Paris\n"}
        <Prompt />
        <span className="inline-block h-[1.15em] w-[0.6em] bg-[var(--art-text)] align-text-bottom" />
      </pre>
    </div>
  );
}

// The Power BI formula bar with a measure from the course, on one line, and the
// visual it feeds. The figures are those of the course file (margin by quarter).
const MARGIN = [5.7, 10, 7, 10.7, 7.2, 10.6, 8.7, 8.2];

// One background, as on the other cards: a lighter band for the formula,
// then space and a hairline between the figure and the chart, no boxes.
function PowerBiArt() {
  return (
    <div className="flex h-full flex-col" aria-hidden="true">
      <div className="flex shrink-0 items-center gap-3 bg-[var(--art-band)] px-4">
        <svg viewBox="0 0 34 12" className="hidden h-3 w-[2.1rem] shrink-0 lg:block" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 2l8 8M10 2l-8 8" stroke="var(--art-x)" />
          <path d="M21 6.5l3.5 3.5L32 2" stroke="var(--art-ok)" />
        </svg>
        <pre className="min-w-0 flex-1 overflow-hidden py-1.5 font-mono text-[11px] leading-[1.45] text-[var(--art-text)] lg:text-[12.5px]">
          Marge = <span className="text-[var(--art-fn)]">DIVIDE</span>(<span className="text-[var(--art-ref)]">[Profit total]</span>, <span className="text-[var(--art-ref)]">[Total ventes]</span>)
        </pre>
      </div>
      <div className="flex min-h-0 flex-1 px-4 py-2.5">
        <div className="flex shrink-0 flex-col justify-center pr-5 sm:pr-7">
          <span className="text-[1.35rem] leading-tight font-semibold text-[var(--art-strong)] sm:text-[1.6rem]">9,1 %</span>
          <span className="text-[0.7rem] text-[var(--art-soft)]">Marge</span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col border-l border-[var(--art-line)] pl-5 sm:pl-7">
          <span className="text-[0.7rem] leading-tight text-[var(--art-soft)]">Marge par trimestre</span>
          <div className="mt-1.5 flex min-h-0 flex-1 items-end gap-2">
            {MARGIN.map((v, i) => (
              <span key={i} className="flex-1 rounded-t-[3px] bg-[var(--art-chart)]" style={{ height: `${(v / 10.7) * 100}%` }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const ART: Record<string, () => ReactNode> = { git: GitArt, linux: LinuxArt, "power-bi": PowerBiArt };

export default function CourseArt({ slug }: { slug: string }) {
  return <div className="course-art h-28 overflow-hidden border-b border-[var(--art-line)] bg-[var(--art-bg)]">{ART[slug]?.()}</div>;
}
