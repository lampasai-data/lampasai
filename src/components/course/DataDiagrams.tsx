/** @jsxImportSource ../../lib/words */
import { tr } from "../../lib/words/words";
import { Fragment, useState, type ReactNode } from "react";
import { FlowArrow } from "./Arrows";
import PickTiles from "./PickTiles";
import { smoothPath } from "./smooth";

// Diagrams of the Power BI course. Most of them are small demos to click on
// (filters, relationships, chart clean-up…): seeing it move replaces several
// slides of explanation. Some use the course workbook, the small tables are made up.

const card = "rounded-2xl border border-black/10 bg-white shadow-sm";
const caption = "text-sm leading-relaxed text-ink/80";

/** Row of choices, one active at a time. */
export function Choices<K extends string>({ options, value, onChange, label }: { options: [K, string, ReactNode?][]; value: K; onChange: (k: K) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map(([key, text, icon]) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
            value === key ? "border-teal bg-teal/15 text-teal-dark" : "border-black/12 text-ink/75 hover:border-teal/50"
          }`}
        >
          {icon}
          {text}
        </button>
      ))}
    </div>
  );
}

export function Demo({ children }: { children: ReactNode }) {
  return <div data-no-zone className={`${card} @container flex flex-col gap-4 p-5`}>{children}</div>;
}

/* ---------- Storytelling and design ---------- */

// What lies under water, from the surface down: name, what is done, and the
// outline of the layer. Fixed colours: ice looks the same in both themes.
const LAYERS: [string, string, string, string][] = [
  ["Recueillir le besoin métier", "Qui va lire le rapport, et pour décider quoi ?", "232,152 568,152 592,208 212,208", "#3f7482"],
  ["Collecter et relier les sources", "Excel, base de données, site web : tout rassembler au même endroit.", "211,212 592,212 572,266 233,266", "#396b78"],
  ["Nettoyer les données", "Doublons, dates mal lues, cases vides : corriger avant de compter.", "235,270 570,270 545,324 262,324", "#33626e"],
  ["Construire le modèle", "Relier les tables entre elles pour que les filtres fonctionnent.", "264,328 543,328 515,382 292,382", "#2d5864"],
  ["Écrire les calculs", "Chiffre d'affaires, marge, évolution : une formule pour chaque indicateur.", "294,386 513,386 478,440 402,466 326,440", "#274e59"],
];

export function Iceberg() {
  const [layer, setLayer] = useState(0);
  const side = (y: number, title: string, lines: string[]) => (
    <text x="34" y={y} fontSize="13" className="hidden fill-ink/75 sm:block">
      <tspan fontSize="16" fontWeight="700" className="fill-ink">{title}</tspan>
      {lines.map((l) => <tspan key={l} x="34" dy="19">{l}</tspan>)}
    </text>
  );
  return (
    <div data-no-zone className={`${card} overflow-hidden`}>
      {/* On a phone the sides are cropped: the iceberg keeps its size. */}
      <svg viewBox="0 0 800 480" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Un iceberg : le rapport dépasse de l'eau, tout le travail de préparation est dessous" className="block h-[27rem] w-full sm:h-auto">
        <defs>
          <linearGradient id="iceberg-sea" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4a8896" stopOpacity="0.16" />
            <stop offset="1" stopColor="#4a8896" stopOpacity="0.32" />
          </linearGradient>
        </defs>

        <path d="M240 154 280 104 330 82 398 14 452 58 510 98 560 154Z" fill="#dcedf0" />
        <path d="M398 14 452 58 510 98 560 154H446L424 84Z" fill="#b4d5db" />
        <path d="M240 154 280 104 330 82 336 154Z" fill="#c8e1e6" />
        <g>
          <rect x="340" y="56" width="120" height="84" rx="8" fill="#ffffff" stroke="#3a6b77" strokeWidth="1.5" />
          <text x="351" y="74" fontSize="12" fontWeight="700" fill="#14142b">Le rapport</text>
          {[18, 27, 22, 34].map((h, i) => <rect key={i} x={352 + i * 12} y={130 - h} width="8" height={h} rx="1.5" fill="#4a8896" />)}
          <path d={smoothPath([[408, 120], [420, 112], [434, 114], [449, 94]])} fill="none" stroke="#c98f63" strokeWidth="2" strokeLinecap="round" />
          <circle cx="449" cy="94" r="3" fill="#c98f63" />
        </g>

        <path d="M0 150q50-10 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0V480H0Z" fill="url(#iceberg-sea)" />
        <path d="M0 150q50-10 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0" fill="none" stroke="#4a8896" strokeWidth="2" />

        {LAYERS.map(([name, , points, fill], i) => (
          <g key={name} onClick={() => setLayer(i)} onMouseEnter={() => setLayer(i)} className="cursor-pointer">
            <polygon points={points} fill={i === layer ? "#7d4e2e" : fill} strokeLinejoin="round" className="transition-[fill] duration-200" />
            <text x="402" y={186 + i * 58} textAnchor="middle" fontSize="15" fontWeight="600" fill="#ffffff">{name}</text>
          </g>
        ))}

        {side(66, "Visible", ["Ce que tes utilisateurs", "voient"])}
        {side(300, "Invisible", ["Ce qui prend l'essentiel", "du temps"])}
      </svg>
      <p aria-live="polite" className="border-t border-black/8 px-5 py-4 text-center text-[0.97rem] text-ink/85">
        <b className="font-semibold text-ink">{LAYERS[layer][0]} : </b>
        {LAYERS[layer][1]}
      </p>
    </div>
  );
}

const DIGITS = ["7382951604", "1957403826", "4031879512", "8256190473", "3749025681", "5180647392", "9423718056"];
const SIXES = DIGITS.join("").split("").filter((d) => d === "6").length;

export function CountSixes() {
  const [on, setOn] = useState(false);
  return (
    <Demo>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="font-display font-medium text-ink">Combien de 6 vois-tu ?</p>
        <button type="button" onClick={() => setOn(!on)} className="rounded-full border border-teal/40 px-3 py-1 text-xs font-medium text-teal-dark transition hover:bg-teal/10">
          {on ? "Retirer la couleur" : "Mettre les 6 en couleur"}
        </button>
      </div>
      <div className="mx-auto font-mono text-xl leading-9 tracking-[0.45em] sm:text-2xl sm:leading-10" aria-label="Grille de chiffres">
        {DIGITS.map((row) => (
          <div key={row}>
            {row.split("").map((d, i) => (
              <span key={i} className={on ? (d === "6" ? "font-bold text-danger-ink" : "text-ink/30") : "text-ink"}>{d}</span>
            ))}
          </div>
        ))}
      </div>
      {on && <p className={`${caption} text-center`}>Il y en a {SIXES}. Avec la couleur, tu ne lis plus les chiffres un par un : tu vois la réponse.</p>}
    </Demo>
  );
}

const SATISFACTION: [string, number][] = [["Lyon", 92], ["Paris", 95], ["Lille", 97]];

export function TruncatedAxis() {
  const [axis, setAxis] = useState<"90" | "0">("90");
  const min = Number(axis);
  return (
    <Demo>
      <Choices label="Début de l'axe" value={axis} onChange={setAxis} options={[["90", "Axe qui part de 90"], ["0", "Axe qui part de 0"]]} />
      <div>
        <p className="text-sm font-semibold text-ink">Clients satisfaits par magasin (%)</p>
        <div className="mt-4 flex h-44 items-end justify-center gap-8 border-b border-black/25 sm:gap-14">
          {SATISFACTION.map(([city, v]) => (
            <div key={city} className="flex h-full w-14 flex-col items-center justify-end">
              <span className="mb-1 text-sm font-semibold text-ink">{v}</span>
              <span className="w-full rounded-t bg-teal transition-[height] duration-500" style={{ height: `${((v - min) / (100 - min)) * 84}%` }} />
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex justify-center gap-8 text-sm text-muted sm:gap-14">
          {SATISFACTION.map(([city]) => <span key={city} className="w-14 text-center">{city}</span>)}
        </div>
      </div>
      <p className={caption}>
        {axis === "90"
          ? "Lille semble plus de trois fois meilleure que Lyon. Les chiffres sont justes, mais le dessin ment."
          : "Les trois magasins sont presque au même niveau : voilà la vraie histoire."}
      </p>
    </Demo>
  );
}

const SHARES: [string, number][] = [["Est", 21], ["Nord", 19], ["Ouest", 23], ["Sud", 17], ["Centre", 20]];
const PIE = ["#4a8896", "#c98f63", "#7fb3bd", "#8a5f42", "#a9a7b8"];

export function PieOrBars() {
  const [form, setForm] = useState<"pie" | "bars">("pie");
  const arcs = SHARES.map(([name, v], i) => ({ name, v, from: SHARES.slice(0, i).reduce((n, [, x]) => n + x, 0) }));
  const point = (p: number, r: number) => [70 + r * Math.sin((p / 50) * Math.PI), 70 - r * Math.cos((p / 50) * Math.PI)];
  return (
    <Demo>
      <p className="font-display font-medium text-ink">Quelle région arrive en deuxième ?</p>
      <Choices label="Type de graphique" value={form} onChange={setForm} options={[["pie", "En secteurs"], ["bars", "En barres triées"]]} />
      {form === "pie" ? (
        <svg viewBox="0 0 140 140" className="mx-auto h-52" role="img" aria-label="Ventes par région, en secteurs">
          {arcs.map((a, i) => {
            const [x1, y1] = point(a.from, 66);
            const [x2, y2] = point(a.from + a.v, 66);
            const [tx, ty] = point(a.from + a.v / 2, 42);
            return (
              <g key={a.name}>
                <path d={`M70 70L${x1} ${y1}A66 66 0 0 1 ${x2} ${y2}Z`} fill={PIE[i]} className="stroke-white" strokeWidth="1.5" />
                <text x={tx} y={ty + 3} textAnchor="middle" fontSize="9" fontWeight="600" fill="#14142b">{a.name}</text>
              </g>
            );
          })}
        </svg>
      ) : (
        <div className="flex flex-col gap-2">
          {[...SHARES].sort((a, b) => b[1] - a[1]).map(([name, v]) => (
            <div key={name} className="flex items-center gap-3 text-sm">
              <span className="w-14 text-right text-ink/80">{name}</span>
              <span className={`h-6 rounded-r ${name === "Est" ? "bg-teal" : "bg-teal/35"}`} style={{ width: `${v * 2.7}%` }} />
              <span className="font-semibold text-ink">{v} %</span>
            </div>
          ))}
        </div>
      )}
      <p className={caption}>
        {form === "pie"
          ? "Difficile à dire : l'œil compare mal des angles proches."
          : "Est, avec 21 %. L'œil compare très bien des longueurs alignées."}
      </p>
    </Demo>
  );
}

// Orders of the last seven days, today included.
const KPI_WEEK = [22, 25, 21, 23, 26, 24, 27];
const kpiPoints = KPI_WEEK.map((v, i): [number, number] => [8 + i * 40, 58 - (v - 20) * 6]);
const KPI_GOAL = 58 - (25 - 20) * 6;

/** Before / after: the label carries a sign as well as a colour. */
const Verdict = ({ good, text }: { good: boolean; text: string }) => (
  <p className={`inline-flex w-fit items-center gap-1.5 rounded-full py-1 pr-3 pl-1.5 text-xs font-semibold ${good ? "bg-green/12 text-green-ink" : "bg-red-500/10 text-danger-ink"}`}>
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={good ? "m4 8.4 2.7 2.7L12 5.6" : "m5 5 6 6M11 5l-6 6"} />
    </svg>
    {text}
  </p>
);

/** The same figure: all decoration, then all context. */
export function KpiContext() {
  const box = `${card} flex flex-col p-5 sm:p-6`;
  const stage = "mt-4 flex h-[13.5rem] flex-col justify-center rounded-xl";
  const foot = `${caption} mt-4 border-t border-black/[0.06] pt-3.5`;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className={box}>
        <Verdict good={false} text="Avant" />
        {/* Everything the lesson removes: frame, shadow, gradients, loud background, grid. */}
        <div className={`${stage} bg-black/[0.03] px-5`}>
          <div
            className="overflow-hidden rounded-2xl border-[5px] border-[#e07b1a] text-center shadow-[6px_8px_0_rgba(20,20,43,0.28)]"
            style={{ backgroundImage: "repeating-linear-gradient(0deg,rgba(120,53,15,.16) 0 1px,transparent 1px 14px),repeating-linear-gradient(90deg,rgba(120,53,15,.16) 0 1px,transparent 1px 14px),linear-gradient(135deg,#ffe27a,#ffb03a 60%,#ff8a3d)" }}
          >
            <p className="bg-[linear-gradient(180deg,#c2410c,#7c2d12)] py-1.5 font-serif text-sm font-bold tracking-[0.2em] text-[#ffffff] uppercase underline">Commandes</p>
            <p className="py-3 font-serif text-5xl font-bold text-[#b91c1c] italic [text-shadow:2px_3px_0_rgba(255,255,255,0.75),4px_5px_4px_rgba(0,0,0,0.35)]">27</p>
          </div>
        </div>
        <p className={foot}>27, c'est bien ou pas ? Impossible à dire : on voit le décor avant le chiffre.</p>
      </div>
      <div className={box}>
        <Verdict good text="Après" />
        <div className={stage}>
          <p className="text-sm text-muted">Commandes du jour</p>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="font-display text-5xl font-bold leading-none text-ink tabular-nums">27</p>
            <p className="inline-flex items-center gap-1 rounded-full bg-green/12 px-2.5 py-1 text-xs font-semibold text-green-ink">
              <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M6 10V2.5M2.8 5.6 6 2.4l3.2 3.2" />
              </svg>
              <span>+3 par rapport à hier</span>
            </p>
          </div>
          <svg viewBox="0 0 320 86" className="mt-4 w-full" role="img" aria-label="Commandes des sept derniers jours, avec l'objectif de 25">
            <defs>
              <linearGradient id="kpi-after" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="var(--color-teal)" stopOpacity="0.22" />
                <stop offset="1" stopColor="var(--color-teal)" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={`${smoothPath(kpiPoints)}L248 66L8 66Z`} fill="url(#kpi-after)" />
            <path d={`M8 ${KPI_GOAL}H248`} className="stroke-brown" strokeWidth="1.2" strokeDasharray="3 4" />
            <text x="258" y={KPI_GOAL + 4} fontSize="11.5" className="fill-brown-ink">Objectif 25</text>
            <path d={smoothPath(kpiPoints)} fill="none" className="stroke-teal" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="248" cy={kpiPoints[6][1]} r="4.5" className="fill-white stroke-teal" strokeWidth="2.4" />
            <text x="8" y="82" fontSize="11" className="fill-muted">Il y a 6 jours</text>
            <text x="248" y="82" textAnchor="middle" fontSize="11" className="fill-muted">Aujourd'hui</text>
          </svg>
        </div>
        <p className={foot}>Une comparaison, un objectif, une tendance : la journée est bonne, ça se voit tout de suite.</p>
      </div>
    </div>
  );
}

export function ReportLayout() {
  const zone = "flex flex-col justify-center rounded-xl px-3 py-3 text-center";
  return (
    <div className={`${card} p-4`}>
      <div className="grid gap-3">
        <div className={`${zone} bg-black/[0.05] sm:flex-row sm:justify-between sm:text-left`}>
          <p className="text-sm font-semibold text-ink">Titre qui dit le sujet</p>
          <p className="text-xs text-muted">Filtres : année, pays</p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {["Ventes", "Profit", "Commandes"].map((k) => (
            <div key={k} className={`${zone} bg-teal/15`}><p className="text-sm font-semibold text-ink">{k}</p></div>
          ))}
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className={`${zone} min-h-24 bg-teal/[0.08] sm:col-span-2`}>
            <p className="text-sm font-semibold text-ink">Le graphique principal</p>
            <p className="text-xs text-muted">Répond à la question de la page</p>
          </div>
          <div className={`${zone} min-h-20 bg-black/[0.05]`}>
            <p className="text-sm font-semibold text-ink">Le détail</p>
            <p className="text-xs text-muted">Pour qui veut creuser</p>
          </div>
        </div>
      </div>
    </div>
  );
}

const Y25 = [22, 20, 24, 27, 30, 33, 31, 29, 28, 26, 25, 27];
const Y26 = [24, 23, 38, 47, 52, 55, 54, 51, 50, 48, 47, 50];
const MONTHS = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
export const SHORT_MONTHS = ["Janv.", "Févr.", "Mars", "Avr.", "Mai", "Juin", "Juil.", "Août", "Sept.", "Oct.", "Nov.", "Déc."];
const MAKEOVER = [
  ["Départ", "Tout est là, mais rien ne ressort : grille épaisse, légende à part, deux couleurs vives."],
  ["Grille", "On retire la grille : elle n'apporte aucune information."],
  ["Axes", "Moins de repères, des mois courts et horizontaux : plus besoin de pencher la tête."],
  ["Étiquettes", "Le nom est posé au bout de chaque courbe : la légende devient inutile."],
  ["Couleur", "L'année en cours en couleur, l'année précédente en gris. On sait quoi regarder."],
  ["Explication", "On annote ce qui s'est passé : le lecteur n'a plus à deviner."],
  ["Titre", "Le titre donne la conclusion, le sous-titre décrit la mesure, la source est citée."],
] as const;

/** The chart at one step. Drawn at two widths, so its texts keep a normal size on a phone. */
function MakeoverPlot({ step, wide }: { step: number; wide: boolean }) {
  const width = wide ? 760 : 360;
  const gap = wide ? 58 : 24;
  const x = (i: number) => (wide ? 40 : 34) + i * gap;
  const y = (v: number) => 236 - v * 3;
  const line = (d: number[]) => smoothPath(d.map((v, i) => [x(i), y(v)]));
  const end = x(11);
  const id = wide ? "makeover-wide" : "makeover-narrow";
  const small = wide ? 11.5 : 10.5;
  return (
    <svg viewBox={`0 0 ${width} 300`} className={`w-full ${wide ? "hidden sm:block" : "sm:hidden"}`} role="img" aria-label="Visites du site en 2025 et 2026">
      {step < 6 ? (
        <text x={width / 2} y="16" textAnchor="middle" fontSize="13" fontWeight="600" className="fill-ink">Visites 2025-2026</text>
      ) : (
        <>
          <text x="4" y="14" fontSize={wide ? 14 : 13} fontWeight="600" className="fill-ink">La livraison gratuite a presque doublé nos visites</text>
          <text x="4" y="30" fontSize={small} className="fill-muted">Visites du site par mois, en milliers</text>
        </>
      )}
      {(step < 2 ? [0, 10, 20, 30, 40, 50, 60] : [0, 20, 40, 60]).map((v) => (
        <g key={v}>
          {step === 0 && <path d={`M${x(0) - 5} ${y(v)}H${end + 5}`} className="stroke-ink/60" strokeWidth="1.2" />}
          <text x={x(0) - 10} y={y(v) + 4} textAnchor="end" fontSize={small} className={step < 2 ? "fill-ink" : "fill-muted"}>{v}{step >= 2 && v ? "k" : ""}</text>
        </g>
      ))}
      {step >= 1 && <path d={`M${x(0)} ${y(0)}H${end}`} className="stroke-ink/20" strokeWidth="1" />}
      {MONTHS.map((m, i) =>
        step < 2 ? (
          <text key={m} x={x(i) + 3} y="250" fontSize={small} textAnchor="end" transform={`rotate(-55 ${x(i) + 3} 250)`} className="fill-ink">{m}</text>
        ) : wide || i % 2 === 0 ? (
          <text key={m} x={x(i)} y="254" fontSize={small} textAnchor="middle" className="fill-muted">{SHORT_MONTHS[i]}</text>
        ) : null
      )}
      {step >= 4 && (
        <>
          <defs>
            <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="var(--color-teal)" stopOpacity="0.2" />
              <stop offset="1" stopColor="var(--color-teal)" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path d={`${line(Y26)}L${end} ${y(0)}L${x(0)} ${y(0)}Z`} fill={`url(#${id})`} />
        </>
      )}
      <path d={line(Y25)} fill="none" strokeWidth={step < 4 ? 1.4 : 1.1} strokeLinecap="round" className={step < 4 ? "stroke-amber" : "stroke-ink/35"} />
      <path d={line(Y26)} fill="none" strokeWidth="1.4" strokeLinecap="round" className={step < 4 ? "stroke-red-500" : "stroke-teal"} />
      {step < 3 ? (
        <g fontSize={small}>
          <rect x={end + 12} y="112" width="9" height="9" className="fill-amber" /><text x={end + 25} y="120.5" className="fill-ink">2025</text>
          <rect x={end + 12} y="129" width="9" height="9" className="fill-red-500" /><text x={end + 25} y="137.5" className="fill-ink">2026</text>
        </g>
      ) : (
        <g fontSize={small + 0.5} fontWeight="600">
          <circle cx={end} cy={y(27)} r="2.6" className={step < 4 ? "fill-amber" : "fill-ink/40"} />
          <circle cx={end} cy={y(50)} r="2.6" className={step < 4 ? "fill-red-500" : "fill-teal"} />
          <text x={end + 9} y={y(27) + 4} className="fill-muted">2025</text>
          <text x={end + 9} y={y(50) + 4} className={step < 4 ? "fill-ink" : "fill-teal-dark"}>2026</text>
        </g>
      )}
      {step >= 5 && (
        <g>
          <path d={`M${x(2)} ${y(38) - 6}V48`} className="stroke-ink/45" strokeWidth="1" strokeDasharray="3 3" />
          <circle cx={x(2)} cy={y(38)} r="3.5" className="fill-white stroke-teal" strokeWidth="1.4" />
          <text x={x(2) + 6} y="55" fontSize={small} fontWeight="500" className="fill-ink">Mars : livraison gratuite</text>
        </g>
      )}
      {step >= 6 && <text x="4" y="290" fontSize="10" className="fill-muted">Source : statistiques du site, données fictives</text>}
    </svg>
  );
}

