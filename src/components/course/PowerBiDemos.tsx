/** @jsxImportSource ../../lib/words */
import { tr } from "../../lib/words/words";
import { useState, type ReactNode } from "react";
import { Choices, Demo, SHORT_MONTHS } from "./DataDiagrams";
import PickTiles from "./PickTiles";

// Small demos of part 2 of the Power BI course: the DAX functions, CALCULATE,
// the conditional column and the order of the months. The sales figures are
// those of the course workbook (ventes-magasin.xlsx), in thousands of euros.

const caption = "text-sm leading-relaxed text-ink/80";
const icon = (art: ReactNode) => (
  <svg viewBox="0 0 48 30" className="h-9 w-14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{art}</svg>
);

/* ---------- The functions, on five rows ---------- */

type Fn = "SUM" | "AVERAGE" | "COUNTROWS" | "DISTINCTCOUNT" | "DIVIDE";

const LINES: [string, string, number][] = [["C-101", "Bureau", 400], ["C-101", "Lampe", 90], ["C-102", "Chaise", 240], ["C-103", "Lampe", 60], ["C-103", "Chaise", 210]];

// "lit" tells which cells the function reads: row, column.
const FNS: Record<Fn, { formula: string; result: string; text: string; lit: (row: number, col: number) => boolean; art: ReactNode }> = {
  SUM: {
    formula: "SUM ( Achats[Ventes] )", result: "1 000 €", text: "Additionne une colonne.",
    lit: (_, c) => c === 2, art: <path d="M31 6H17l8 9-8 9h14" />,
  },
  AVERAGE: {
    formula: "AVERAGE ( Achats[Ventes] )", result: "200 €", text: "Calcule la moyenne de la colonne.",
    lit: (_, c) => c === 2, art: <><path d="M6 15h36" /><g fill="currentColor" stroke="none"><circle cx="12" cy="23" r="2.800" /><circle cx="20" cy="6" r="2.800" /><circle cx="28" cy="24" r="2.800" /><circle cx="36" cy="8" r="2.800" /></g></>,
  },
  COUNTROWS: {
    formula: "COUNTROWS ( Achats )", result: "5", text: "Compte les lignes de la table.",
    lit: () => true, art: <><rect x="11" y="4" width="26" height="22" rx="3" /><path d="M11 11.5h26M11 18.500h26" /></>,
  },
  DISTINCTCOUNT: {
    formula: "DISTINCTCOUNT ( Achats[ID commande] )", result: "3", text: "Compte les valeurs différentes : une commande sur deux lignes compte une fois.",
    lit: (r, c) => c === 0 && LINES.findIndex((l) => l[0] === LINES[r][0]) === r,
    art: <><circle cx="11" cy="15" r="5" fill="currentColor" /><path d="M20 20.500 24 10l4 10.500z" fill="currentColor" /><rect x="33" y="10.500" width="9.500" height="9.500" rx="1" fill="currentColor" /></>,
  },
  DIVIDE: {
    formula: "DIVIDE ( [Total ventes], [Nb commandes] )", result: "333 €", text: "Divise deux mesures. Si on divise par zéro, le résultat est vide, sans erreur.",
    lit: (r, c) => c === 2 || (c === 0 && LINES.findIndex((l) => l[0] === LINES[r][0]) === r),
    art: <><path d="M13 15h22" /><circle cx="24" cy="7" r="2" fill="currentColor" /><circle cx="24" cy="23" r="2" fill="currentColor" /></>,
  },
};

