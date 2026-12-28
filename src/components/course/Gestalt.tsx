/** @jsxImportSource ../../lib/words */
import type { ReactNode } from "react";
import EyeAndReport, { type VisualRule } from "./EyeAndReport";
import { smoothPath } from "./smooth";

// Gestalt principles: what the eye groups on its own, and how a report uses it.

type Principle = "near" | "alike" | "region" | "line" | "closed" | "ground";

/* ---------- What the eye sees (136 x 76) ---------- */

const dot = (x: number, y: number, cls = "fill-teal") => <circle key={`${x}-${y}`} cx={x} cy={y} r="5" className={cls} />;
const grid = (xs: number[], ys: number[], cls?: (i: number) => string) => xs.flatMap((x, i) => ys.map((y) => dot(x, y, cls?.(i))));

const EYE: Record<Principle, ReactNode> = {
  near: grid([20, 36, 52, 84, 100, 116], [22, 38, 54]),
  alike: grid([28, 48, 68, 88, 108], [22, 38, 54], (i) => (i % 2 ? "fill-brown" : "fill-teal")),
  region: (
    <>
      <rect x="16" y="10" width="54" height="56" rx="8" className="fill-teal/15 stroke-teal/50" />
      {grid([32, 54, 86, 108], [24, 38, 52])}
    </>
  ),
  line: [16, 30, 44, 58, 72, 86, 100, 114].map((x, i) => dot(x, 38 + Math.round(18 * Math.sin(i * 0.8)))),
  closed: <circle cx="68" cy="38" r="24" fill="none" strokeWidth="5" strokeDasharray="26 12" className="stroke-teal" />,
  ground: (
    <>
      {[18, 38, 78, 98].map((x, i) => <rect key={x} x={x} y={[38, 30, 34, 42][i]} width="14" height={[28, 36, 32, 24][i]} rx="2" className="fill-ink/15" />)}
      <rect x="58" y="12" width="14" height="54" rx="2" className="fill-teal" />
    </>
  ),
};

/* ---------- The same idea in a report (320 x 180) ---------- */

const title = { fontSize: 12.5, fontWeight: 600, className: "fill-ink" };
const Bars = ({ x, y, h, w = 14, gap = 8, fill = "fill-teal" }: { x: number; y: number; h: number[]; w?: number; gap?: number; fill?: string | ((i: number) => string) }) => (
  <>{h.map((v, i) => <rect key={i} x={x + i * (w + gap)} y={y - v} width={w} height={v} rx="2" className={typeof fill === "string" ? fill : fill(i)} />)}</>
);
const Curve = ({ points, cls = "stroke-teal" }: { points: [number, number][]; cls?: string }) => (
  <path d={smoothPath(points)} fill="none" className={cls} strokeWidth="2.4" strokeLinecap="round" />
);

const Near = () => (
  <>
    <text x="24" y="36" {...title}>Ventes</text>
    <Bars x={24} y={148} h={[46, 62, 54, 78, 92]} />
    <text x="190" y="36" {...title}>Profit</text>
    <Curve points={[[192, 130], [216, 112], [240, 118], [264, 88], [292, 62]]} />
    <path d="M24 148H128M190 148H294" className="stroke-ink/20" />
  </>
);

const Alike = () => (
  <>
    <rect x="24" y="16" width="11" height="11" rx="3" className="fill-teal" /><text x="41" y="26" fontSize="12" className="fill-ink/80">Mobilier</text>
    <rect x="112" y="16" width="11" height="11" rx="3" className="fill-brown" /><text x="129" y="26" fontSize="12" className="fill-ink/80">Fournitures</text>
    {[0, 1, 2].map((i) => (
      <g key={i}>
        <Bars x={24 + i * 42} y={156} h={[[64, 82, 98][i]]} />
        <Bars x={40 + i * 42} y={156} h={[[48, 56, 70][i]]} fill="fill-brown" />
      </g>
    ))}
    <Curve points={[[190, 112], [216, 98], [242, 84], [268, 70], [294, 56]]} />
    <Curve points={[[190, 140], [216, 134], [242, 126], [268, 122], [294, 108]]} cls="stroke-brown" />
    <path d="M24 156H138M190 156H294" className="stroke-ink/20" />
  </>
);