export function ChartMakeover() {
  const [step, setStep] = useState(0);
  return (
    <Demo>
      {/* Numbered steps on one line; on a phone, only the name of the current one. */}
      <ol className="grid grid-cols-7">
        {MAKEOVER.map(([name], i) => (
          <li key={name} className="relative">
            {i > 0 && <span className={`absolute top-[15px] right-[calc(50%+1rem)] h-0.5 w-[calc(100%-2rem)] ${i <= step ? "bg-teal" : "bg-ink/12"}`} />}
            <button type="button" aria-label={name} aria-pressed={i === step} onClick={() => setStep(i)} className="group relative flex w-full flex-col items-center gap-1.5">
              <span className={`flex h-8 w-8 items-center justify-center rounded-full border-2 text-sm font-semibold transition ${i === step ? "border-teal-dark bg-teal-dark text-white" : i < step ? "border-teal bg-white text-teal-dark" : "border-ink/15 bg-white text-ink/60 group-hover:border-teal/60"}`}>{i + 1}</span>
              <span className={`hidden text-sm sm:block ${i === step ? "font-semibold text-teal-dark" : "text-ink/70"}`}>{name}</span>
            </button>
          </li>
        ))}
      </ol>
      <MakeoverPlot step={step} wide />
      <MakeoverPlot step={step} wide={false} />
      <p className={caption}><b className="font-semibold text-ink sm:hidden">{MAKEOVER[step][0]} : </b>{MAKEOVER[step][1]}</p>
      {step < MAKEOVER.length - 1 && (
        <button type="button" onClick={() => setStep(step + 1)} className="w-fit rounded-full border border-teal/40 px-4 py-1.5 text-sm font-medium text-teal-dark transition hover:bg-teal/10">
          Améliorer encore
        </button>
      )}
    </Demo>
  );
}

