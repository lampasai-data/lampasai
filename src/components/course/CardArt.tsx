import type { ReactNode } from "react";

// Drawings above the title of a card ("art" in the lesson), in a 160 x 80 box.
// No word in them: nothing to translate.

const line = { fill: "none", strokeWidth: 2.4, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const Commit = ({ x, y, cls = "fill-teal" }: { x: number; y: number; cls?: string }) => <circle cx={x} cy={y} r="7.5" className={cls} />;
const Page = ({ x, y, lines = 3 }: { x: number; y: number; lines?: number }) => (
  <g>
    <path d={`M${x} ${y}h22l10 10v34a3 3 0 0 1-3 3h-29a3 3 0 0 1-3-3v-41a3 3 0 0 1 3-3Z`} className="fill-white stroke-ink/45" strokeWidth="1.8" strokeLinejoin="round" />
    {Array.from({ length: lines }, (_, i) => <path key={i} d={`M${x + 5} ${y + 18 + i * 8}h${i === lines - 1 ? 12 : 19}`} className="stroke-ink/25" strokeWidth="2.2" strokeLinecap="round" />)}
  </g>
);
const Tick = ({ x, y }: { x: number; y: number }) => (
  <g>
    <circle cx={x} cy={y} r="10" className="fill-green" />
    <path d={`m${x - 4.6} ${y + 0.4} 3.2 3.2 6-6.6`} {...line} stroke="#ffffff" />
  </g>
);

const Bars = ({ x, y }: { x: number; y: number }) => (
  <g>{[14, 26, 19].map((h, i) => <rect key={i} x={x + i * 12} y={y - h} width="8" height={h} rx="1.5" className="fill-teal" />)}</g>
);
/** Two small tables: a teal dot per row, a line per match. */
const Links = ({ left, right, links }: { left: number[]; right: number[]; links: [number, number][] }) => {
  const y = (row: number) => 18 + row * 22;
  return (
    <>
      {links.map(([a, b]) => <path key={`${a}${b}`} d={`M56 ${y(a)}C76 ${y(a)} 84 ${y(b)} 104 ${y(b)}`} className="stroke-brown/70" strokeWidth="2.2" fill="none" />)}
      {left.map((row) => <g key={row}><rect x="22" y={y(row) - 8} width="34" height="16" rx="4" className="fill-white stroke-ink/40" strokeWidth="1.8" /><circle cx="46" cy={y(row)} r="4.5" className="fill-teal" /></g>)}
      {right.map((row) => <g key={row}><rect x="104" y={y(row) - 8} width="34" height="16" rx="4" className="fill-white stroke-ink/40" strokeWidth="1.8" /><circle cx="114" cy={y(row)} r="4.5" className="fill-teal" /></g>)}
    </>
  );
};

const ART: Record<string, ReactNode> = {
  // The whole history on the machine, and no network needed.
  local: (
    <>
      <rect x="44" y="10" width="72" height="46" rx="5" className="fill-white stroke-ink/50" strokeWidth="2" />
      <path d="M34 64h92" className="stroke-ink/50" strokeWidth="4" strokeLinecap="round" />
      <path d="M60 33h40" className="stroke-teal/50" strokeWidth="2.4" />
      {[60, 80, 100].map((x) => <Commit key={x} x={x} y={33} />)}
    </>
  ),
  // A version and its fingerprint.
  hash: (
    <>
      <Page x={26} y={16} />
      <path d="M68 40h18m-5-5 5 5-5 5" {...line} className="stroke-teal" />
      {[3, 6, 2, 4, 7, 2, 5, 3].map((w, i, a) => <rect key={i} x={98 + a.slice(0, i).reduce((s, v) => s + v + 1.8, 0)} y="20" width={w * 0.85} height="40" className="fill-ink/75" />)}
    </>
  ),
  // Going back adds a version, it erases none.
  keep: (
    <>
      <path d="M30 50h74" className="stroke-teal/50" strokeWidth="2.6" />
      <path d="M104 50h26" className="stroke-brown/60" strokeWidth="2.6" />
      {[30, 55, 80, 105].map((x) => <Commit key={x} x={x} y={50} />)}
      <Commit x={130} y={50} cls="fill-brown" />
      <path d="M130 36C122 14 66 14 57 34m-1.5-8.5 1.5 8.5 8-3" {...line} className="stroke-brown" />
    </>
  ),
  // One change per commit, instead of a big bundle.
  atomic: (
    <>
      <path d="M34 40h92" className="stroke-ink/20" strokeWidth="2.6" />
      {[["fill-teal", 34], ["fill-brown", 80], ["fill-amber", 126]].map(([cls, x]) => (
        <g key={x}>
          <circle cx={x} cy="40" r="17" className="fill-white stroke-ink/30" strokeWidth="1.8" />
          <rect x={Number(x) - 6.5} y="33.5" width="13" height="13" rx="3" className={String(cls)} />
        </g>
      ))}
    </>
  ),
  message: (
    <>
      <path d="M36 14h88a7 7 0 0 1 7 7v28a7 7 0 0 1-7 7H64L50 68V56H36a7 7 0 0 1-7-7V21a7 7 0 0 1 7-7Z" className="fill-white stroke-ink/40" strokeWidth="1.8" strokeLinejoin="round" />
      <path d="M44 29h60M44 41h38" className="stroke-teal/60" strokeWidth="3.4" strokeLinecap="round" />
      <Tick x={122} y={54} />
    </>
  ),
  branches: (
    <>
      <path d="M24 56h112M44 56c14 0 12-34 28-34h18c16 0 14 34 28 34" {...line} className="stroke-ink/25" />
      {[24, 44, 118, 136].map((x) => <Commit key={x} x={x} y={56} />)}
      {[72, 91].map((x) => <Commit key={x} x={x} y={22} cls="fill-brown" />)}
    </>
  ),
  // Files kept out of the history.
  ignore: (
    <>
      <Page x={28} y={16} />
      <g className="opacity-40"><Page x={94} y={16} /></g>
      <circle cx="124" cy="56" r="11" className="fill-white stroke-danger-ink" strokeWidth="2.6" />
      <path d="m116.5 63.5 15-15" className="stroke-danger-ink" strokeWidth="2.6" />
      <Tick x={60} y={56} />
    </>
  ),
  // Source code anyone can read.
  open: (
    <>
      <rect x="34" y="10" width="92" height="58" rx="6" className="fill-white stroke-ink/40" strokeWidth="1.8" />
      <path d="M34 23h92" className="stroke-ink/25" strokeWidth="1.6" />
      {[41, 48, 55].map((x) => <circle key={x} cx={x} cy="16.5" r="2" className="fill-ink/30" />)}
      <path d="m66 36-9 9 9 9m28-18 9 9-9 9m-10-22-8 26" {...line} className="stroke-teal" />
    </>
  ),
  shield: (
    <>
      <path d="M80 6 108 16v20c0 18-12 30-28 37-16-7-28-19-28-37V16Z" className="fill-teal/15 stroke-teal" strokeWidth="2.2" strokeLinejoin="round" />
      <path d="m68 38 8.5 8.500L93 30" {...line} strokeWidth="4" className="stroke-teal-dark" />
    </>
  ),
  // Servers behind a cloud.
  servers: (
    <>
      {[10, 33, 56].map((y) => (
        <g key={y}>
          <rect x="30" y={y} width="56" height="18" rx="4" className="fill-white stroke-ink/45" strokeWidth="1.8" />
          <circle cx="40" cy={y + 9} r="2.6" className="fill-green" />
          <path d={`M50 ${y + 9}h27`} className="stroke-ink/25" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      ))}
      <path d="M102 58h26a11 11 0 0 0 1.5-21.9 16 16 0 0 0-31-1.600A12 12 0 0 0 102 58Z" className="fill-teal/20 stroke-teal" strokeWidth="2.2" strokeLinejoin="round" />
    </>
  ),

  /* ---------- Power BI ---------- */

  // The program on the machine, then the site.
  desktop: (
    <>
      <rect x="42" y="8" width="76" height="50" rx="5" className="fill-white stroke-ink/50" strokeWidth="2" />
      <path d="M32 67h96" className="stroke-ink/50" strokeWidth="4" strokeLinecap="round" />
      <Bars x={56} y={50} />
      <path d="M96 24h14M96 33h14M96 42h9" className="stroke-ink/25" strokeWidth="2.6" strokeLinecap="round" />
    </>
  ),
  service: (
    <>
      <path d="M52 66h58a17 17 0 0 0 2-33.900A25 25 0 0 0 64.500 27 19.800 19.800 0 0 0 52 66Z" className="fill-teal/15 stroke-teal" strokeWidth="2.4" strokeLinejoin="round" />
      <Bars x={66} y={59} />
    </>
  ),
  // Three ways to filter.
  slicer: (
    <>
      <rect x="40" y="6" width="80" height="68" rx="6" className="fill-white stroke-ink/40" strokeWidth="1.8" />
      {[14, 33, 52].map((y, i) => (
        <g key={y}>
          <rect x="50" y={y} width="13" height="13" rx="3" className={i === 1 ? "fill-teal stroke-teal" : "fill-white stroke-ink/40"} strokeWidth="1.8" />
          {i === 1 && <path d="m53 39.500 2.800 2.800 4.700-5.300" {...line} stroke="#ffffff" />}
          <path d={`M71 ${y + 6.500}h${[34, 26, 38][i]}`} className={i === 1 ? "stroke-teal" : "stroke-ink/25"} strokeWidth="3" strokeLinecap="round" />
        </g>
      ))}
    </>
  ),
  filterpane: (
    <>
      <rect x="26" y="8" width="108" height="64" rx="6" className="fill-white stroke-ink/40" strokeWidth="1.8" />
      <Bars x={40} y={60} />
      <path d="M94 8h34a6 6 0 0 1 6 6v52a6 6 0 0 1-6 6H94Z" className="fill-teal/20 stroke-teal" strokeWidth="1.8" />
      <path d="M103 18h22l-8.500 9.500V37l-5-3v-6.500Z" className="fill-teal" />
      <path d="M102 48h24M102 57h24" className="stroke-teal/60" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  click: (
    <>
      {[[20, 24], [32, 40], [44, 16]].map(([y, w], i) => <rect key={y} x="28" y={y - 6} width={w * 1.300} height="9" rx="2" className={i === 1 ? "fill-teal" : "fill-teal/30"} />)}
      <path d="M100 58V38M114 58V24M128 58V46" className="stroke-teal/30" strokeWidth="9" />
      <path d="M100 58V48M114 58V36M128 58V52" className="stroke-teal" strokeWidth="9" />
      <path d="m66 34 17 15.500-8.500 1 4.500 9-5 2.500-4.500-9.200-6 5.700Z" className="fill-brown stroke-white" strokeWidth="1.800" strokeLinejoin="round" />
    </>
  ),
  // Rows of two tables and the links between them.
  onemany: <Links left={[1]} right={[0, 1, 2]} links={[[1, 0], [1, 1], [1, 2]]} />,
  oneone: <Links left={[0, 1, 2]} right={[0, 1, 2]} links={[[0, 0], [1, 1], [2, 2]]} />,
  manymany: <Links left={[0, 1, 2]} right={[0, 1, 2]} links={[[0, 0], [0, 1], [1, 0], [1, 2], [2, 1], [2, 2]]} />,
  // A calculation picked in a list, and its formula written.
  quick: (
    <>
      <rect x="20" y="14" width="46" height="52" rx="5" className="fill-white stroke-ink/40" strokeWidth="1.8" />
      {[25, 40, 55].map((y, i) => <path key={y} d={`M29 ${y}h28`} className={i === 1 ? "stroke-teal" : "stroke-ink/25"} strokeWidth={i === 1 ? 6 : 3} strokeLinecap="round" />)}
      <path d="M73 40h13m-5-5 5 5-5 5" {...line} className="stroke-teal" />
      <rect x="94" y="22" width="48" height="36" rx="5" className="fill-teal/15 stroke-teal" strokeWidth="1.8" />
      <path d="M102 34h13M102 46h22" className="stroke-teal-dark" strokeWidth="3" strokeLinecap="round" />
      <path d="M121 34h13" className="stroke-brown" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  // Bars, and their running total above them.
  visualcalc: (
    <>
      <path d="M30 70h100" className="stroke-ink/30" strokeWidth="2" strokeLinecap="round" />
      <path d="M44 68V56M68 68V50M92 68V54M116 68V46" className="stroke-teal" strokeWidth="13" />
      <path d="M44 50 68 38 92 27 116 12" {...line} className="stroke-brown" />
      {[[44, 50], [68, 38], [92, 27], [116, 12]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4" className="fill-brown" />)}
    </>
  ),
  // Settings of a chart.
  title: (
    <>
      <rect x="34" y="6" width="92" height="68" rx="6" className="fill-white stroke-ink/40" strokeWidth="1.8" />
      <path d="M45 19h54" className="stroke-brown" strokeWidth="6" strokeLinecap="round" />
      <path d="M52 66V50M70 66V38M88 66V45M106 66V33" className="stroke-teal/45" strokeWidth="10" />
    </>
  ),
  labels: (
    <>
      {[[14, 74], [40, 52], [66, 34]].map(([y, w]) => (
        <g key={y}>
          <rect x="30" y={y - 8} width={w} height="16" rx="2" className="fill-teal/45" />
          <rect x={36 + w} y={y - 6} width="22" height="12" rx="3" className="fill-brown" />
        </g>
      ))}
    </>
  ),
  conditional: (
    <>
      <rect x="34" y="7" width="92" height="66" rx="5" className="fill-white stroke-ink/40" strokeWidth="1.8" />
      {[0, 1, 2].map((r) => [0, 1, 2].map((c) => {
        const cls = r + c * 3 === 1 || r + c * 3 === 8 ? "fill-danger-ink/70" : r + c * 3 === 3 || r + c * 3 === 5 ? "fill-green" : "fill-ink/12";
        return <rect key={`${r}${c}`} x={41 + c * 27} y={14 + r * 19} width="24" height="14" rx="3" className={cls} />;
      }))}
    </>
  ),
  theme: (
    <>
      {["fill-teal", "fill-brown", "fill-amber", "fill-green"].map((cls, i) => <circle key={cls} cx={38 + i * 28} cy="24" r="11" className={cls} />)}
      <path d="M32 70h96" className="stroke-ink/30" strokeWidth="2" strokeLinecap="round" />
      {["stroke-teal", "stroke-brown", "stroke-amber", "stroke-green"].map((cls, i) => <path key={cls} d={`M${38 + i * 28} 69V${[54, 46, 58, 50][i]}`} className={cls} strokeWidth="13" />)}
    </>
  ),
};

export default function CardArt({ name }: { name: string }) {
  return <svg viewBox="0 0 160 80" className="mb-3 block h-20 w-full rounded-xl bg-teal/[0.06] py-1.5" aria-hidden="true">{ART[name]}</svg>;
}