const FIGURES: [string, string][] = [["Ventes", "1,2 M€"], ["Profit", "184 k€"], ["Marge", "15 %"]];
const Region = () => (
  <>
    <rect x="16" y="14" width="288" height="58" rx="10" className="fill-teal/14 stroke-teal/40" />
    {FIGURES.map(([name, v], i) => (
      <g key={name}>
        <text x={64 + i * 96} y="36" textAnchor="middle" fontSize="11.5" className="fill-muted">{name}</text>
        <text x={64 + i * 96} y="58" textAnchor="middle" fontSize="17" fontWeight="700" className="fill-ink">{v}</text>
      </g>
    ))}
    <Bars x={28} y={164} h={[30, 42, 36, 52, 46, 62, 70, 66]} w={20} gap={14} fill="fill-ink/15" />
  </>
);

const Line = () => (
  <>
    {[22, 168].map((x) => [18, 98].map((y) => <rect key={`${x}-${y}`} x={x} y={y} width="130" height="64" rx="6" className="fill-white stroke-ink/15" />))}
    <Bars x={36} y={74} h={[18, 28, 24, 36, 42]} /><Curve points={[[180, 68], [204, 56], [230, 60], [256, 42], [286, 32]]} />
    <Curve points={[[34, 128], [58, 138], [84, 122], [110, 130], [140, 112]]} cls="stroke-brown" /><Bars x={182} y={154} h={[40, 32, 26, 20, 14]} fill="fill-brown/70" />
    {/* The guides the eye follows. */}
    <path d="M22 6V174M168 6V174M298 6V174M8 18H312M8 98H312" className="stroke-teal" strokeWidth="1.2" strokeDasharray="3 4" />
  </>
);

const Closed = () => (
  <>
    <text x="24" y="32" {...title}>Ventes</text>
    <Bars x={24} y={148} h={[52, 66, 58, 84, 96]} />
    <text x="196" y="32" {...title}>Répartition</text>
    {/* No frame, no axis, and a ring left open: nothing is missing. */}
    <g fill="none" strokeWidth="15">
      <circle cx="244" cy="98" r="38" className="stroke-teal" strokeDasharray="128 111" transform="rotate(-90 244 98)" />
      <circle cx="244" cy="98" r="38" className="stroke-teal/35" strokeDasharray="66 173" strokeDashoffset="-134" transform="rotate(-90 244 98)" />
      <circle cx="244" cy="98" r="38" className="stroke-ink/15" strokeDasharray="28 211" strokeDashoffset="-206" transform="rotate(-90 244 98)" />
    </g>
  </>
);

const TOWNS: [string, number][] = [["Lille", 62], ["Lyon", 84], ["Paris", 112], ["Nice", 48], ["Nantes", 70]];
const Ground = () => (
  <>
    {TOWNS.map(([name, h], i) => (
      <g key={name}>
        <rect x={28 + i * 56} y={152 - h} width="38" height={h} rx="4" className={i === 2 ? "fill-teal" : "fill-ink/12"} />
        <text x={47 + i * 56} y="169" textAnchor="middle" fontSize="11.5" fontWeight={i === 2 ? 700 : 400} className={i === 2 ? "fill-ink" : "fill-muted"}>{name}</text>
      </g>
    ))}
    <text x="159" y="30" textAnchor="middle" fontSize="15" fontWeight="700" className="fill-teal-dark">48 k€</text>
  </>
);

/* ---------- The principles ---------- */

const PRINCIPLES: VisualRule[] = [
  { key: "near", label: "Proximité", eye: EYE.near, rule: "Ce qui est proche va ensemble.", tip: "Place chaque titre près de son graphique.", report: Near },
  { key: "alike", label: "Similarité", eye: EYE.alike, rule: "Ce qui se ressemble va ensemble.", tip: "Garde la même couleur pour la même donnée.", report: Alike },
  { key: "region", label: "Région commune", eye: EYE.region, rule: "Ce qui partage un fond forme un groupe.", tip: "Réunis tes indicateurs dans une même zone.", report: Region },
  { key: "line", label: "Continuité", eye: EYE.line, rule: "L'œil suit les alignements.", tip: "Range tes visuels sur une grille.", report: Line },
  { key: "closed", label: "Clôture", eye: EYE.closed, rule: "Le cerveau complète une forme inachevée.", tip: "Inutile de tout encadrer.", report: Closed },
  { key: "ground", label: "Figure et fond", eye: EYE.ground, rule: "L'œil sépare le sujet du décor.", tip: "Fond neutre, donnée importante en couleur.", report: Ground },
];

export default function Gestalt() {
  return <EyeAndReport label="Principes de Gestalt" rules={PRINCIPLES} />;
}