/* ---------- The tool ---------- */

// One small drawing per step. Teal follows the text colour (light and dark themes), brown is the accent.
const ACCENT = "#b8764a";
const FLOW_ART = {
  // A table whose faulty cells are swept into clean ones.
  clean: (
    <>
      <rect x="6" y="8" width="34" height="40" rx="4" fill="currentColor" fillOpacity="0.08" />
      <path d="M6 18h34M6 28h34M6 38h34M23 8v40" strokeOpacity="0.45" />
      <rect x="6" y="8" width="34" height="40" rx="4" />
      <path d="M11 20.5l5 5m0-5l-5 5M28 30.5l5 5m0-5l-5 5" stroke={ACCENT} />
      <path d="M46 28h8m-3-3l3 3-3 3" />
      <rect x="60" y="8" width="34" height="40" rx="4" fill="currentColor" fillOpacity="0.08" />
      <path d="M60 18h34M60 28h34M60 38h34M77 8v40" strokeOpacity="0.45" />
      <rect x="60" y="8" width="34" height="40" rx="4" />
      <path d="M65.5 23l2 2 4-4M82.5 33l2 2 4-4" />
    </>
  ),
  // A fact table in the middle, linked to its dimensions.
  link: (
    <>
      <path d="M28 14h6q4 0 4 4v4M72 14h-6q-4 0-4 4v4M28 42h6q4 0 4-4v-2M72 42h-6q-4 0-4-4v-2" />
      {[[6, 6], [72, 6], [6, 34], [72, 34]].map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect x={x} y={y} width="22" height="16" rx="3" fill="currentColor" fillOpacity="0.08" />
          <path d={`M${x} ${y + 6}h22`} />
        </g>
      ))}
      <rect x="36" y="18" width="28" height="22" rx="3" fill={ACCENT} fillOpacity="0.16" stroke={ACCENT} />
      <path d="M36 25h28M41 31h18M41 35.5h12" stroke={ACCENT} />
    </>
  ),
  // Rows of figures added up into one result.
  compute: (
    <>
      <path d="M8 13h20M8 23h14M8 33h18M8 43h11" strokeWidth="4" strokeOpacity="0.35" />
      <path d="M58 16H42l9 12-9 12h16" strokeWidth="3" />
      <path d="M64 25h7M64 31h7" />
      <rect x="77" y="17" width="18" height="22" rx="4" fill={ACCENT} fillOpacity="0.16" stroke={ACCENT} />
      <path d="M82 33v-4M86 33v-9M90 33v-6" stroke={ACCENT} />
    </>
  ),
  // Bars under a magnifying glass, one of them below the axis.
  search: (
    <>
      <path d="M8 32h54" strokeOpacity="0.45" />
      <path d="M15 32V12M26 32V18M37 32V23" strokeWidth="6" strokeLinecap="butt" strokeOpacity="0.45" />
      <path d="M54 32v11" strokeWidth="6" strokeLinecap="butt" stroke={ACCENT} />
      <circle cx="56" cy="33" r="17" fill={ACCENT} fillOpacity="0.1" stroke={ACCENT} />
      <path d="M69 45l11 8" stroke={ACCENT} strokeWidth="3" />
    </>
  ),
  // A report page: a figure, bars and a curve.
  show: (
    <>
      <rect x="12" y="5" width="76" height="46" rx="5" fill="currentColor" fillOpacity="0.06" />
      <path d="M19 13h16" strokeWidth="3" />
      <path d="M19 20h10" strokeOpacity="0.45" />
      <path d="M22 44v-8M30 44V32M38 44V27" strokeWidth="5" strokeLinecap="butt" />
      <path d="M50 38l9-8 8 4 13-16" stroke={ACCENT} strokeWidth="2.5" />
      <circle cx="80" cy="18" r="2.5" fill={ACCENT} stroke="none" />
      <path d="M50 44h31" strokeOpacity="0.45" />
    </>
  ),
  // Git: a folder that becomes a repository.
  repo: (
    <>
      <path d="M20 14a4 4 0 0 1 4-4h14l6 6h32a4 4 0 0 1 4 4v24a4 4 0 0 1-4 4H24a4 4 0 0 1-4-4z" fill="currentColor" fillOpacity="0.08" />
      <path d="M42 26v14M42 36c10 0 16-2 16-8" stroke={ACCENT} />
      {[[42, 24], [42, 42], [58, 26]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="3" fill={ACCENT} stroke="none" />)}
    </>
  ),
  // Git: commits one after the other, the last one just added.
  commit: (
    <>
      <path d="M8 28h84" strokeOpacity="0.45" />
      {[20, 44].map((x) => <circle key={x} cx={x} cy="28" r="7" fill="currentColor" />)}
      <circle cx="74" cy="28" r="13" fill="var(--color-surface, #fff)" stroke={ACCENT} />
      <path d="M68 28.5l4 4 8-8" stroke={ACCENT} strokeWidth="2.6" />
    </>
  ),
  // Git: work done aside, then merged.
  branch: (
    <>
      <path d="M8 40h84" />
      <path d="M24 40c8 0 8-24 18-24h16c10 0 10 24 18 24" stroke={ACCENT} />
      {[14, 24, 78, 88].map((x) => <circle key={x} cx={x} cy="40" r="4.5" fill="currentColor" stroke="none" />)}
      {[43, 57].map((x) => <circle key={x} cx={x} cy="16" r="4.5" fill={ACCENT} stroke="none" />)}
    </>
  ),
  // Git: a computer and the remote repository.
  remote: (
    <>
      <rect x="6" y="20" width="32" height="21" rx="3" fill="currentColor" fillOpacity="0.08" />
      <path d="M2 46h40" strokeWidth="3" />
      <path d="M46 28h12m-4-4l4 4-4 4M58 37H46m4-4l-4 4 4 4" strokeOpacity="0.6" />
      <path d="M70 40a8 8 0 0 1-1-16 11 11 0 0 1 21 2 7 7 0 0 1 0 14z" fill={ACCENT} fillOpacity="0.16" stroke={ACCENT} />
    </>
  ),
  // Linux: a terminal waiting for a command.
  terminal: (
    <>
      <rect x="16" y="6" width="68" height="44" rx="5" fill="currentColor" fillOpacity="0.08" />
      <path d="M16 16h68" strokeOpacity="0.45" />
      <path d="M26 25l7 6-7 6" stroke={ACCENT} strokeWidth="2.6" />
      <path d="M39 38h14" stroke={ACCENT} strokeWidth="2.6" />
    </>
  ),
  // Linux: a folder and the files put in it.
  folders: (
    <>
      <path d="M27 20v26M27 30h16M27 46h16" strokeOpacity="0.45" />
      <path d="M14 8h10l4 4h14v10H14z" fill="currentColor" fillOpacity="0.08" />
      <path d="M45 24h9l3 3h13v10H45z" fill={ACCENT} fillOpacity="0.16" stroke={ACCENT} />
      <path d="M45 40h9l3 3h13v9H45z" fill={ACCENT} fillOpacity="0.16" stroke={ACCENT} />
    </>
  ),
  // Linux: files packed into one locked box.
  archive: (
    <>
      <path d="M8 12h14l5 5v13H8zM8 34h19v14H8z" fill="currentColor" fillOpacity="0.08" />
      <path d="M34 30h12m-4-4l4 4-4 4" strokeOpacity="0.6" />
      <rect x="55" y="12" width="36" height="9" rx="2" fill={ACCENT} fillOpacity="0.16" stroke={ACCENT} />
      <path d="M58 21h30v25a3 3 0 0 1-3 3H61a3 3 0 0 1-3-3zM68 29h10" fill={ACCENT} fillOpacity="0.08" stroke={ACCENT} />
    </>
  ),
  // Linux: a script that runs by itself.
  script: (
    <>
      <path d="M22 6h26l10 10v34H22z" fill="currentColor" fillOpacity="0.08" />
      <path d="M48 6v10h10M29 24h16M29 32h20M29 40h12" strokeOpacity="0.45" />
      <circle cx="68" cy="36" r="14" fill={ACCENT} fillOpacity="0.16" stroke={ACCENT} />
      <path d="M64 29.5l10 6.5-10 6.5z" fill={ACCENT} stroke={ACCENT} />
    </>
  ),
};

