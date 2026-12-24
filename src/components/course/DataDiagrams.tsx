import { useState, type ReactNode } from "react";
import { FlowArrow } from "./Arrows";

// Diagrams of the Power BI course. Most of them are small demos to click on
// (filters, relationships, chart clean-up…): seeing it move replaces several
// slides of explanation. All the figures are made up.

const card = "rounded-2xl border border-black/10 bg-white shadow-sm";
const caption = "text-sm leading-relaxed text-ink/80";

/** Row of choices, one active at a time. */
export function Choices<K extends string>({ options, value, onChange, label }: { options: [K, string][]; value: K; onChange: (k: K) => void; label: string }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map(([key, text]) => (
        <button
          key={key}
          type="button"
          aria-pressed={value === key}
          onClick={() => onChange(key)}
          className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${
            value === key ? "border-teal bg-teal/15 text-teal-dark" : "border-black/12 text-ink/75 hover:border-teal/50"
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

export function Demo({ children }: { children: ReactNode }) {
  return <div data-no-zone className={`${card} flex flex-col gap-4 p-5`}>{children}</div>;
}

/* ---------- Storytelling and design ---------- */

export function Iceberg() {
  const under = ["Recueillir le besoin métier", "Collecter et relier les sources", "Nettoyer les données", "Construire le modèle", "Écrire les calculs"];
  return (
    <div className={`${card} overflow-hidden`}>
      <div className="px-5 py-5 text-center">
        <p className="mx-auto w-fit rounded-xl border border-teal/40 bg-teal/[0.07] px-5 py-2.5 font-display font-semibold text-ink">Le rapport</p>
        <p className="mt-2 text-xs text-muted">Ce que tes utilisateurs voient</p>
      </div>
      <svg viewBox="0 0 400 12" preserveAspectRatio="none" className="block h-3 w-full fill-teal/15" aria-hidden="true">
        <path d="M0 12V6q25-9 50 0t50 0 50 0 50 0 50 0 50 0 50 0 50 0v6z" />
      </svg>
      <div className="bg-teal/15 px-5 pb-5 pt-3 text-center">
        <ul className="flex flex-wrap justify-center gap-2">
          {under.map((x) => (
            <li key={x} className="rounded-xl bg-white px-3.5 py-2 text-sm font-medium text-ink shadow-sm">{x}</li>
          ))}
        </ul>
        <p className="mt-3 text-xs text-ink/75">Ce qui prend l'essentiel du temps</p>
      </div>
    </div>
  );
}

const DIGITS = ["7382951604", "1957403826", "4031879512", "8256190473", "3749025681", "5180647392", "9423718056"];
const SIXES = DIGITS.join("").split("").filter((d) => d === "6").length;

export function CountSixes() {
  const [on, setOn] = useState(false);
  return (
    <Demo>
      <p className="font-display font-medium text-ink">Combien de 6 vois-tu ?</p>
      <div className="mx-auto font-mono text-xl leading-9 tracking-[0.45em] sm:text-2xl sm:leading-10" aria-label="Grille de chiffres">
        {DIGITS.map((row) => (
          <div key={row}>
            {row.split("").map((d, i) => (
              <span key={i} className={on ? (d === "6" ? "font-bold text-brown-ink" : "text-ink/30") : "text-ink"}>{d}</span>
            ))}
          </div>
        ))}
      </div>
      <button type="button" onClick={() => setOn(!on)} className="mx-auto rounded-full border border-teal/40 px-4 py-1.5 text-sm font-medium text-teal-dark transition hover:bg-teal/10">
        {on ? "Retirer la couleur" : "Mettre les 6 en couleur"}
      </button>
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

export function Gestalt() {
  const dot = (x: number, y: number, cls = "fill-teal") => <circle key={`${x}-${y}`} cx={x} cy={y} r="5" className={cls} />;
  const grid = (xs: number[], ys: number[], cls?: (i: number) => string) => xs.flatMap((x, i) => ys.map((y) => dot(x, y, cls?.(i))));
  const items: [string, string, ReactNode][] = [
    ["Proximité", "Ce qui est proche va ensemble. Place chaque titre près de son graphique.", grid([20, 36, 52, 84, 100, 116], [22, 38, 54])],
    ["Similarité", "Ce qui se ressemble va ensemble. Garde la même couleur pour la même donnée, sur toutes les pages.", grid([28, 48, 68, 88, 108], [22, 38, 54], (i) => (i % 2 ? "fill-brown" : "fill-teal"))],
    ["Région commune", "Ce qui partage un cadre ou un fond forme un groupe. Réunis tes indicateurs dans une même zone.", (
      <>
        <rect x="16" y="10" width="54" height="56" rx="8" className="fill-teal/15 stroke-teal/50" />
        {grid([32, 54, 86, 108], [24, 38, 52])}
      </>
    )],
    ["Continuité", "L'œil suit les alignements. Range tes visuels sur une grille.", (
      <>{[16, 30, 44, 58, 72, 86, 100, 114].map((x, i) => dot(x, 38 + Math.round(18 * Math.sin(i * 0.8))))}</>
    )],
    ["Clôture", "Le cerveau complète une forme inachevée. Inutile de tout encadrer.", (
      <circle key="ring" cx="68" cy="38" r="24" fill="none" strokeWidth="5" strokeDasharray="26 12" className="stroke-teal" />
    )],
    ["Figure et fond", "L'œil sépare le sujet du décor. Fond neutre, donnée importante en couleur.", (
      <>
        {[18, 38, 78, 98].map((x, i) => <rect key={x} x={x} y={[38, 30, 34, 42][i]} width="14" height={[28, 36, 32, 24][i]} rx="2" className="fill-black/15" />)}
        <rect x="58" y="12" width="14" height="54" rx="2" className="fill-teal" />
      </>
    )],
  ];
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(([title, text, art]) => (
        <li key={title} className={`${card} p-4`}>
          <svg viewBox="0 0 136 76" className="h-24 w-full" aria-hidden="true">{art}</svg>
          <p className="mt-2 font-display font-semibold text-ink">{title}</p>
          <p className="mt-1 text-sm leading-relaxed text-ink/80">{text}</p>
        </li>
      ))}
    </ul>
  );
}

export function KpiContext() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className={`${card} p-5`}>
        <p className="text-xs font-semibold text-muted">Avant</p>
        <div className="mt-3 rounded-xl border-4 border-amber bg-amber/20 px-4 py-4 text-center">
          <p className="font-display text-3xl font-bold text-ink">27</p>
          <p className="text-sm text-ink/80">Commandes</p>
        </div>
        <p className={`${caption} mt-3`}>27, c'est bien ou pas ? Impossible à dire, et le cadre attire plus l'œil que le chiffre.</p>
      </div>
      <div className={`${card} p-5`}>
        <p className="text-xs font-semibold text-muted">Après</p>
        <div className="mt-3 px-1 py-2">
          <p className="text-sm text-muted">Commandes du jour</p>
          <p className="font-display text-4xl font-bold text-ink">27</p>
          <p className="mt-1 text-sm text-ink/80"><b className="font-semibold text-green-ink">+10 %</b> par rapport à hier, objectif 25</p>
        </div>
        <p className={`${caption} mt-3`}>Le chiffre, une comparaison, un objectif : on sait tout de suite que la journée est bonne.</p>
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

type Need = "compare" | "time" | "part" | "link" | "one" | "map";
const NEEDS: Record<Need, { label: string; chart: string; why: string; avoid: string; art: ReactNode }> = {
  compare: {
    label: "Comparer", chart: "Barres horizontales, triées", why: "L'œil compare très bien des longueurs, et les noms longs restent lisibles.", avoid: "Un graphique en secteurs avec beaucoup de parts.",
    art: <>{[90, 70, 52, 30].map((w, i) => <rect key={w} x="12" y={10 + i * 17} width={w} height="11" rx="2" className={i ? "fill-teal/40" : "fill-teal"} />)}</>,
  },
  time: {
    label: "Montrer une évolution", chart: "Courbe", why: "Le temps va de gauche à droite : la pente se lit d'un coup.", avoid: "Plus de quatre ou cinq courbes de couleurs différentes sur le même graphique.",
    art: <path d="M10 62 34 48 56 54 80 30 106 34 126 14" fill="none" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" className="stroke-teal" />,
  },
  part: {
    label: "Montrer une répartition", chart: "Barres empilées à 100 %, ou anneau", why: "On voit la part de chacun dans le total. L'anneau convient pour deux ou trois parts.", avoid: "Un anneau avec des valeurs négatives : il ne sait pas les afficher.",
    art: <><rect x="10" y="26" width="62" height="24" className="fill-teal" /><rect x="74" y="26" width="34" height="24" className="fill-teal/50" /><rect x="110" y="26" width="16" height="24" className="fill-teal/25" /></>,
  },
  link: {
    label: "Chercher un lien", chart: "Nuage de points", why: "Chaque point croise deux mesures, par exemple la remise et le profit.", avoid: "Conclure trop vite : une corrélation ne prouve pas une cause.",
    art: <>{[[18, 58], [32, 50], [40, 56], [54, 42], [66, 44], [78, 32], [92, 34], [104, 20], [118, 18]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4.5" className="fill-teal/70" />)}</>,
  },
  one: {
    label: "Donner un chiffre clé", chart: "Carte (KPI)", why: "Un grand chiffre avec sa comparaison : le message passe en une seconde.", avoid: "Une carte sans aucun point de comparaison.",
    art: <><text x="68" y="42" textAnchor="middle" fontSize="30" fontWeight="700" className="fill-ink">1,2 M€</text><text x="68" y="62" textAnchor="middle" fontSize="13" className="fill-muted">+8 % sur un an</text></>,
  },
  map: {
    label: "Situer sur un territoire", chart: "Carte géographique", why: "Utile quand la position explique quelque chose, comme pour les pompes de John Snow.", avoid: "Une carte juste pour classer des pays : des barres seront plus claires.",
    art: <><path d="M34 16 62 8l34 8 8 24-18 26-34 2-24-20z" className="fill-teal/20 stroke-teal/50" strokeWidth="1.5" /><circle cx="62" cy="32" r="9" className="fill-teal/70" /><circle cx="84" cy="46" r="5" className="fill-teal/70" /></>,
  },
};

export function ChartChooser() {
  const [need, setNeed] = useState<Need>("compare");
  const n = NEEDS[need];
  return (
    <Demo>
      <p className="font-display font-medium text-ink">Que veux-tu montrer ?</p>
      <Choices label="Que veux-tu montrer ?" value={need} onChange={setNeed} options={(Object.keys(NEEDS) as Need[]).map((k) => [k, NEEDS[k].label])} />
      <div className="flex flex-col items-center gap-5 sm:flex-row">
        <svg viewBox="0 0 136 76" className="h-28 w-48 shrink-0" aria-hidden="true">{n.art}</svg>
        <div className="min-w-0">
          <p className="font-display text-lg font-semibold text-ink">{n.chart}</p>
          <p className={`${caption} mt-1`}>{n.why}</p>
          <p className={`${caption} mt-1.5`}><b className="font-semibold text-ink">À éviter : </b>{n.avoid}</p>
        </div>
      </div>
    </Demo>
  );
}

const Y25 = [22, 20, 24, 27, 30, 33, 31, 29, 28, 26, 25, 27];
const Y26 = [24, 23, 38, 47, 52, 55, 54, 51, 50, 48, 47, 50];
const MONTHS = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
const MAKEOVER = [
  ["Départ", "Tout est là, mais rien ne ressort : grille épaisse, légende à part, deux couleurs vives."],
  ["Grille", "On retire la grille : elle n'apporte aucune information."],
  ["Axes", "Moins de repères, des mois courts et horizontaux : plus besoin de pencher la tête."],
  ["Étiquettes", "Le nom est posé au bout de chaque courbe : la légende devient inutile."],
  ["Couleur", "L'année en cours en couleur, l'année précédente en gris. On sait quoi regarder."],
  ["Explication", "On annote ce qui s'est passé : le lecteur n'a plus à deviner."],
  ["Titre", "Le titre donne la conclusion, le sous-titre décrit la mesure, la source est citée."],
] as const;

export function ChartMakeover() {
  const [step, setStep] = useState(0);
  const x = (i: number) => 44 + i * 33;
  const y = (v: number) => 232 - v * 3;
  const line = (d: number[]) => d.map((v, i) => `${i ? "L" : "M"}${x(i)} ${y(v)}`).join("");
  return (
    <Demo>
      <Choices label="Étape" value={String(step)} onChange={(k) => setStep(Number(k))} options={MAKEOVER.map(([name], i) => [String(i), name])} />
      <svg viewBox="0 0 480 300" className="w-full" role="img" aria-label="Visites du site en 2025 et 2026">
        {step < 6 ? (
          <text x="240" y="20" textAnchor="middle" fontSize="15" fontWeight="600" className="fill-ink">Visites 2025-2026</text>
        ) : (
          <>
            <text x="4" y="18" fontSize="17" fontWeight="700" className="fill-ink">La livraison gratuite a presque doublé nos visites</text>
            <text x="4" y="37" fontSize="13" className="fill-muted">Visites du site par mois, en milliers</text>
          </>
        )}
        {(step < 2 ? [0, 10, 20, 30, 40, 50, 60] : [0, 20, 40, 60]).map((v) => (
          <g key={v}>
            {step === 0 && <path d={`M40 ${y(v)}H414`} className="stroke-ink/60" strokeWidth="1.2" />}
            <text x="34" y={y(v) + 4} textAnchor="end" fontSize="12" className={step < 2 ? "fill-ink" : "fill-muted"}>{v}{step >= 2 && v ? "k" : ""}</text>
          </g>
        ))}
        {MONTHS.map((m, i) =>
          step < 2 ? (
            <text key={m} x={x(i)} y="246" fontSize="11" textAnchor="end" transform={`rotate(-55 ${x(i)} 246)`} className="fill-ink">{m}</text>
          ) : i % 2 === 0 ? (
            <text key={m} x={x(i)} y="252" fontSize="12" textAnchor="middle" className="fill-muted">{["Janv.", "", "Mars", "", "Mai", "", "Juil.", "", "Sept.", "", "Nov."][i]}</text>
          ) : null
        )}
        <path d={line(Y25)} fill="none" strokeWidth={step < 4 ? 3 : 2} strokeLinejoin="round" className={step < 4 ? "stroke-amber" : "stroke-ink/30"} />
        <path d={line(Y26)} fill="none" strokeWidth="3" strokeLinejoin="round" className={step < 4 ? "stroke-red-500" : "stroke-teal"} />
        {step < 3 ? (
          <g fontSize="12">
            <rect x="424" y="110" width="12" height="12" className="fill-amber" /><text x="441" y="121" className="fill-ink">2025</text>
            <rect x="424" y="130" width="12" height="12" className="fill-red-500" /><text x="441" y="141" className="fill-ink">2026</text>
          </g>
        ) : (
          <g fontSize="14" fontWeight="600">
            <text x="415" y={y(27) + 5} className="fill-muted">2025</text>
            <text x="415" y={y(50) + 5} className={step < 4 ? "fill-ink" : "fill-teal-dark"}>2026</text>
          </g>
        )}
        {step >= 5 && (
          <g>
            <path d={`M${x(2)} ${y(38) - 7}V74`} className="stroke-ink/50" strokeWidth="1.2" />
            <text x={x(2) - 62} y="56" fontSize="12" className="fill-ink">Mars : livraison</text>
            <text x={x(2) - 62} y="70" fontSize="12" className="fill-ink">gratuite</text>
          </g>
        )}
        {step >= 6 && <text x="4" y="290" fontSize="11" className="fill-muted">Source : statistiques du site, données fictives</text>}
      </svg>
      <p className={caption}>{MAKEOVER[step][1]}</p>
      {step < MAKEOVER.length - 1 && (
        <button type="button" onClick={() => setStep(step + 1)} className="w-fit rounded-full border border-teal/40 px-4 py-1.5 text-sm font-medium text-teal-dark transition hover:bg-teal/10">
          Améliorer encore
        </button>
      )}
    </Demo>
  );
}

/* ---------- The tool ---------- */

export function PbiFlow() {
  const steps: [string, string][] = [["Power Query", "Nettoyer"], ["Modèle", "Relier les tables"], ["DAX", "Calculer"], ["Rapport", "Montrer"]];
  return (
    <div className="flex flex-col items-center gap-1 sm:flex-row sm:justify-between">
      {steps.map(([title, sub], i) => (
        <div key={title} className="contents">
          {i > 0 && <span className="py-1"><FlowArrow /></span>}
          <div className={`w-full flex-1 rounded-2xl border px-3 py-4 text-center shadow-sm ${i === 3 ? "border-teal/40 bg-teal/[0.07]" : "border-black/10 bg-white"}`}>
            <p className="font-display text-[0.95rem] font-semibold text-ink">{title}</p>
            <p className="mt-1 text-xs text-muted">{sub}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

type Zone = "ribbon" | "views" | "canvas" | "filters" | "visuals" | "data" | "pages";
// Position of each zone on the screenshot, in % of its width and height: left, top, right, bottom.
const ZONES: Record<Zone, { name: string; text: string; at: [number, number, number, number] }> = {
  ribbon: { name: "Le ruban", text: "Tous les menus : obtenir des données, transformer, créer une mesure, publier.", at: [0, 4, 100, 19.2] },
  views: { name: "Les vues", text: "Pour passer du rapport aux tables, au modèle, aux requêtes DAX ou au code TMDL.", at: [0, 19.2, 2.9, 38] },
  canvas: { name: "Le canevas", text: "Ta page. C'est ici que tu poses et organises tes visuels.", at: [8.2, 19.2, 78.8, 93.6] },
  filters: { name: "Le volet Filtres", text: "Filtre un visuel, la page ou tout le rapport. Il est replié ici : la petite flèche l'ouvre.", at: [84.2, 19.2, 86.7, 95] },
  visuals: { name: "Le volet Visualisations", text: "Choisis un graphique, place ses champs, puis règle sa mise en forme.", at: [86.7, 19.2, 97.6, 95] },
  data: { name: "Le volet Données", text: "Tes tables, leurs colonnes et tes mesures. Tu les glisses vers un visuel. Il est replié ici, tout à droite.", at: [97.6, 19.2, 100, 95] },
  pages: { name: "Les pages", text: "Un rapport peut en avoir plusieurs, comme les onglets d'Excel.", at: [10, 94, 18.4, 98.8] },
};

export function PbiWindow() {
  const [zone, setZone] = useState<Zone>("canvas");
  const keys = Object.keys(ZONES) as Zone[];
  return (
    <Demo>
      <p className="font-display font-medium text-ink">Clique sur chaque zone de Power BI Desktop</p>
      <div className="relative overflow-hidden rounded-lg border border-black/10">
        <img src="/cours/power-bi/fenetre.webp" width={1500} height={796} alt="La fenêtre de Power BI Desktop, vide" className="block h-auto w-full" />
        {keys.map((key) => {
          const [left, top, right, bottom] = ZONES[key].at;
          return (
            <button
              key={key}
              type="button"
              onClick={() => setZone(key)}
              aria-pressed={zone === key}
              aria-label={ZONES[key].name}
              title={ZONES[key].name}
              style={{ left: `${left}%`, top: `${top}%`, width: `${right - left}%`, height: `${bottom - top}%` }}
              className={`absolute rounded-[3px] transition ${
                zone === key ? "bg-[#e8590c]/15 ring-2 ring-[#e8590c] ring-inset" : "hover:bg-[#e8590c]/10 hover:ring-2 hover:ring-[#e8590c]/50 hover:ring-inset"
              }`}
            />
          );
        })}
      </div>
      <Choices label="Zone de la fenêtre" value={zone} onChange={setZone} options={keys.map((k) => [k, ZONES[k].name])} />
      <p className={caption} aria-live="polite"><b className="font-semibold text-ink">{ZONES[zone].name} : </b>{ZONES[zone].text}</p>
    </Demo>
  );
}

const CATS = ["Mobilier", "Fournitures", "Technologie"] as const;
const BY_COUNTRY: [string, number[]][] = [["France", [30, 45, 25]], ["Espagne", [20, 15, 35]], ["Italie", [25, 10, 15]]];

export function Interactions() {
  const [mode, setMode] = useState<"highlight" | "filter" | "none">("highlight");
  const [cat, setCat] = useState<number | null>(0);
  const totals = CATS.map((_, i) => BY_COUNTRY.reduce((n, [, v]) => n + v[i], 0));
  const text = {
    highlight: "Mise en surbrillance : le total reste visible en clair, la part sélectionnée ressort.",
    filter: "Filtrer : seules les valeurs sélectionnées restent affichées.",
    none: "Aucun : le deuxième visuel ignore ta sélection.",
  }[mode];
  return (
    <Demo>
      <Choices label="Type d'interaction" value={mode} onChange={setMode} options={[["highlight", "Surbrillance"], ["filter", "Filtrer"], ["none", "Aucun"]]} />
      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <p className="text-sm font-semibold text-ink">Ventes par catégorie <span className="font-normal text-muted">(clique sur une barre)</span></p>
          <div className="mt-3 flex flex-col gap-2">
            {CATS.map((c, i) => (
              <button key={c} type="button" aria-pressed={cat === i} onClick={() => setCat(cat === i ? null : i)} className="flex items-center gap-2 rounded text-left text-xs">
                <span className="w-20 shrink-0 text-ink/80">{c}</span>
                <span className={`h-7 rounded-r transition ${cat === null || cat === i ? "bg-teal" : "bg-teal/30"}`} style={{ width: `${totals[i] * 0.65}%` }} />
                <span className="font-semibold text-ink">{totals[i]}</span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="text-sm font-semibold text-ink">Ventes par pays</p>
          <div className="mt-3 flex flex-col gap-2">
            {BY_COUNTRY.map(([name, v]) => {
              const all = v.reduce((a, b) => a + b, 0);
              const part = cat === null || mode === "none" ? all : v[cat];
              return (
                <div key={name} className="flex items-center gap-2 text-xs">
                  <span className="w-14 shrink-0 text-ink/80">{name}</span>
                  <span className="relative h-7 flex-1">
                    {mode === "highlight" && <span className="absolute inset-y-0 left-0 rounded-r bg-teal/30" style={{ width: `${all * 0.85}%` }} />}
                    <span className="absolute inset-y-0 left-0 rounded-r bg-teal transition-[width] duration-300" style={{ width: `${part * 0.85}%` }} />
                  </span>
                  <span className="w-7 font-semibold text-ink">{part}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
      <p className={caption}>{text}</p>
    </Demo>
  );
}

export function Drill() {
  const [view, setView] = useState<"top" | "one" | "next" | "expand">("top");
  const data: Record<typeof view, { bars: [string, number][]; text: string }> = {
    top: { bars: [["2025", 60], ["2026", 90]], text: "Le visuel part du premier niveau de la hiérarchie : l'année." },
    one: { bars: [["T1", 18], ["T2", 22], ["T3", 24], ["T4", 26]], text: "Explorer vers le bas : tu cliques sur 2026 et tu n'en vois que les trimestres." },
    next: { bars: [["T1", 30], ["T2", 36], ["T3", 40], ["T4", 44]], text: "Niveau suivant : tous les trimestres, années confondues. Le T1 additionne 2025 et 2026." },
    expand: { bars: [["2025 T1", 12], ["2025 T2", 14], ["2025 T3", 16], ["2025 T4", 18], ["2026 T1", 18], ["2026 T2", 22], ["2026 T3", 24], ["2026 T4", 26]], text: "Développer : les trimestres, sans perdre l'année. C'est souvent ce que tu cherches." },
  };
  const { bars, text } = data[view];
  const max = Math.max(...bars.map(([, v]) => v));
  return (
    <Demo>
      <Choices label="Navigation" value={view} onChange={setView} options={[["top", "Départ"], ["one", "Explorer 2026"], ["next", "Niveau suivant"], ["expand", "Développer"]]} />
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
          {bars.map(([name]) => <span key={name} className="min-w-0 flex-1 text-center text-[11px] leading-tight text-muted">{name}</span>)}
        </div>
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

export function StarSchema() {
  const dim = (name: string, key: string, fields: string) => (
    <div className={`${card} px-4 py-3 text-center`}>
      <p className="font-display text-sm font-semibold text-ink">{name}</p>
      <p className="mt-1 font-mono text-xs text-teal-dark">{key}</p>
      <p className="text-xs text-muted">{fields}</p>
    </div>
  );
  const link = (
    <div className="flex items-center justify-center gap-1.5 py-1 font-mono text-xs font-semibold text-ink" aria-label="relation un à plusieurs">
      <span>1</span>
      <span className="h-px w-8 bg-teal lg:w-6" />
      <span className="text-base leading-none">*</span>
    </div>
  );
  return (
    <div className="flex flex-col gap-1 sm:grid sm:grid-cols-[1fr_auto_1fr_auto_1fr] sm:items-center sm:gap-2">
      <div className="flex flex-col gap-4">
        {dim("Clients", "ID client", "Nom, segment")}
        {dim("Géographie", "ID_Ville", "Ville, pays, zone")}
      </div>
      {link}
      <div className="rounded-2xl border-2 border-teal/50 bg-teal/[0.08] px-4 py-5 text-center">
        <p className="font-display font-semibold text-ink">Achats</p>
        <p className="text-xs text-muted">table de faits</p>
        <p className="mt-2 font-mono text-xs leading-relaxed text-teal-dark">ID client<br />ID_Ville<br />ID produit<br />Date de commande</p>
        <p className="mt-1 text-xs text-ink/80">Montant, quantité, profit</p>
      </div>
      <div className="flex items-center justify-center gap-1.5 py-1 font-mono text-xs font-semibold text-ink" aria-label="relation plusieurs à un">
        <span className="text-base leading-none">*</span>
        <span className="h-px w-8 bg-teal lg:w-6" />
        <span>1</span>
      </div>
      <div className="flex flex-col gap-4">
        {dim("Produits", "ID produit", "Nom, catégorie")}
        {dim("Calendrier", "Date", "Mois, trimestre, année")}
      </div>
    </div>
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
  const text = !pick
    ? "Clique sur un pays à gauche, puis sur un produit à droite, et regarde ce que l'autre table devient."
    : pick.from === "geo"
      ? `${pick.value} filtre la table Ventes${pick.value === "Chine" ? " : aucune ligne, la Chine n'a rien vendu" : ""}. C'est le cas dans les deux sens de relation.`
      : sense === "one"
        ? `${pick.value} filtre Ventes, mais la table Géo ne bouge pas : le filtre ne remonte pas.`
        : `${pick.value} filtre aussi la table Géo : le filtre circule dans les deux sens.`;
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
          <p className="font-display text-4xl font-bold text-ink" aria-live="polite">{kept.reduce((n, r) => n + r[2], 0)} €</p>
        </div>
      </div>
      <p className={caption}>Le prix unitaire est calculé une fois par ligne et ne change plus. La mesure, elle, se recalcule à chaque sélection.</p>
    </Demo>
  );
}
