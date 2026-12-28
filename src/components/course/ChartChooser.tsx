/** @jsxImportSource ../../lib/words */
import { useState, type ReactNode } from "react";
import PickTiles from "./PickTiles";
import { smoothPath } from "./smooth";

// "What do you want to show?": six needs, and for each one the right chart
// drawn with made-up figures, why it works, and the mistake to avoid.
// The drawings are functions: their words follow the language in use.

type Need = "compare" | "time" | "part" | "link" | "one" | "map";

const label = "fill-ink/75";
const quiet = "fill-muted";

/* ---------- The six charts, all in a 400 x 220 box ---------- */

const STORES: [string, number][] = [["Paris", 48], ["Lyon", 39], ["Lille", 31], ["Nantes", 22], ["Nice", 14]];
const Compare = () => (
  <>
    {STORES.map(([name, v], i) => (
      <g key={name}>
        <text x="62" y={34 + i * 40} textAnchor="end" fontSize="13" className={label}>{name}</text>
        <rect x="74" y={18 + i * 40} width={v * 5.4} height="24" rx="4" className={i ? "fill-teal/35" : "fill-teal"} />
        <text x={82 + v * 5.4} y={35 + i * 40} fontSize="13" fontWeight={i ? 500 : 700} className={i ? label : "fill-teal-dark"}>{`${v} k€`}</text>
      </g>
    ))}
  </>
);

const VISITS = [18, 21, 20, 26, 25, 33, 38, 47];
const VISIT_MONTHS = ["Janv.", "Févr.", "Mars", "Avr.", "Mai", "Juin", "Juil.", "Août"];
const visitPoints = VISITS.map((v, i): [number, number] => [28 + i * 45, 186 - v * 3.3]);
const Time = () => (
  <>
    <defs>
      <linearGradient id="chooser-time" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="var(--color-teal)" stopOpacity="0.25" />
        <stop offset="1" stopColor="var(--color-teal)" stopOpacity="0" />
      </linearGradient>
    </defs>
    <path d="M28 186H343" className="stroke-ink/20" />
    <path d={`${smoothPath(visitPoints)}L343 186L28 186Z`} fill="url(#chooser-time)" />
    <path d={smoothPath(visitPoints)} fill="none" className="stroke-teal" strokeWidth="3" strokeLinecap="round" />
    <circle cx="343" cy={visitPoints[7][1]} r="5" className="fill-white stroke-teal" strokeWidth="2.6" />
    <text x="354" y={visitPoints[7][1] + 5} fontSize="15" fontWeight="700" className="fill-teal-dark">47k</text>
    <text x="28" y={visitPoints[0][1] - 12} textAnchor="middle" fontSize="13" className={label}>18k</text>
    {VISIT_MONTHS.map((m, i) => <text key={m} x={28 + i * 45} y="206" textAnchor="middle" fontSize="11.5" className={quiet}>{m}</text>)}
  </>
);

const PAYMENTS: [string, number[]][] = [["2024", [50, 20, 30]], ["2025", [56, 24, 20]], ["2026", [62, 27, 11]]];
const PART_FILL = ["fill-teal", "fill-teal/45", "fill-ink/15"];
const Part = () => (
  <>
    {["Carte", "Mobile", "Espèces"].map((name, k) => (
      <g key={name}>
        <rect x={56 + k * 92} y="12" width="12" height="12" rx="3" className={PART_FILL[k]} />
        <text x={74 + k * 92} y="22.5" fontSize="12.5" className={label}>{name}</text>
      </g>
    ))}
    {PAYMENTS.map(([year, shares], i) => (
      <g key={year}>
        <text x="44" y={71 + i * 56} textAnchor="end" fontSize="13" className={label}>{year}</text>
        {shares.map((v, k) => {
          const x = 56 + shares.slice(0, k).reduce((a, b) => a + b, 0) * 3.3;
          return (
            <g key={k}>
              <rect x={x} y={48 + i * 56} width={v * 3.3 - 2} height="36" rx="3" className={PART_FILL[k]} />
              <text x={x + (v * 3.3 - 2) / 2} y={70.5 + i * 56} textAnchor="middle" fontSize="12.5" fontWeight="600" {...(k === 0 ? { fill: "#ffffff" } : { className: "fill-ink" })}>{`${v} %`}</text>
            </g>
          );
        })}
      </g>
    ))}
  </>
);