/** The small drawing of a step (keys of FLOW_ART). */
export function StepArt({ name, className = "" }: { name: string; className?: string }) {
  return (
    <svg viewBox="0 0 100 56" className={`shrink-0 text-teal ${className}`} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {FLOW_ART[name as keyof typeof FLOW_ART]}
    </svg>
  );
}

export function PbiFlow() {
  const steps: [string, string, keyof typeof FLOW_ART][] = [["Power Query", "Nettoyer", "clean"], ["Modèle", "Relier les tables", "link"], ["DAX", "Calculer", "compute"], ["Rapport", "Montrer", "show"]];
  return (
    <div className="flex flex-col items-center gap-1 sm:flex-row sm:justify-between">
      {steps.map(([title, sub, art], i) => (
        <div key={title} className="contents">
          {i > 0 && <span className="py-1"><FlowArrow /></span>}
          <div className={`flex w-full flex-1 items-center gap-4 rounded-2xl border px-4 py-3 shadow-sm sm:flex-col sm:gap-2 sm:px-2 sm:text-center ${i === 3 ? "border-teal/40 bg-teal/[0.07]" : "border-black/10 bg-white"}`}>
            <StepArt name={art} className="h-14 w-[6.25rem]" />
            <div>
              <p className="font-display text-[0.95rem] font-semibold text-ink">{title}</p>
              <p className="mt-0.5 text-sm text-muted">{sub}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

interface ZoneInfo {
  name: string;
  text: string;
  /** Position on the screenshot, in % of its width and height: left, top, right, bottom. */
  at: [number, number, number, number];
}

/** A screenshot whose areas light up, from the buttons or from the image itself. The first one is shown at the start. */
function ZoneShot<K extends string>({ title, label, src, width, height, alt, zones }: { title: string; label: string; src: string; width: number; height: number; alt: string; zones: Record<K, ZoneInfo> }) {
  const keys = Object.keys(zones) as K[];
  const [zone, setZone] = useState<K>(keys[0]);
  return (
    <Demo>
      <p className="font-display font-medium text-ink">{title}</p>
      <Choices label={label} value={zone} onChange={setZone} options={keys.map((k) => [k, zones[k].name])} />
      <p className={caption} aria-live="polite"><b className="font-semibold text-ink">{zones[zone].name} : </b>{zones[zone].text}</p>
      <div className="relative overflow-hidden rounded-lg border border-black/10">
        <img src={src} width={width} height={height} alt={alt} className="block h-auto w-full" />
        {keys.map((key) => {
          const [left, top, right, bottom] = zones[key].at;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setZone(key)}
              aria-pressed={zone === key}
              aria-label={zones[key].name}
              title={zones[key].name}
              style={{ left: `${left}%`, top: `${top}%`, width: `${right - left}%`, height: `${bottom - top}%` }}
              className={`absolute rounded-[3px] transition ${
                zone === key ? "bg-[#e8590c]/15 ring-2 ring-[#e8590c] ring-inset" : "hover:bg-[#e8590c]/10 hover:ring-2 hover:ring-[#e8590c]/50 hover:ring-inset"
              }`}
            />
          );
        })}
      </div>
    </Demo>
  );
}

const PBI_ZONES = {
  ribbon: { name: "Le ruban", text: "Tous les menus : obtenir des données, transformer, créer une mesure, publier.", at: [0, 4, 100, 19.2] },
  views: { name: "Les vues", text: "Pour passer du rapport aux tables, au modèle, aux requêtes DAX ou au code TMDL.", at: [0, 19.2, 2.9, 38] },
  canvas: { name: "Le canevas", text: "Ta page. C'est ici que tu poses et organises tes visuels.", at: [8.2, 19.2, 78.8, 93.6] },
  filters: { name: "Le volet Filtres", text: "Filtre un visuel, la page ou tout le rapport. Il est replié ici : la petite flèche l'ouvre.", at: [84.2, 19.2, 86.7, 95] },
  visuals: { name: "Le volet Visualisations", text: "Choisis un graphique, place ses champs, puis règle sa mise en forme.", at: [86.7, 19.2, 97.6, 95] },
  data: { name: "Le volet Données", text: "Tes tables, leurs colonnes et tes mesures. Tu les glisses vers un visuel. Il est replié ici, tout à droite.", at: [97.6, 19.2, 100, 95] },
  pages: { name: "Les pages", text: "Un rapport peut en avoir plusieurs, comme les onglets d'Excel.", at: [10, 94, 18.4, 98.8] },
} satisfies Record<string, ZoneInfo>;

export function PbiWindow() {
  return <ZoneShot title="Clique sur chaque zone de Power BI Desktop" label="Zone de la fenêtre" src="/cours/power-bi/fenetre.webp" width={1500} height={796} alt="La fenêtre de Power BI Desktop, vide" zones={PBI_ZONES} />;
}

const PQ_ZONES = {
  queries: { name: "Les requêtes", text: "À gauche, une requête par table. Un clic affiche ses données au centre.", at: [0, 34.7, 15, 100] },
  preview: { name: "L'aperçu des données", text: "Au centre, les premières lignes. Sous chaque colonne : valeurs valides, en erreur ou vides, et leur distribution.", at: [15.2, 44.8, 82.4, 100] },
  steps: { name: "Les étapes appliquées", text: "À droite, chaque transformation, dans l'ordre. La croix devant une étape la supprime.", at: [83, 68, 99.6, 100] },
  formula: { name: "La barre de formule", text: "Le code M de l'étape sélectionnée, écrit par Power Query.", at: [15.2, 36, 82.4, 44.8] },
  ribbon: { name: "Le ruban", text: "Les transformations, rangées par onglet : Accueil, Transformer, Ajouter une colonne.", at: [0, 0, 100, 33.8] },
} satisfies Record<string, ZoneInfo>;

export function PqWindow() {
  return <ZoneShot title="Clique sur chaque zone de Power Query" label="Zone de l'éditeur" src="/cours/power-bi/power-query.webp" width={1499} height={424} alt="L'éditeur Power Query" zones={PQ_ZONES} />;
}

const CATS = ["Mobilier", "Fournitures de bureau", "Produits technologiques"] as const;
// Figures of the course workbook (ventes-magasin.xlsx): sales by category, the five
// best customers with their share of each category, then the five best of one category.
const CAT_SALES = [779103, 1046307, 1112679];
const TOP_CLIENTS: [string, number[]][] = [["TC-20920", [3686, 7313, 5565]], ["DB-13315", [6401, 3861, 2931]], ["PA-18865", [0, 3451, 9606]], ["ZL-21910", [1831, 6110, 3912]], ["IR-15820", [3221, 2769, 5737]]];
const TOP_BY_CAT: [string, number][][] = [
  [["DB-13315", 6401], ["GF-14845", 5914], ["PB-18715", 5815], ["GP-15160", 5793], ["DA-13285", 5617]],
  [["PQ-18835", 8186], ["TC-20920", 7313], ["ÉG-13855", 7174], ["ZL-21910", 6110], ["LG-16795", 5603]],
  [["PA-18865", 9606], ["AB-10150", 7781], ["NF-18145", 7637], ["GT-14860", 7282], ["CL-13060", 7086]],
];
const kilo = (v: number) => (v / 1000).toFixed(1).replace(".", ",").replace(/^(\d)(\d{3})/, "$1 $2");

// The symbols shown above each visual by "Modifier les interactions".
const symbol = (art: ReactNode) => (
  <svg viewBox="0 0 24 24" className="h-8 w-8 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{art}</svg>
);
const INTERACTION_ICONS = {
  // Bars partly filled: the selected share stands out.
  highlight: symbol(
    <>
      <path d="M4 20V9h6v11zM14 20V4h6v16z" />
      <path d="M4 15h6v5H4zM14 12h6v8h-6z" fill="currentColor" />
    </>,
  ),
  // Bars with a funnel.
  filter: symbol(
    <>
      <path d="M3 20.5h18M5.5 17v-6M10 17V7M14.5 17v-3" />
      <path d="M13 3.5h8.5l-3.2 3.8v4l-2.1-1.3V7.3z" fill="currentColor" />
    </>,
  ),
  none: symbol(<><circle cx="12" cy="12" r="8.5" /><path d="M6 6l12 12" /></>),
};

export function Interactions() {
  const [mode, setMode] = useState<"highlight" | "filter" | "none">("highlight");
  const [cat, setCat] = useState<number | null>(0);
  // Filtering sorts the chart again, so other customers come first; highlighting keeps the order.
  const rows = mode === "filter" && cat !== null
    ? TOP_BY_CAT[cat].map(([name, v]) => ({ name, all: v, part: v }))
    : TOP_CLIENTS.map(([name, v]) => {
        const all = v.reduce((a, b) => a + b, 0);
        return { name, all, part: cat === null || mode === "none" ? all : v[cat] };
      });
  const longest = rows[0].all;
  const text = {
    highlight: "Mise en surbrillance : le total reste visible en clair, la part sélectionnée ressort.",
    filter: "Filtrer : seules les ventes de la catégorie restent, et le classement des clients change.",
    none: "Aucun : le deuxième visuel ignore ta sélection.",
  }[mode];
  return (
    <Demo>
      <PickTiles label="Type d'interaction" value={mode} onChange={setMode} options={[{ key: "highlight", label: "Surbrillance", icon: INTERACTION_ICONS.highlight }, { key: "filter", label: "Filtrer", icon: INTERACTION_ICONS.filter }, { key: "none", label: "Aucun", icon: INTERACTION_ICONS.none }]} />
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <p className="text-sm font-semibold text-ink">Ventes par catégorie, en k€ <span className="font-normal text-muted">(clique sur une barre)</span></p>
          <div className="mt-3 flex flex-col gap-2">
            {CATS.map((c, i) => (
              <button key={c} type="button" aria-pressed={cat === i} onClick={() => setCat(cat === i ? null : i)} className="flex items-center gap-2 rounded text-left text-xs">
                <span className="w-[8.6rem] shrink-0 text-ink/80">{c}</span>
                <span className={`h-7 rounded-r transition ${cat === null || cat === i ? "bg-teal" : "bg-teal/30"}`} style={{ width: `${(CAT_SALES[i] / 1112679) * 45}%` }} />
                <span className="font-semibold text-ink">{kilo(CAT_SALES[i])}</span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold text-ink">Ventes par ID client, en k€ <span className="font-normal text-muted">(les cinq premiers)</span></p>
          <div className="mt-3 flex flex-col gap-2">
            {rows.map(({ name, all, part }) => (
              <div key={name} className="flex items-center gap-2 text-xs">
                <span className="w-16 shrink-0 whitespace-nowrap text-ink/80">{name}</span>
                <span className="relative h-5 flex-1">
                  {mode === "highlight" && <span className="absolute inset-y-0 left-0 rounded-r bg-teal/30" style={{ width: `${(all / longest) * 100}%` }} />}
                  <span className="absolute inset-y-0 left-0 rounded-r bg-teal transition-[width] duration-300" style={{ width: `${(part / longest) * 100}%` }} />
                </span>
                <span className="w-7 text-right font-semibold text-ink">{kilo(part)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      <p className={caption}>{text}</p>
    </Demo>
  );
}

// The four symbols Power BI shows above a visual that holds a hierarchy.
const DRILL_ICONS = {
  up: symbol(<path d="M12 20V4.5M6 10.5l6-6 6 6" />),
  down: symbol(<path d="M12 4v15.5M6 13.5l6 6 6-6" />),
  next: symbol(<path d="M7 4v15.5M3.2 15.7L7 19.5l3.8-3.8M17 4v15.5M13.2 15.7l3.8 3.8 3.8-3.8" />),
  expand: symbol(<path d="M12 3.5V10M6.5 19.5V10h11v9.5M3.2 16.2l3.3 3.3 3.3-3.3M14.2 16.2l3.3 3.3 3.3-3.3" />),
};

export function Drill() {
  const [view, setView] = useState<"top" | "one" | "next" | "expand">("top");
  const data: Record<typeof view, { bars: [string, number][]; text: string }> = {
    top: { bars: [["2013", 479], ["2014", 655], ["2015", 762], ["2016", 1042]], text: "Le visuel part du premier niveau, l'année. La flèche vers le haut y ramène." },
    one: { bars: [["T1", 171], ["T2", 230], ["T3", 335], ["T4", 306]], text: "Flèche vers le bas : active-la, puis clique sur 2016 pour n'en voir que les trimestres." },
    next: { bars: [["T1", 484], ["T2", 673], ["T3", 919], ["T4", 862]], text: "Double flèche : tous les trimestres, années confondues. Le T1 additionne les quatre années." },
    expand: { bars: [["2013 T1", 62], ["2013 T2", 112], ["2013 T3", 147], ["2013 T4", 157], ["2014 T1", 108], ["2014 T2", 144], ["2014 T3", 219], ["2014 T4", 185], ["2015 T1", 143], ["2015 T2", 187], ["2015 T3", 218], ["2015 T4", 214], ["2016 T1", 171], ["2016 T2", 230], ["2016 T3", 335], ["2016 T4", 306]], text: "Fourche : les trimestres, sans perdre l'année. C'est souvent ce que tu cherches." },
  };
  const { bars, text } = data[view];
  const max = Math.max(...bars.map(([, v]) => v));
  return (
    <Demo>
      <PickTiles label="Navigation" value={view} onChange={setView} options={[{ key: "top", label: "Départ", icon: DRILL_ICONS.up }, { key: "one", label: "Explorer 2016", icon: DRILL_ICONS.down }, { key: "next", label: "Niveau suivant", icon: DRILL_ICONS.next }, { key: "expand", label: "Développer", icon: DRILL_ICONS.expand }]} />
      <div>
        <p className="text-sm font-semibold text-ink">Ventes (k€)</p>
        <div className="mt-2 flex h-40 items-end gap-2 border-b border-black/25">
          {bars.map(([name, v]) => (
            <div key={name} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end">
              <span className="mb-1 text-xs font-semibold text-ink">{v}</span>
              <span className="w-full max-w-14 rounded-t bg-teal" style={{ height: `${(v / max) * 82}%` }} />
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex gap-2">
          {bars.map(([name]) => <span key={name} className="min-w-0 flex-1 text-center text-[11px] leading-tight text-muted">{view === "expand" ? name.slice(5) : name}</span>)}
        </div>
        {/* Both levels stay on the axis: the year under its quarters. */}
        {view === "expand" && (
          <div className="mt-1.5 flex gap-2">
            {["2013", "2014", "2015", "2016"].map((year) => <span key={year} className="flex-1 border-t border-black/25 pt-1 text-center text-xs font-semibold text-ink">{year}</span>)}
          </div>
        )}
      </div>
      <p className={caption}>{text}</p>
    </Demo>
  );
}

function Table({ head, rows, dim, title, onRow }: { head: string[]; rows: (string | number)[][]; dim?: (row: (string | number)[]) => boolean; title?: string; onRow?: (row: (string | number)[]) => void }) {
  return (
    <div className="min-w-0 overflow-x-auto rounded-xl border border-black/10">
      {title && <p className="border-b border-black/10 bg-teal/10 px-3 py-1.5 text-sm font-semibold text-teal-dark">{title}</p>}
      <table className="w-full text-left text-xs sm:text-sm">
        <thead>
          <tr className="border-b border-black/10">{head.map((h) => <th key={h} className="px-3 py-1.5 font-semibold text-ink">{h}</th>)}</tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.join("|")} className={`border-b border-black/[0.05] transition last:border-0 ${dim?.(r) ? "opacity-25" : ""}`}>
              {r.map((c, i) => (
                <td key={i} className="whitespace-nowrap px-3 py-1.5 text-ink/85">
                  {onRow && i === 0 ? (
                    <button type="button" onClick={() => onRow(r)} className="font-medium text-teal-dark underline underline-offset-2">{c}</button>
                  ) : c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const APPLIED: { name: string; head: string[]; rows: (string | number)[][]; text: string }[] = [
  { name: "Source", head: ["ID commande", "Commande", "Expédition"], rows: [["C-101", "1/13/2026", "1/15/2026"], ["C-102", "1/14/2026", "1/18/2026"], ["C-103", "2/3/2026", "2/9/2026"]], text: "Les dates arrivent en texte, au format américain (mois/jour/année)." },
  { name: "Type modifié", head: ["ID commande", "Commande", "Expédition"], rows: [["C-101", "13/01/2026", "15/01/2026"], ["C-102", "14/01/2026", "18/01/2026"], ["C-103", "03/02/2026", "09/02/2026"]], text: "Avec les paramètres régionaux « Anglais (États-Unis) », Power Query comprend le bon jour et le bon mois." },
  { name: "Délai ajouté", head: ["ID commande", "Commande", "Expédition", "Délai"], rows: [["C-101", "13/01/2026", "15/01/2026", 2], ["C-102", "14/01/2026", "18/01/2026", 4], ["C-103", "03/02/2026", "09/02/2026", 6]], text: "Une colonne personnalisée calcule le nombre de jours entre les deux dates." },
  { name: "Statut ajouté", head: ["ID commande", "Commande", "Expédition", "Délai", "Statut"], rows: [["C-101", "13/01/2026", "15/01/2026", 2, "Dans les temps"], ["C-102", "14/01/2026", "18/01/2026", 4, "En retard"], ["C-103", "03/02/2026", "09/02/2026", 6, "Hors délai"]], text: "Une colonne conditionnelle traduit le délai en statut." },
];

export function AppliedSteps() {
  const [i, setI] = useState(0);
  const s = APPLIED[i];
  return (
    <Demo>
      <div className="flex flex-col gap-4 sm:flex-row-reverse">
        <div className="shrink-0 sm:w-44">
          <p className="text-sm font-semibold text-ink">Étapes appliquées</p>
          <ol className="mt-2 flex flex-col gap-1">
            {APPLIED.map((a, n) => (
              <li key={a.name}>
                <button type="button" aria-pressed={n === i} onClick={() => setI(n)} className={`w-full rounded-lg px-3 py-1.5 text-left text-sm transition ${n === i ? "bg-teal/15 font-semibold text-teal-dark" : "text-ink/75 hover:bg-black/[0.04]"}`}>
                  {a.name}
                </button>
              </li>
            ))}
          </ol>
        </div>
        <div className="min-w-0 flex-1"><Table head={s.head} rows={s.rows} /></div>
      </div>
      <p className={caption}>{s.text}</p>
    </Demo>
  );
}

// The four tables around Achats: where they sit, and the row of Achats their key points to.
// Positions in px from the top of the drawing (352 px high), so the lines meet the rows.
const STAR = [
  { name: "Clients", id: "ID client", fact: "ID client", fields: "Nom, segment", side: "left", y: 68, row: 108, color: "#3a7d8c", text: "Un client, plusieurs achats : `ID client` est unique ici, et se répète dans Achats.", icon: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20c.6-4 3.4-6 7-6s6.4 2 7 6" /></> },
  { name: "Produits", id: "ID produit", fact: "ID produit", fields: "Nom, catégorie", side: "right", y: 68, row: 148, color: "#c2740c", text: "Un produit, vendu plusieurs fois : son nom et sa catégorie ne sont écrits qu'ici.", icon: <><path d="M12 3.5 20 7.7v8.6l-8 4.2-8-4.2V7.7z" /><path d="M4 7.7l8 4.3 8-4.3M12 12v8.5" /></> },
  { name: "Géographie", id: "ID_Ville", fact: "ID_Ville", fields: "Ville, pays, zone", side: "left", y: 284, row: 188, color: "#1d8f69", text: "Une ville, plusieurs achats : on filtre un pays, et seules ses ventes restent.", icon: <><path d="M12 21s6.5-6 6.5-11a6.5 6.5 0 0 0-13 0c0 5 6.5 11 6.5 11z" /><circle cx="12" cy="10" r="2.3" /></> },
  { name: "Calendrier", id: "Date", fact: "Date de commande", fields: "Mois, trimestre, année", side: "right", y: 284, row: 228, color: "#6a5fb0", text: "Un jour, plusieurs achats : `Date` donne le mois, le trimestre et l'année de chaque vente.", icon: <><rect x="4" y="5.5" width="16" height="14.5" rx="2" /><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" /></> },
] as const;

/** Achats in the middle, one line per relationship: a click on a table lights the key that links it. */
export function StarSchema() {
  const [pick, setPick] = useState<number | null>(null);
  const icon = (art: ReactNode) => (
    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{art}</svg>
  );
  const off = (i: number) => pick !== null && pick !== i;
  const end = "absolute hidden h-5 w-5 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border bg-white font-mono text-xs font-bold transition sm:flex";
  return (
    <Demo>
      <div className="relative grid grid-cols-2 gap-3 sm:block sm:h-[352px]">
        <svg viewBox="0 0 100 352" preserveAspectRatio="none" className="absolute inset-0 hidden h-full w-full sm:block" fill="none" aria-hidden="true">
          {STAR.map((d, i) => (
            <path key={d.name} d={d.side === "left" ? `M27 ${d.y}H32.5V${d.row}H37` : `M73 ${d.y}H67.5V${d.row}H63`} stroke={d.color} strokeWidth={pick === i ? 3 : 1.75} vectorEffect="non-scaling-stroke" strokeLinejoin="round" className={`transition ${off(i) ? "opacity-20" : ""}`} />
          ))}
        </svg>
        <div className="col-span-2 overflow-hidden rounded-2xl border-2 border-ink/15 bg-white shadow-sm sm:absolute sm:top-8 sm:left-[37%] sm:h-72 sm:w-[26%]">
          <div className="flex h-[54px] items-center justify-center gap-2 border-b border-black/10 bg-ink/[0.05] text-ink">
            {icon(<path d="M6 3.5h12v17l-3-2-3 2-3-2-3 2zM9 8.5h6M9 12.5h6" />)}
            <span className="font-display font-semibold">Achats</span>
          </div>
          {STAR.map((d, i) => (
            <p key={d.name} className={`flex h-10 items-center justify-center gap-2 border-b border-black/[0.06] px-2 font-mono text-xs transition ${off(i) ? "opacity-30" : ""}`} style={{ backgroundColor: pick === i ? `${d.color}26` : undefined }}>
              <span className="h-2 w-2 shrink-0 rounded-full" style={{ backgroundColor: d.color }} />
              <span className="whitespace-nowrap text-ink">{d.fact}</span>
            </p>
          ))}
          <p className="flex h-[70px] flex-col items-center justify-center text-center text-xs text-ink/80">
            <span className="font-semibold text-ink">Table de faits</span>
            Montant, quantité, profit
          </p>
        </div>
        {STAR.map((d, i) => (
          <button
            key={d.name}
            type="button"
            aria-pressed={pick === i}
            onClick={() => setPick(pick === i ? null : i)}
            className={`overflow-hidden rounded-2xl border bg-white text-center shadow-sm transition hover:shadow-md sm:absolute sm:h-[120px] sm:w-[27%] ${d.side === "left" ? "sm:left-0" : "sm:right-0"} ${d.y < 176 ? "sm:top-2" : "sm:bottom-2"} ${off(i) ? "opacity-50" : ""}`}
            style={{ borderColor: pick === i ? d.color : `${d.color}66` }}
          >
            <span className="flex h-10 items-center justify-center gap-2" style={{ backgroundColor: d.color, color: "#fff" }}>
              {icon(d.icon)}
              <span className="font-display text-sm font-semibold">{d.name}</span>
            </span>
            <span className="flex h-20 flex-col items-center justify-center gap-1 px-2">
              <span className="font-mono text-xs font-semibold text-ink">{d.id}</span>
              <span className="text-xs text-ink/75">{d.fields}</span>
            </span>
          </button>
        ))}
        {STAR.map((d, i) => (
          <Fragment key={d.name}>
            <span className={`${end} ${off(i) ? "opacity-20" : ""}`} style={{ left: d.side === "left" ? "29.3%" : "70.7%", top: d.y, color: d.color, borderColor: d.color }} aria-hidden="true">1</span>
            <span className={`${end} ${off(i) ? "opacity-20" : ""}`} style={{ left: d.side === "left" ? "34.9%" : "65.1%", top: d.row, color: d.color, borderColor: d.color }} aria-hidden="true"><span className="translate-y-[2px]">*</span></span>
          </Fragment>
        ))}
      </div>
      <p className={caption} aria-live="polite">{pick === null ? <>Clique sur une table : la clé qui la relie à Achats s'allume.<span className="hidden sm:inline"> 1 = une seule fois, * = plusieurs fois.</span></> : tr(STAR[pick].text).replaceAll("`", "")}</p>
    </Demo>
  );
}

const SALES: [string, string, number][] = [["Tomate", "France", 150], ["Carotte", "France", 90], ["Salade", "France", 120], ["Tomate", "Espagne", 130], ["Patate", "Espagne", 110], ["Salade", "Algérie", 90], ["Patate", "Algérie", 30]];
const GEO: [string, string][] = [["France", "Europe"], ["Espagne", "Europe"], ["Algérie", "Afrique"], ["Chine", "Asie"]];

export function FilterDirection() {
  const [sense, setSense] = useState<"one" | "both">("one");
  const [pick, setPick] = useState<{ from: "geo" | "sales"; value: string } | null>(null);
  const countries = pick?.from === "sales" ? SALES.filter((r) => r[0] === pick.value).map((r) => r[1]) : null;
  const dimGeo = (r: (string | number)[]) => (pick?.from === "geo" ? r[0] !== pick.value : countries && sense === "both" ? !countries.includes(String(r[0])) : false);
  const dimSales = (r: (string | number)[]) => (pick ? (pick.from === "geo" ? r[1] !== pick.value : r[0] !== pick.value) : false);
  const about = (sentence: string) => tr(sentence).replace("{x}", tr(pick!.value));
  const text = !pick
    ? "Clique sur un pays à gauche, puis sur un produit à droite, et regarde ce que l'autre table devient."
    : pick.from === "geo"
      ? about(pick.value === "Chine" ? "{x} filtre la table Ventes : aucune ligne, la Chine n'a rien vendu. C'est le cas dans les deux sens de relation." : "{x} filtre la table Ventes. C'est le cas dans les deux sens de relation.")
      : sense === "one"
        ? about("{x} filtre Ventes, mais la table Géo ne bouge pas : le filtre ne remonte pas.")
        : about("{x} filtre aussi la table Géo : le filtre circule dans les deux sens.");
  return (
    <Demo>
      <Choices label="Sens du filtre" value={sense} onChange={setSense} options={[["one", "Sens simple"], ["both", "Bidirectionnel"]]} />
      <div className="grid gap-3 sm:grid-cols-[1fr_auto_1.3fr] sm:items-center">
        <Table title="Géo (1)" head={["Pays", "Continent"]} rows={GEO} dim={dimGeo} onRow={(r) => setPick({ from: "geo", value: String(r[0]) })} />
        <span className="flex justify-center py-2 sm:py-0"><FlowArrow both={sense === "both"} /></span>
        <Table title="Ventes (*)" head={["Produit", "Pays", "Vente"]} rows={SALES} dim={dimSales} onRow={(r) => setPick({ from: "sales", value: String(r[0]) })} />
      </div>
      <p className={caption} aria-live="polite">{text}</p>
      {pick && <button type="button" onClick={() => setPick(null)} className="w-fit text-sm font-medium text-teal-dark underline underline-offset-2">Effacer la sélection</button>}
    </Demo>
  );
}

const ORDERS: [string, string, number, number][] = [["Bureau", "France", 400, 2], ["Lampe", "France", 90, 3], ["Chaise", "Espagne", 240, 4], ["Lampe", "Italie", 60, 2]];

export function MeasureContext() {
  const [country, setCountry] = useState<"all" | "France" | "Espagne" | "Italie">("all");
  const kept = ORDERS.filter((r) => country === "all" || r[1] === country);
  return (
    <Demo>
      <Choices label="Segment Pays" value={country} onChange={setCountry} options={[["all", "Tous les pays"], ["France", "France"], ["Espagne", "Espagne"], ["Italie", "Italie"]]} />
      <div className="grid gap-4 sm:grid-cols-[1.7fr_1fr] sm:items-center">
        <Table title="Colonne calculée : Prix unitaire" head={["Produit", "Pays", "Ventes", "Qté", "Prix unitaire"]} rows={ORDERS.map((r) => [...r, r[2] / r[3]])} dim={(r) => country !== "all" && r[1] !== country} />
        <div className="rounded-xl border border-teal/40 bg-teal/[0.07] px-4 py-5 text-center">
          <p className="text-sm font-semibold text-ink">Mesure : Total ventes</p>
          <p className="font-display text-4xl font-bold text-ink" aria-live="polite">{`${kept.reduce((n, r) => n + r[2], 0)} €`}</p>
        </div>
      </div>
      <p className={caption}>Le prix unitaire est calculé une fois par ligne et ne change plus. La mesure, elle, se recalcule à chaque sélection.</p>
    </Demo>
  );
}
