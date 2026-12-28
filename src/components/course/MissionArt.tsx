import type { ReactNode } from "react";

// Drawing beside the mission of a lab ("art" in the lab), in a 240 x 170 box.
// No word in it: nothing to translate.

const ART: Record<string, ReactNode> = {
  // The profit of each aisle: one of them loses money.
  losing: (
    <>
      <rect x="10" y="12" width="200" height="140" rx="12" className="fill-white stroke-ink/20" strokeWidth="1.6" />
      <path d="M26 30h64" className="stroke-ink/60" strokeWidth="5" strokeLinecap="round" />
      <path d="M26 42h38" className="stroke-ink/20" strokeWidth="4" strokeLinecap="round" />
      {[52, 44, 35, 27, 18].map((h, i) => <rect key={h} x={30 + i * 26} y={104 - h} width="17" height={h} rx="2.500" className="fill-teal" />)}
      <rect x="160" y="105" width="17" height="30" rx="2.500" className="fill-danger-ink" />
      <path d="M24 104.500h172" className="stroke-ink/40" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="169" cy="116" r="31" className="fill-brown/10 stroke-brown" strokeWidth="4.500" />
      <path d="m192 139 21 21" className="stroke-brown" strokeWidth="8" strokeLinecap="round" />
    </>
  ),
  // A page made on a branch, then merged: the project never stops working.
  release: (
    <>
      <rect x="10" y="12" width="204" height="146" rx="12" className="fill-white stroke-ink/20" strokeWidth="1.6" />
      <path d="M34 112h138" className="stroke-teal/45" strokeWidth="4" strokeLinecap="round" />
      <path d="M62 112c20 0 16-56 36-56h34c20 0 16 56 36 56" className="stroke-brown/60" strokeWidth="4" fill="none" strokeLinecap="round" />
      {[34, 62, 115].map((x) => <circle key={x} cx={x} cy="112" r="9" className="fill-teal stroke-white" strokeWidth="2.500" />)}
      {[100, 130].map((x) => <circle key={x} cx={x} cy="56" r="9" className="fill-brown stroke-white" strokeWidth="2.500" />)}
      <path d="M103 22h24a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4h-24a4 4 0 0 1-4-4V26a4 4 0 0 1 4-4Z" className="fill-brown/12" />
      <path d="M106 31h18" className="stroke-brown" strokeWidth="3.500" strokeLinecap="round" />
      <circle cx="172" cy="112" r="19" className="fill-green stroke-white" strokeWidth="3.500" />
      <path d="m163.500 112.500 6 6 11.500-12.500" stroke="#ffffff" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </>
  ),
  // One command in the terminal, and the files are in the archive.
  backup: (
    <>
      <rect x="10" y="12" width="172" height="112" rx="12" className="fill-white stroke-ink/20" strokeWidth="1.6" />
      <path d="M10 34h172" className="stroke-ink/15" strokeWidth="1.6" />
      {[24, 34, 44].map((x, i) => <circle key={x} cx={x} cy="23" r="3.200" className={["fill-danger-ink/70", "fill-amber", "fill-green"][i]} />)}
      <path d="m26 50 9 8-9 8" className="stroke-teal" strokeWidth="4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M44 66h42" className="stroke-ink/60" strokeWidth="4.500" strokeLinecap="round" />
      <path d="M26 84h50M26 98h34" className="stroke-ink/18" strokeWidth="4" strokeLinecap="round" />
      {[[122, 46], [146, 54]].map(([x, y]) => (
        <g key={x}>
          <path d={`M${x} ${y}h16l8 8v30h-24Z`} className="fill-white stroke-teal" strokeWidth="2.200" strokeLinejoin="round" />
          <path d={`M${x + 5} ${y + 15}h13M${x + 5} ${y + 22}h9`} className="stroke-teal/50" strokeWidth="2.200" strokeLinecap="round" />
        </g>
      ))}
      <rect x="112" y="98" width="88" height="58" rx="6" className="fill-white" />
      <rect x="112" y="98" width="88" height="58" rx="6" className="fill-brown/15 stroke-brown" strokeWidth="3" />
      <rect x="106" y="86" width="100" height="18" rx="5" className="fill-brown" />
      <path d="M145 120h22" className="stroke-brown" strokeWidth="5" strokeLinecap="round" />
    </>
  ),
};

export default function MissionArt({ name }: { name: string }) {
  return <svg viewBox="0 0 224 170" className="mx-auto block h-auto w-full max-w-48 sm:max-w-60" aria-hidden="true">{ART[name]}</svg>;
}