const DOTS = [[70, 42], [92, 58], [104, 36], [126, 66], [140, 84], [158, 60], [176, 92], [196, 82], [212, 112], [232, 96], [250, 128], [272, 116], [290, 148], [314, 136], [336, 164]];
const Link = () => (
  <>
    <path d="M46 14V186H384" fill="none" className="stroke-ink/25" strokeLinecap="round" />
    <path d="M58 36 352 166" className="stroke-brown" strokeWidth="1.6" strokeDasharray="4 5" />
    {DOTS.map(([x, y]) => <circle key={x} cx={x} cy={y} r="6.5" className="fill-teal/60 stroke-teal" strokeWidth="1.4" />)}
    <text x="384" y="207" textAnchor="end" fontSize="12.5" className={quiet}>Remise accordée</text>
    <text x="34" y="18" textAnchor="end" transform="rotate(-90 34 18)" fontSize="12.5" className={quiet}>Profit</text>
  </>
);

const One = () => (
  <>
    <rect x="52" y="22" width="296" height="176" rx="16" className="fill-white stroke-ink/12" strokeWidth="1.4" />
    <text x="78" y="58" fontSize="13.5" className={quiet}>Chiffre d'affaires</text>
    <text x="78" y="106" fontSize="42" fontWeight="700" className="fill-ink">1,2 M€</text>
    <rect x="230" y="78" width="66" height="24" rx="12" className="fill-green/12" />
    <path d="M243 95V85.5M239.4 89l3.6-3.6 3.6 3.6" fill="none" className="stroke-green-ink" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    <text x="254" y="94.5" fontSize="12.5" fontWeight="600" className="fill-green-ink">+8 %</text>
    {[14, 18, 16, 22, 20, 26, 30, 36].map((h, i) => <rect key={i} x={78 + i * 31} y={176 - h} width="22" height={h} rx="3" className={i === 7 ? "fill-teal" : "fill-teal/30"} />)}
  </>
);

// Outline of France from a few towns and capes, as [longitude, latitude].
const at = ([lon, lat]: number[]): [number, number] => [Math.round((98 + (lon + 5) * 15.8) * 10) / 10, Math.round((6 + (51.2 - lat) * 23) * 10) / 10];
const BORDER = [[2.4, 51], [1.7, 50.8], [1.5, 50.1], [0.2, 49.6], [-0.2, 49.3], [-1.2, 49.4], [-1.7, 49.7], [-1.5, 48.6], [-3, 48.8], [-4.7, 48.5], [-4.4, 47.9], [-2.8, 47.5], [-2, 47], [-1.2, 46.1], [-1.2, 44.6], [-1.6, 43.4], [0.2, 42.7], [1.6, 42.5], [3.1, 42.45], [3.2, 43.2], [4.6, 43.4], [6.1, 43.05], [7.4, 43.75], [6.9, 44.6], [7, 45.6], [6.2, 46.3], [7, 47.4], [7.6, 47.6], [8.1, 48.9], [6.4, 49.45], [4.9, 50], [3.4, 50.6]];
const TOWNS: [string, number, number, number][] = [["Paris", 2.35, 48.86, 17], ["Lyon", 4.84, 45.76, 12], ["Lille", 3.06, 50.4, 9], ["Nantes", -1.2, 47.2, 7], ["Nice", 6.7, 43.95, 5]];
const Territory = () => (
  <>
    <path d={`M${BORDER.map((p) => at(p).join(" ")).join("L")}Z`} className="fill-teal/12 stroke-teal/45" strokeWidth="1.5" strokeLinejoin="round" />
    {TOWNS.map(([name, lon, lat, r]) => {
      const [x, y] = at([lon, lat]);
      return (
        <g key={name}>
          <circle cx={x} cy={y} r={r} className="fill-teal/75 stroke-white" strokeWidth="1.5" />
          <text x={x + r + 5} y={y + 4.5} fontSize="12.5" fontWeight="600" className="fill-ink">{name}</text>
        </g>
      );
    })}
  </>
);

/* ---------- The needs ---------- */

