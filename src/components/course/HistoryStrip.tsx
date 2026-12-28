/** @jsxImportSource ../../lib/words */
import type { ReactNode } from "react";
import { smoothPath } from "./smooth";
import { Rich } from "./SlideBlocks";

// Dates side by side along a line, each with a small drawing of what appeared
// that year. On a phone the strip is swiped.

const paper = "#eadfcb";
const ink = "stroke-ink/70";

const ART: Record<string, ReactNode> = {
  // The Ishango bone and its groups of notches.
  ishango: (
    <g transform="rotate(-9 80 45)">
      <path d="M22 37c-6-7 4-13 9-6 34 3 64 3 98 0 6-6 15 0 9 7 6 8-3 15-9 8-34-3-64-3-98 0-6 6-15-1-9-9Z" fill={paper} className={ink} strokeWidth="1.4" />
      {[46, 51, 56, 68, 73, 78, 83, 88, 100, 105, 110, 115].map((x) => <path key={x} d={`M${x} 34v10`} className="stroke-brown" strokeWidth="1.6" strokeLinecap="round" />)}
    </g>
  ),
  // Two curves and the gap between them, as in Playfair's trade charts.
  playfair: (
    <g>
      <path d={`${smoothPath([[20, 62], [50, 56], [80, 50], [110, 34], [142, 16]])}L142 44${smoothPath([[142, 44], [110, 48], [80, 50]]).replace("M", "L")}Z`} className="fill-teal/20" />
      {[16, 32, 48, 64].map((y) => <path key={y} d={`M18 ${y}H142`} className="stroke-ink/10" />)}
      <path d="M18 10V74H146" fill="none" className="stroke-ink/50" strokeWidth="1.4" strokeLinecap="round" />
      <path d={smoothPath([[20, 62], [50, 56], [80, 50], [110, 34], [142, 16]])} fill="none" className="stroke-teal" strokeWidth="2.2" strokeLinecap="round" />
      <path d={smoothPath([[20, 48], [50, 52], [80, 50], [110, 48], [142, 44]])} fill="none" className="stroke-brown" strokeWidth="2.2" strokeLinecap="round" />
    </g>
  ),
  // Streets, one bar per death, and the pump they gather around.
  snow: (
    <g>
      {["M14 30 146 14", "M14 66 146 50", "M52 8 64 82", "M108 6 120 80"].map((d) => <path key={d} d={d} className="stroke-ink/15" strokeWidth="7" strokeLinecap="round" />)}
      {([[72, 44, 5], [80, 43, 7], [88, 42, 6], [98, 41, 3], [72, 66, 4], [82, 65, 3], [34, 44, 2], [132, 34, 2], [40, 71, 1]] as const).map(([x, y, n]) =>
        Array.from({ length: n }, (_, i) => <path key={`${x}-${y}-${i}`} d={`M${x} ${y - i * 3.2}h5.5`} className="stroke-ink/80" strokeWidth="1.9" />)
      )}
      <circle cx="90" cy="55" r="9" className="fill-brown/25" />
      <circle cx="90" cy="55" r="4" className="fill-brown" />
    </g>
  ),
  // The army melts on the way out, and more on the way back.
  minard: (
    <g>
      <path d="M12 16 58 22 104 26 146 30V37L104 38 58 42 12 46Z" fill="#d9b98c" />
      <path d="M146 37 118 52 80 58 44 64 14 68V70.5L44 68 80 63.5 118 59 146 43Z" className="fill-ink/80" />
      <circle cx="146" cy="36" r="3.4" className="fill-brown" />
    </g>
  ),
  // History kept in a closed box.
  closed: (
    <g>
      <rect x="44" y="28" width="72" height="48" rx="6" className="fill-white stroke-ink/50" strokeWidth="1.8" />
      <path d="M44 42H116" className="stroke-ink/25" strokeWidth="1.6" />
      <path d="M69 28v-6a11 11 0 0 1 22 0v6" fill="none" className="stroke-brown" strokeWidth="3.4" />
      <circle cx="80" cy="56" r="5" className="fill-brown" />
      <path d="M80 57v9" className="stroke-brown" strokeWidth="3.4" strokeLinecap="round" />
    </g>
  ),
  // Commits, and a branch that comes back.
  commits: (
    <g>
      <path d="M20 58h120M42 58c14 0 14-32 30-32h16c16 0 16 32 30 32" fill="none" className="stroke-ink/30" strokeWidth="2.4" />
      {[20, 42, 80, 118, 140].map((x) => <circle key={x} cx={x} cy="58" r="7" className="fill-teal" />)}
      {[72, 90].map((x) => <circle key={x} cx={x} cy="26" r="7" className="fill-brown" />)}
    </g>
  ),
  // One repository online, everyone around it.
  hosting: (
    <g>
      <path d="M60 46h42a13 13 0 0 0 1.500-26 20 20 0 0 0-38-2.500A15 15 0 0 0 60 46Z" className="fill-teal/20 stroke-teal" strokeWidth="2" strokeLinejoin="round" />
      <path d="M68 33h26" className="stroke-teal" strokeWidth="2.2" />
      {[68, 81, 94].map((x) => <circle key={x} cx={x} cy="33" r="4" className="fill-teal" />)}
      {[34, 80, 126].map((x) => (
        <g key={x}>
          <path d={`M${80 + (x - 80) * 0.35} 49 ${80 + (x - 80) * 0.82} 60`} className="stroke-ink/30" strokeWidth="1.6" strokeDasharray="3 3" />
          <rect x={x - 12} y="63" width="24" height="15" rx="2.5" className="fill-white stroke-ink/50" strokeWidth="1.6" />
          <path d={`M${x - 16} 82h32`} className="stroke-ink/50" strokeWidth="2.4" strokeLinecap="round" />
        </g>
      ))}
    </g>
  ),
  // 94 developers out of 100.
  most: (
    <g>
      {Array.from({ length: 50 }, (_, i) => <circle key={i} cx={24.5 + (i % 10) * 12.3} cy={18 + Math.floor(i / 10) * 13.5} r="4.4" className={i < 47 ? "fill-teal" : "fill-ink/15"} />)}
    </g>
  ),
  // A report page: figures, bars and a curve.
  dashboard: (
    <g>
      <rect x="16" y="8" width="128" height="74" rx="6" className="fill-white stroke-ink/40" strokeWidth="1.4" />
      <path d="M16 20H144" className="stroke-ink/20" />
      {[22, 28, 34].map((x) => <circle key={x} cx={x} cy="14" r="1.7" className="fill-ink/30" />)}
      {[24, 65, 106].map((x, i) => <rect key={x} x={x} y="26" width="31" height="13" rx="3" className={i === 1 ? "fill-brown/25" : "fill-teal/20"} />)}
      {[10, 17, 13, 24, 28].map((h, i) => <rect key={i} x={26 + i * 10} y={75 - h} width="6.5" height={h} rx="1.5" className="fill-teal" />)}
      <path d={smoothPath([[86, 71], [98, 64], [110, 66], [122, 54], [135, 48]])} fill="none" className="stroke-brown" strokeWidth="2" strokeLinecap="round" />
      <circle cx="135" cy="48" r="2.6" className="fill-brown" />
    </g>
  ),
};

