/** @jsxImportSource ../../lib/words */
import EyeAndReport, { type VisualRule } from "./EyeAndReport";
import { smoothPath } from "./smooth";

// Pre-attentive attributes: what is seen before anything is read.

const cells = Array.from({ length: 18 }, (_, i): [number, number] => [18 + (i % 6) * 20, 16 + Math.floor(i / 6) * 22]);

const STORES: [string, number][] = [["Paris", 48], ["Lyon", 39], ["Lille", 31], ["Nantes", 22]];
const Compare = () => (
  <>
    {STORES.map(([name, v], i) => (
      <g key={name}>
        <text x="66" y={39 + i * 36} textAnchor="end" fontSize="12.5" className="fill-ink/75">{name}</text>
        <rect x="76" y={24 + i * 36} width={v * 3.8} height="22" rx="3" className={i ? "fill-teal/35" : "fill-teal"} />
        <text x={83 + v * 3.8} y={39.5 + i * 36} fontSize="12.5" fontWeight="600" className="fill-ink/80">{`${v} k€`}</text>
      </g>
    ))}
  </>
);

const OTHERS: [number, number][][] = [[[24, 112], [72, 104], [120, 110], [168, 98], [216, 102]], [[24, 134], [72, 138], [120, 126], [168, 130], [216, 124]], [[24, 96], [72, 88], [120, 94], [168, 84], [216, 82]]];
const BEST: [number, number][] = [[24, 124], [72, 114], [120, 92], [168, 66], [216, 40]];
const Highlight = () => (
  <>
    <path d="M24 156H216" className="stroke-ink/20" />
    {OTHERS.map((p, i) => <path key={i} d={smoothPath(p)} fill="none" className="stroke-ink/20" strokeWidth="2.2" strokeLinecap="round" />)}
    <path d={smoothPath(BEST)} fill="none" className="stroke-brown" strokeWidth="3.2" strokeLinecap="round" />
    <circle cx="216" cy="40" r="4.5" className="fill-brown" />
    <text x="228" y="45" fontSize="13.5" fontWeight="700" className="fill-brown-ink">Mobilier</text>
    <text x="228" y="106" fontSize="12" className="fill-muted">Les autres</text>
  </>
);

const Figure = () => (
  <>
    <text x="160" y="38" textAnchor="middle" fontSize="13.5" className="fill-muted">Commandes du jour</text>
    <text x="160" y="108" textAnchor="middle" fontSize="72" fontWeight="700" className="fill-teal-dark">27</text>
    <text x="104" y="146" textAnchor="middle" fontSize="13" className="fill-ink/70">Hier : 24</text>
    <path d="M160 134v16" className="stroke-ink/20" />
    <text x="220" y="146" textAnchor="middle" fontSize="13" className="fill-ink/70">Objectif : 25</text>
  </>
);

const ROWS: [string, string, boolean][] = [["Ventes", "+8 %", true], ["Profit", "-3 %", false], ["Commandes", "+12 %", true]];
const Arrows = () => (
  <>
    {ROWS.map(([name, v, up], i) => (
      <g key={name}>
        {i > 0 && <path d={`M36 ${20 + i * 48}H284`} className="stroke-ink/12" />}
        <text x="40" y={49 + i * 48} fontSize="14.5" fontWeight="600" className="fill-ink">{name}</text>
        <path d={up ? `M202 ${51 + i * 48}V${37 + i * 48}m-5.5 5.5 5.5-5.5 5.5 5.5` : `M202 ${37 + i * 48}V${51 + i * 48}m-5.5-5.5 5.5 5.5 5.5-5.5`} fill="none" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={up ? "stroke-green-ink" : "stroke-danger-ink"} />
        <text x="280" y={49 + i * 48} textAnchor="end" fontSize="14.5" fontWeight="600" className={up ? "fill-green-ink" : "fill-danger-ink"}>{v}</text>
      </g>
    ))}
  </>
);

const SIGNALS: VisualRule[] = [
  {
    key: "position", label: "Position et longueur", rule: "Le plus précis pour comparer des valeurs.", tip: "Barres et courbes pour comparer.", report: Compare,
    eye: <>{[108, 82, 62, 42].map((w, i) => <rect key={w} x="14" y={9 + i * 15.5} width={w} height="10.5" rx="2" className={i ? "fill-teal/40" : "fill-teal"} />)}</>,
  },
  {
    key: "colour", label: "Couleur", rule: "Attire l'œil, sans dire combien.", tip: "Une couleur vive, pour ce qui compte.", report: Highlight,
    eye: <>{cells.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="7" className={i === 9 ? "fill-amber" : "fill-ink/20"} />)}</>,
  },
  {
    key: "size", label: "Taille", rule: "Le plus grand se lit en premier.", tip: "Le grand chiffre d'abord, le reste ensuite.", report: Figure,
    eye: <>{[[22, 7], [44, 7], [78, 21], [112, 7]].map(([x, r]) => <circle key={x} cx={x} cy="38" r={r} className={r > 10 ? "fill-teal" : "fill-teal/35"} />)}</>,
  },
  {
    key: "shape", label: "Forme et sens", rule: "Une forme différente se repère vite.", tip: "Des flèches pour montrer un sens.", report: Arrows,
    eye: <>{cells.map(([x, y], i) => <path key={i} d={i === 10 ? `M${x - 6} ${y - 6}l12 12` : `M${x} ${y - 8}v16`} className={i === 10 ? "stroke-brown" : "stroke-teal"} strokeWidth="3.6" strokeLinecap="round" />)}</>,
  },
];

export default function EyeSignals() {
  return <EyeAndReport label="Attributs pré-attentifs" rules={SIGNALS} />;
}