const NEEDS: Record<Need, { label: string; icon: ReactNode; question: string; chart: string; why: string; avoid: string; draw: () => ReactNode }> = {
  compare: {
    label: "Comparer", question: "Quel magasin vend le plus ?", chart: "Barres horizontales, triées",
    why: "L'œil compare très bien des longueurs, et les noms longs restent lisibles.", avoid: "Un graphique en secteurs avec beaucoup de parts.",
    icon: <path d="M4 5h16M4 12h11M4 19h6" />, draw: Compare,
  },
  time: {
    label: "Évolution", question: "Les visites augmentent-elles ?", chart: "Courbe",
    why: "Le temps va de gauche à droite : la pente se lit d'un coup.", avoid: "Plus de quatre ou cinq courbes de couleurs différentes sur le même graphique.",
    icon: <path d="m3 17 6-6 4 4 8-9" />, draw: Time,
  },
  part: {
    label: "Répartition", question: "Quelle part pour chaque paiement ?", chart: "Barres empilées à 100 %, ou anneau",
    why: "On voit la part de chacun dans le total. L'anneau convient pour deux ou trois parts.", avoid: "Un anneau avec des valeurs négatives : il ne sait pas les afficher.",
    icon: <><circle cx="12" cy="12" r="8.5" /><path d="M12 3.5V12l6.5 5.5" /></>, draw: Part,
  },
  link: {
    label: "Lien", question: "La remise fait-elle baisser le profit ?", chart: "Nuage de points",
    why: "Chaque point croise deux mesures, par exemple la remise et le profit.", avoid: "Conclure trop vite : une corrélation ne prouve pas une cause.",
    icon: <><circle cx="6" cy="17" r="2" /><circle cx="11" cy="11" r="2" /><circle cx="17" cy="14" r="2" /><circle cx="18" cy="6" r="2" /></>, draw: Link,
  },
  one: {
    label: "Chiffre clé", question: "Où en est-on cette année ?", chart: "Carte (KPI)",
    why: "Un grand chiffre avec sa comparaison : le message passe en une seconde.", avoid: "Une carte sans aucun point de comparaison.",
    icon: <><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M8 10l2-1.2V15M14 9h3l-2 6" /></>, draw: One,
  },
  map: {
    label: "Territoire", question: "Où se trouvent les ventes ?", chart: "Carte géographique",
    why: "Utile quand la position explique quelque chose, comme pour les pompes de John Snow.", avoid: "Une carte juste pour classer des pays : des barres seront plus claires.",
    icon: <><path d="M12 21s7-6.2 7-11.5a7 7 0 0 0-14 0C5 14.8 12 21 12 21Z" /><circle cx="12" cy="9.5" r="2.5" /></>, draw: Territory,
  },
};

const Advice = ({ good, title, text }: { good: boolean; title: string; text: string }) => (
  <div className="flex gap-3">
    <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${good ? "bg-green/12 text-green-ink" : "bg-red-500/10 text-danger-ink"}`}>
      <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={good ? "m4 8.4 2.7 2.7L12 5.6" : "m5 5 6 6M11 5l-6 6"} />
      </svg>
    </span>
    <div className="min-w-0 text-[0.9375rem] leading-relaxed">
      <p className="font-semibold text-ink">{title}</p>
      <p className="text-ink/80">{text}</p>
    </div>
  </div>
);

export default function ChartChooser() {
  const [need, setNeed] = useState<Need>("compare");
  const n = NEEDS[need];
  const Draw = n.draw;
  return (
    <div data-no-zone className="@container rounded-2xl border border-black/10 bg-white p-5 shadow-sm sm:p-6">
      <p className="font-display text-lg font-medium text-ink">Que veux-tu montrer ?</p>
      <div className="mt-4">
        <PickTiles
          label="Que veux-tu montrer ?"
          value={need}
          onChange={setNeed}
          options={(Object.keys(NEEDS) as Need[]).map((k) => ({
            key: k,
            label: NEEDS[k].label,
            icon: <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{NEEDS[k].icon}</svg>,
          }))}
        />
      </div>
      <div key={need} className="mt-5 grid animate-[course-step-in_.25s_ease-out] items-center gap-6 @min-[720px]:grid-cols-[1.1fr_1fr] @min-[720px]:gap-8">
        <figure className="rounded-xl bg-teal/[0.05] px-4 pt-4 pb-3">
          <figcaption className="text-center text-sm font-medium text-ink/75">{n.question}</figcaption>
          <svg viewBox="0 0 400 220" className="mt-2 block h-auto w-full" role="img" aria-label={n.chart}><Draw /></svg>
        </figure>
        <div className="flex flex-col gap-4 @min-[720px]:min-h-[15rem] @min-[720px]:justify-center">
          <p className="font-display text-xl font-semibold text-ink">{n.chart}</p>
          <Advice good title="Pourquoi ça marche" text={n.why} />
          <Advice good={false} title="À éviter" text={n.avoid} />
        </div>
      </div>
    </div>
  );
}