export function DaxFunctions() {
  const [fn, setFn] = useState<Fn>("SUM");
  const f = FNS[fn];
  return (
    <Demo>
      <PickTiles label="Fonction" value={fn} onChange={setFn} options={(Object.keys(FNS) as Fn[]).map((key) => ({ key, label: key, icon: icon(FNS[key].art) }))} />
      <div className="grid gap-4 sm:grid-cols-2 sm:items-center">
        <div className="overflow-hidden rounded-xl border border-black/10">
          <p className="border-b border-black/10 bg-teal/10 px-3 py-1.5 text-sm font-semibold text-teal-dark">Achats</p>
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-black/10">{["ID commande", "Produit", "Ventes"].map((h) => <th key={h} className="px-3 py-1.5 font-semibold text-ink">{h}</th>)}</tr>
            </thead>
            <tbody>
              {LINES.map((line, r) => (
                <tr key={r} className="border-b border-black/[0.05] last:border-0">
                  {line.map((cell, c) => (
                    <td key={c} className={`px-3 py-1.5 whitespace-nowrap transition ${f.lit(r, c) ? "bg-teal/12 font-semibold text-ink" : "text-ink/45"}`}>{c === 2 ? `${cell} €` : cell}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="rounded-xl border border-teal/40 bg-teal/[0.07] px-4 py-6 text-center">
          <p className="font-mono text-[0.8rem] font-medium text-teal-dark">{f.formula}</p>
          <p className="mt-2 font-display text-4xl font-bold text-ink" aria-live="polite">{f.result}</p>
        </div>
      </div>
      <p className={caption}>{f.text}</p>
    </Demo>
  );
}

/* ---------- CALCULATE ---------- */

type Measure = "total" | "france" | "before" | "growth";

const YEARS: { year: string; total: number; france: number }[] = [
  { year: "2013", total: 479, france: 128 },
  { year: "2014", total: 655, france: 192 },
  { year: "2015", total: 762, france: 230 },
  { year: "2016", total: 1042, france: 308 },
];
const GROWTH = [0, 37, 16, 37];

const MEASURES: Record<Measure, { label: string; filter: string; text: string; art: ReactNode }> = {
  total: {
    label: "Total ventes", filter: "L'année de la barre", text: "Chaque barre additionne les ventes de son année.",
    art: <path d="M12 25V16M20 25V12M28 25V9M36 25V4" strokeWidth="4.500" />,
  },
  france: {
    label: "Ventes France", filter: "L'année de la barre, et le pays France", text: "CALCULATE ajoute un filtre : seules les ventes de la France restent.",
    art: <><path d="M6 5h20l-7.500 9v9l-5-3v-6z" fill="currentColor" /><path d="M33 25v-9M40 25V9" strokeWidth="4.500" /></>,
  },
  before: {
    label: "Ventes N-1", filter: "L'année d'avant", text: "CALCULATE remplace l'année : la barre de 2016 donne les ventes de 2015.",
    art: <><path d="M14 9h15a7.500 7.500 0 0 1 0 15H17" /><path d="M19 4l-5.500 5 5.500 5" /></>,
  },
  growth: {
    label: "Évolution (%)", filter: "L'année de la barre, puis l'année d'avant", text: "L'écart entre les deux mesures, divisé par l'année d'avant.",
    art: <><path d="M8 23l10-8 7 5L39 7" /><path d="M31 6.500h8.500V15" /></>,
  },
};

export function CalculateDemo() {
  const [measure, setMeasure] = useState<Measure>("total");
  const m = MEASURES[measure];
  const bars = YEARS.map((y, i) => {
    if (measure === "france") return { back: y.total, front: y.france, label: `${y.france}` };
    if (measure === "before") return { back: y.total, front: YEARS[i - 1]?.total ?? 0, label: i ? `${YEARS[i - 1].total}` : "vide" };
    if (measure === "growth") return { back: 0, front: GROWTH[i] * 24, label: i ? `+${GROWTH[i]} %` : "vide" };
    return { back: 0, front: y.total, label: `${y.total}` };
  });
  return (
    <Demo>
      <PickTiles label="Mesure" value={measure} onChange={setMeasure} options={(Object.keys(MEASURES) as Measure[]).map((key) => ({ key, label: MEASURES[key].label, icon: icon(MEASURES[key].art) }))} />
      <div>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <p className="text-sm font-semibold text-ink">{measure === "growth" ? "Évolution des ventes sur un an" : "Ventes par année (k€)"}</p>
          <p className="rounded-full bg-teal/10 px-3 py-1 text-xs text-ink/80"><b className="font-semibold text-teal-dark">Filtre : </b>{m.filter}</p>
        </div>
        <div className="mt-3 flex h-44 items-end gap-3 border-b border-black/25">
          {bars.map((b, i) => (
            <div key={YEARS[i].year} className="relative flex h-full flex-1 justify-center">
              <span className="absolute bottom-0 w-full max-w-20 rounded-t bg-ink/10 transition-[height] duration-300" style={{ height: `${(b.back / 1042) * 86}%` }} />
              <span className={`absolute bottom-0 w-full max-w-20 rounded-t transition-[height] duration-300 ${measure === "before" ? "bg-brown" : "bg-teal"}`} style={{ height: `${(b.front / 1042) * 86}%` }} />
              <span className={`absolute text-sm ${b.label === "vide" ? "text-muted" : "font-semibold text-ink"}`} style={{ bottom: `calc(${(b.front / 1042) * 86}% + 4px)` }}>{b.label}</span>
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex gap-3">{YEARS.map(({ year }) => <span key={year} className="flex-1 text-center text-xs text-muted">{year}</span>)}</div>
      </div>
      <p className={caption} aria-live="polite">{m.text}{(measure === "france" || measure === "before") && " En gris, le total de l'année."}</p>
    </Demo>
  );
}

/* ---------- Conditional column ---------- */

const RULES = [
  { test: "Si Délai ≤ 2", status: "Dans les temps", ok: (d: number) => d <= 2, on: "border-green bg-green/12", ink: "text-green-ink" },
  { test: "Sinon, si Délai ≤ 4", status: "En retard", ok: (d: number) => d <= 4, on: "border-amber-500 bg-amber-500/12", ink: "text-amber-ink" },
  { test: "Sinon", status: "Hors délai", ok: () => true, on: "border-danger-ink bg-danger-ink/10", ink: "text-danger-ink" },
];

/** A delay goes through the rules, top to bottom: the first true one gives the status. */
export function StatusRule() {
  const [days, setDays] = useState(3);
  const hit = RULES.findIndex((r) => r.ok(days));
  return (
    <Demo>
      <div role="group" aria-label="Délai en jours" className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-sm font-semibold text-ink">Délai en jours</span>
        {[0, 1, 2, 3, 4, 5, 6].map((d) => (
          <button key={d} type="button" aria-pressed={d === days} onClick={() => setDays(d)} className={`h-9 w-9 rounded-full border text-sm font-semibold transition ${d === days ? "border-teal bg-teal/15 text-teal-dark" : "border-black/12 text-ink/75 hover:border-teal/50"}`}>{d}</button>
        ))}
      </div>
      <ol className="grid gap-3 sm:grid-cols-3">
        {RULES.map((r, i) => (
          <li key={r.status} className={`rounded-xl border px-4 py-3.5 text-center transition ${i === hit ? r.on : "border-black/10"} ${i > hit ? "opacity-40" : ""}`}>
            <p className="text-sm text-ink/80">{r.test}</p>
            <p className={`mt-1 font-display text-lg font-semibold ${i === hit ? r.ink : "text-ink/45"}`}>{r.status}</p>
            <p className="mt-1 text-xs text-muted">{i < hit ? "Non, règle suivante" : i === hit ? "Oui, on s'arrête ici" : "Pas lue"}</p>
          </li>
        ))}
      </ol>
      <p className={caption}>Power Query lit les règles dans l'ordre et garde la première qui est vraie.</p>
    </Demo>
  );
}

/* ---------- Order of the months ---------- */

const MONTH_SALES = [173, 156, 155, 166, 174, 333, 185, 387, 347, 160, 338, 363];

export function MonthOrder() {
  const [order, setOrder] = useState<"name" | "number">("name");
  const months = MONTH_SALES.map((v, i) => ({ name: tr(SHORT_MONTHS[i]), v }));
  if (order === "name") months.sort((a, b) => a.name.localeCompare(b.name, "fr"));
  return (
    <Demo>
      <Choices label="Tri des mois" value={order} onChange={setOrder} options={[["name", "Trié par nom"], ["number", "Trié par Mois n°"]]} />
      <div>
        <p className="text-sm font-semibold text-ink">Ventes par mois, de 2013 à 2016 (k€)</p>
        <div className="mt-2 flex h-36 items-end gap-1.5 border-b border-black/25 sm:gap-2.5">
          {months.map(({ name, v }) => (
            <div key={name} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end">
              <span className="mb-1 text-[11px] font-semibold text-ink sm:text-xs">{v}</span>
              <span className="w-full max-w-12 rounded-t bg-teal" style={{ height: `${(v / 387) * 82}%` }} />
            </div>
          ))}
        </div>
        <div className="mt-1.5 flex gap-1.5 sm:gap-2.5">
          {months.map(({ name }) => <span key={name} className="min-w-0 flex-1 text-center text-[9px] text-muted sm:text-xs">{name}</span>)}
        </div>
      </div>
      <p className={caption}>{order === "name" ? "Dans l'ordre alphabétique, impossible de suivre l'année." : "De janvier à décembre : l'été et la fin d'année ressortent."}</p>
    </Demo>
  );
}
