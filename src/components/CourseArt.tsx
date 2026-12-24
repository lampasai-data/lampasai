import type { ReactNode } from "react";

// Drawn headers of the course cards: each course shows its own subject.
// Fixed colours, so they look the same in both themes.

function GitArt() {
  const dot = (x: number, y: number, fill: string) => <circle key={`${x}-${y}`} cx={x} cy={y} r="7" fill={fill} stroke="#151624" strokeWidth="3" />;
  return (
    <svg viewBox="0 0 440 150" className="h-full w-full overflow-visible" aria-hidden="true">
      <g fill="none" strokeWidth="3" strokeLinecap="round">
        <path d="M-400 96H840" stroke="#6fc3d1" />
        <path d="M70 96c26 0 26-50 54-50h96c28 0 28 50 56 50" stroke="#f0653a" />
        <path d="M222 96c22 0 22 34 46 34h62c24 0 24-34 48-34" stroke="#d9a066" />
      </g>
      {[24, 70, 148, 222, 276, 378].map((x) => dot(x, 96, "#6fc3d1"))}
      {[134, 208].map((x) => dot(x, 46, "#f0653a"))}
      {[286, 326].map((x) => dot(x, 130, "#d9a066"))}
      <g fontFamily="ui-monospace, monospace" fontSize="12" fontWeight="600">
        <rect x="112" y="13" width="118" height="21" rx="6" fill="#f0653a" fillOpacity=".18" />
        <text x="171" y="28" textAnchor="middle" fill="#ff9a78">feature/login</text>
        <rect x="355" y="60" width="46" height="21" rx="6" fill="#6fc3d1" fillOpacity=".18" />
        <text x="378" y="75" textAnchor="middle" fill="#9adbe6">main</text>
      </g>
    </svg>
  );
}

// A terminal as it really looks: title bar, coloured prompt, a command and its
// output. Long commands wrap at the edge, as in a real terminal.
function Prompt() {
  return (
    <>
      <b className="font-semibold text-[#8ae234]">ada@lampas</b>
      <span className="text-[#eeeeec]">:</span>
      <b className="font-semibold text-[#7aa6da]">~</b>
      <span className="text-[#eeeeec]">$ </span>
    </>
  );
}

function LinuxArt() {
  return (
    <div className="flex h-full flex-col" aria-hidden="true">
      <div className="relative flex h-5 shrink-0 items-center justify-center bg-[#2b2c3d] text-[0.7rem] font-medium text-[#b9bbd0]">
        ada@lampas: ~
        <span className="absolute right-3 flex gap-1.5">
          <i className="h-2.5 w-2.5 rounded-full bg-[#565873]" />
          <i className="h-2.5 w-2.5 rounded-full bg-[#565873]" />
          <i className="h-2.5 w-2.5 rounded-full bg-[#e95420]" />
        </span>
      </div>
      <pre className="flex-1 overflow-hidden px-4 pt-1.5 font-mono text-[11px] leading-[1.5] break-all whitespace-pre-wrap text-[#d3d7cf] xl:text-[12.5px]">
        <Prompt />
        {"tail -n +2 ventes.csv | cut -d, -f2 | sort | uniq -c\n     96 Lyon\n    128 Paris\n"}
        <Prompt />
        <span className="inline-block h-[1.15em] w-[0.6em] bg-[#d3d7cf] align-text-bottom" />
      </pre>
    </div>
  );
}

// The Power BI formula bar with a measure from the course, on one line, and the
// visual it feeds. The figures are those of the course file (margin by quarter).
const MARGIN = [5.7, 10, 7, 10.7, 7.2, 10.6, 8.7, 8.2];

// One dark background, as on the other cards: a lighter band for the formula,
// then space and a hairline between the figure and the chart, no boxes.
function PowerBiArt() {
  return (
    <div className="flex h-full flex-col" aria-hidden="true">
      <div className="flex shrink-0 items-center gap-3 bg-[#232538] px-4">
        <svg viewBox="0 0 34 12" className="hidden h-3 w-[2.1rem] shrink-0 lg:block" fill="none" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 2l8 8M10 2l-8 8" stroke="#8d8fa8" />
          <path d="M21 6.5l3.5 3.5L32 2" stroke="#5fcf80" />
        </svg>
        <pre className="min-w-0 flex-1 overflow-hidden py-1.5 font-mono text-[11px] leading-[1.45] text-[#e6e7f0] lg:text-[12.5px]">
          Marge = <span className="text-[#6cb6ff]">DIVIDE</span>(<span className="text-[#cfa8ff]">[Profit total]</span>, <span className="text-[#cfa8ff]">[Total ventes]</span>)
        </pre>
      </div>
      <div className="flex min-h-0 flex-1 px-4 py-2.5">
        <div className="flex shrink-0 flex-col justify-center pr-5 sm:pr-7">
          <span className="text-[1.35rem] leading-tight font-semibold text-[#ffffff] sm:text-[1.6rem]">9,1 %</span>
          <span className="text-[0.7rem] text-[#b9bbd0]">Marge</span>
        </div>
        <div className="flex min-w-0 flex-1 flex-col border-l border-[#ffffff]/10 pl-5 sm:pl-7">
          <span className="text-[0.7rem] leading-tight text-[#b9bbd0]">Marge par trimestre</span>
          <div className="mt-1.5 flex min-h-0 flex-1 items-end gap-2">
            {MARGIN.map((v, i) => (
              <span key={i} className="flex-1 rounded-t-[3px] bg-[#2f9bff]" style={{ height: `${(v / 10.7) * 100}%` }} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const ART: Record<string, () => ReactNode> = { git: GitArt, linux: LinuxArt, "power-bi": PowerBiArt };

export default function CourseArt({ slug }: { slug: string }) {
  return <div className="h-28 overflow-hidden bg-[#151624]">{ART[slug]?.()}</div>;
}