export default function HistoryStrip({ items }: { items: { when: string; text: string; art?: string }[] }) {
  return (
    <div className="@container">
      <ol
        data-no-zone
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
        className="course-scroll -mx-4 flex gap-3.5 snap-x snap-mandatory scroll-px-4 overflow-x-auto px-4 pb-3 @min-[760px]:mx-0 @min-[760px]:grid @min-[760px]:overflow-visible @min-[760px]:px-0 @min-[760px]:pb-0"
      >
        {items.map((t, i) => (
          <li key={t.when} className="flex w-[70%] shrink-0 snap-start flex-col @min-[480px]:w-[42%] @min-[760px]:w-auto">
            <div className="rounded-2xl border border-black/8 bg-white p-3 shadow-sm">
              <svg viewBox="0 0 160 90" className="block h-auto w-full" aria-hidden="true">{t.art && ART[t.art]}</svg>
            </div>
            {/* The line, broken after the bone: thousands of years are skipped. */}
            <div className="relative mt-4 flex h-4 items-center" aria-hidden="true">
              {i < items.length - 1 && <span className={`absolute top-1/2 left-2 -right-3.5 -translate-y-1/2 border-t-2 ${t.art === "ishango" ? "border-dashed border-teal/50" : "border-teal/30"}`} />}
              <span className="relative h-3.5 w-3.5 rounded-full border-[3px] border-teal bg-white" />
            </div>
            <p className="mt-2 font-display text-[1.05rem] font-semibold leading-snug text-teal-dark">{t.when}</p>
            <p className="mt-1 text-sm leading-relaxed text-ink/80"><Rich text={t.text} /></p>
          </li>
        ))}
      </ol>
    </div>
  );
}
