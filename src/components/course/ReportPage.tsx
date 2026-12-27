/** @jsxImportSource ../../lib/words */
import { tr } from "../../lib/words/words";
import { Fragment } from "react";

// The page the learner builds in Power BI: four visuals made from the course
// workbook (ventes-magasin.xlsx). The figures are the real ones, so the screen
// can be compared with this drawing.

type Cat = "Produits technologiques" | "Mobilier" | "Fournitures de bureau";

// Colours of the screenshot shown on the next page (page-segments.webp).
const CATS: { name: Cat; profit: number; color: string }[] = [
  { name: "Fournitures de bureau", profit: 159706.94, color: "#2ec3ff" },
  { name: "Produits technologiques", profit: 144272.66, color: "#ff9a13" },
  { name: "Mobilier", profit: 68850.14, color: "#dd0128" },
];

// In the order of the axis: category, then sub-category, both alphabetical.
const PROFIT: { cat: Cat; rows: [string, number][] }[] = [
  { cat: "Fournitures de bureau", rows: [["Art", 30794], ["Classeurs", 19760], ["Électroménager", 46337], ["Éléments de fixation", 4428], ["Enveloppes", 8640], ["Étiquettes", 3289], ["Fournitures", 9625], ["Papier", 8884], ["Stockage", 27950]] },
  { cat: "Mobilier", rows: [["Bibliothèques", 56407], ["Chaises", 19792], ["Meubles", 13650], ["Tables", -20998]] },
  { cat: "Produits technologiques", rows: [["Accessoires", 33442], ["Machines", 17287], ["Photocopieurs", 56200], ["Téléphones", 37344]] },
];

// First rows of the table, in the order of the orders.
const ORDERS: [string, string, number][] = [
  ["ES-2012-1001989", "Cardinal Perforatrice, Clair", 9],
  ["ES-2012-1010958", "Cameo Auto-adhésive, Argent", 6],
  ["ES-2012-1010958", "Cardinal Perforatrice, Économique", 2],
  ["ES-2012-1012469", "Cardinal Machine à relier, Clair", 3],
  ["ES-2012-1043483", "Apple Casque, Bleu", 6],
  ["ES-2012-1043483", "StarTech Imprimante de cartes, Blanc", 3],
  ["ES-2012-1043483", "Xerox Organiseur, Qualité supérieure", 11],
];
const QUANTITY = 37773;

// First bars of the sorted chart: customer, sales.
const CLIENTS: [string, number][] = [["TC-20920", 16564], ["DB-13315", 13193], ["PA-18865", 13056], ["ZL-21910", 11853], ["IR-15820", 11727]];

const int = (v: number) => `${v < 0 ? "-" : ""}${String(Math.abs(v)).replace(/\B(?=(\d{3})+$)/g, " ")}`;
const k = (v: number) => `${v < 0 ? "-" : ""}${(Math.abs(v) / 1000).toFixed(1).replace(".", ",")} k€`;

const tile = "min-w-0 rounded-xl border border-black/10 bg-white p-3.5";
const heading = "text-sm font-semibold text-ink";

/** Ring with its values around it, as Power BI draws it: clockwise from the top, largest share first. */
function Donut() {
  const sum = CATS.reduce((n, c) => n + c.profit, 0);
  const radius = 62;
  const round = 2 * Math.PI * radius;
  const at = (turn: number, r: number) => [180 + r * Math.sin(2 * Math.PI * turn), 104 - r * Math.cos(2 * Math.PI * turn)];
  let before = 0;
  return (
    <>
      <svg viewBox="0 0 360 206" className="mx-auto mt-2 block w-full max-w-[24rem] text-ink" fill="none" role="img" aria-label={CATS.map((c) => `${tr(c.name)} : ${tr(k(c.profit))}`).join(", ")}>
        {CATS.map((c) => {
          const share = c.profit / sum;
          const start = before;
          before += share;
          const middle = start + share / 2;
          const [x1, y1] = at(middle, 81);
          const [x2, y2] = at(middle, 91);
          const side = middle < 0.5 ? 1 : -1;
          return (
            <g key={c.name}>
              <circle cx="180" cy="104" r={radius} stroke={c.color} strokeWidth="34" strokeDasharray={`${share * round} ${round}`} transform={`rotate(${start * 360 - 90} 180 104)`} />
              <path d={`M${x1} ${y1}L${x2} ${y2}h${side * 10}`} stroke="currentColor" strokeOpacity="0.35" />
              <text x={x2 + side * 13} y={y2} textAnchor={side > 0 ? "start" : "end"} fill="currentColor" fontSize="11.5">
                <tspan x={x2 + side * 13} dy="0" fontWeight="600">{k(c.profit)}</tspan>
                <tspan x={x2 + side * 13} dy="13" fillOpacity="0.75">{((c.profit / sum) * 100).toFixed(1).replace(".", ",")} %</tspan>
              </text>
            </g>
          );
        })}
      </svg>
      <ul className="mt-1 flex flex-wrap justify-center gap-x-3 gap-y-1 text-[0.6875rem] text-ink/80">
        {CATS.map((c) => (
          <li key={c.name} className="flex items-center gap-1 whitespace-nowrap">
            <span className="h-2 w-2 rounded-full" style={{ backgroundColor: c.color }} />
            {c.name}
          </li>
        ))}
      </ul>
    </>
  );
}

const VALUES = PROFIT.flatMap((g) => g.rows.map(([, v]) => v));
const LOW = Math.max(0, -Math.min(...VALUES));
const SPAN = Math.max(...VALUES) + LOW;
const ZERO = (LOW / SPAN) * 100;

/** One bar with its value: a loss goes to the left of the axis. */
function Bar({ v }: { v: number }) {
  const width = (Math.abs(v) / SPAN) * 100;
  return (
    <>
      <span className="relative h-5">
        <span className="absolute inset-y-[3px] bg-[#2ec3ff]" style={{ left: `${v < 0 ? ZERO - width : ZERO}%`, width: `${width}%` }} />
        <span className="absolute inset-y-0 w-px bg-ink/35" style={{ left: `${ZERO}%` }} />
      </span>
      <span className="flex h-5 items-center justify-end pl-2 font-medium whitespace-nowrap text-ink tabular-nums">{k(v)}</span>
    </>
  );
}

/** Profit by sub-category, sorted from the largest to the smallest, as Power BI does by default. */
function Profit() {
  return (
    <>
      <p className={heading}>Somme de Profit par Sous-catégorie</p>
      <div className="mt-3 grid grid-cols-[auto_1fr_auto] text-xs">
        {PROFIT.flatMap((g) => g.rows).sort((a, b) => b[1] - a[1]).map(([name, v]) => (
          <Fragment key={name}>
            <span className="flex h-5 items-center justify-end pr-2 text-ink/80">{name}</span>
            <Bar v={v} />
          </Fragment>
        ))}
      </div>
    </>
  );
}

/** Profit by category, then sub-category: both levels are written on the axis. */
function ProfitLevels() {
  return (
    <>
      <p className={heading}>Somme de Profit par Catégorie et Sous-catégorie</p>
      {/* One single chart: even rows and one axis from top to bottom. Only the labels are grouped. */}
      <div className="mt-3 grid grid-cols-[auto_auto_1fr_auto] text-xs">
        {PROFIT.map((g, n) =>
          g.rows.map(([name, v], i) => (
            <Fragment key={name}>
              {i === 0 && (
                <span style={{ gridRow: `span ${g.rows.length}`, maxHeight: `${g.rows.length * 1.25}rem` }} className={`flex max-w-[6rem] items-center pr-2 leading-tight text-ink/80 max-sm:rotate-180 max-sm:justify-center max-sm:pr-0 max-sm:pl-1.5 max-sm:text-center max-sm:text-[0.65rem] max-sm:[writing-mode:vertical-rl] ${n > 0 ? "border-black/15 max-sm:border-b sm:border-t" : ""}`}>
                  {g.cat}
                </span>
              )}
              <span className={`flex h-5 items-center justify-end border-l border-black/15 pr-2 pl-2 text-ink/80 ${i === 0 && n > 0 ? "border-t" : ""}`}>{name}</span>
              <Bar v={v} />
            </Fragment>
          )),
        )}
      </div>
    </>
  );
}

function Page() {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      <div className={tile}>
        <p className={heading}>Somme de Profit par Catégorie</p>
        <Donut />
      </div>
      <div className={tile}>
        <Profit />
      </div>
      <div className={tile}>
        <table className="w-full text-xs tabular-nums">
          <thead>
            <tr className="border-b border-teal/40 text-left text-ink">
              <th className="pb-1.5 font-semibold">ID commande</th>
              <th className="pb-1.5 font-semibold">Nom du produit</th>
              <th className="pb-1.5 text-right font-semibold">Quantité</th>
            </tr>
          </thead>
          <tbody className="text-ink/80">
            {ORDERS.map(([id, name, q]) => (
              <tr key={id + name} className="border-b border-black/[0.06]">
                <td className="py-1 pr-2 whitespace-nowrap">{id}</td>
                <td className="pr-2">{name}</td>
                <td className="text-right">{q}</td>
              </tr>
            ))}
            <tr className="font-semibold text-ink">
              <td className="pt-1.5" colSpan={2}>Total</td>
              <td className="pt-1.5 text-right">{int(QUANTITY)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <div className={tile}>
        <p className={heading}>Somme de Montant des ventes par ID client</p>
        <ul className="mt-3 flex flex-col gap-2.5">
          {CLIENTS.map(([name, v]) => (
            <li key={name} className="flex items-center gap-2 text-xs">
              <span className="w-16 shrink-0 text-right whitespace-nowrap text-ink/80">{name}</span>
              <span className="h-5 flex-1"><span className="block h-full bg-[#2ec3ff]" style={{ width: `${(v / CLIENTS[0][1]) * 100}%` }} /></span>
              <span className="w-14 shrink-0 text-right font-medium text-ink tabular-nums">{k(v)}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

const frame = "rounded-2xl border border-black/10 bg-black/[0.025] p-3 shadow-sm sm:p-4";
const note = "mt-3 px-1 text-sm leading-relaxed text-muted";

/** The first visual alone. */
export function ProfitBars() {
  return (
    <figure className="rounded-2xl border border-black/10 bg-white p-5 shadow-sm">
      <Profit />
      <figcaption className="mt-3 text-sm leading-relaxed text-muted">Ce que tu dois obtenir. Seules les tables perdent de l'argent.</figcaption>
    </figure>
  );
}

/** The same chart with two levels, once hierarchies have been explained. */
export function ProfitHierarchy() {
  return (
    <figure className="rounded-2xl border border-black/10 bg-white p-5 shadow-sm">
      <ProfitLevels />
      <figcaption className="mt-3 text-sm leading-relaxed text-muted">La catégorie, puis ses sous-catégories, sur le même axe.</figcaption>
    </figure>
  );
}

/** The four visuals, as they should look once built. */
export function ReportPage() {
  return (
    <figure className={frame}>
      <Page />
      <figcaption className={note}>Ce que tu dois obtenir. Pour la table et les clients, seules les premières lignes sont dessinées.</figcaption>
    </figure>
  );
}

// The lab: losses in red, the discounts given on tables, then the finished page.
const RED = "#dd0128";
const DISCOUNTS: [string, number][] = [["Sans remise", 6370], ["Remise de 10 %", 795], ["Remise de 35 %", -9123], ["Remise de 45 %", -1103], ["Remise de 50 %", -6209], ["Remise de 60 %", -3162], ["Remise de 70 %", -5497], ["Remise de 85 %", -3069]];
const SORTED = PROFIT.flatMap((g) => g.rows).sort((a, b) => b[1] - a[1]);

/** Bars on both sides of zero, losses in red. */
function Signed({ rows, dense = false }: { rows: [string, number][]; dense?: boolean }) {
  const low = Math.max(0, -Math.min(...rows.map(([, v]) => v)));
  const span = Math.max(...rows.map(([, v]) => v)) + low;
  const zero = (low / span) * 100;
  const row = dense ? "h-4" : "h-5";
  return (
    <div className={`mt-2.5 grid grid-cols-[auto_1fr_auto] ${dense ? "text-[0.6875rem]" : "text-xs"}`}>
      {rows.map(([name, v]) => {
        const width = (Math.abs(v) / span) * 100;
        return (
          <Fragment key={name}>
            <span className={`flex items-center justify-end pr-2 whitespace-nowrap text-ink/80 ${row}`}>{name}</span>
            <span className={`relative ${row}`}>
              <span className="absolute inset-y-[3px]" style={{ backgroundColor: v < 0 ? RED : "#2ec3ff", left: `${v < 0 ? zero - width : zero}%`, width: `${width}%` }} />
              <span className="absolute inset-y-0 w-px bg-ink/35" style={{ left: `${zero}%` }} />
            </span>
            <span className={`flex items-center justify-end pl-2 font-medium whitespace-nowrap text-ink tabular-nums ${row}`}>{k(v)}</span>
          </Fragment>
        );
      })}
    </div>
  );
}

export function ProfitLosses() {
  return (
    <figure className={tile}>
      <p className={heading}>Profit total par Sous-catégorie</p>
      <Signed rows={SORTED} />
    </figure>
  );
}

export function TableDiscounts() {
  return (
    <figure className={tile}>
      <p className={heading}>Profit des tables selon la remise accordée</p>
      <Signed rows={DISCOUNTS} />
    </figure>
  );
}

/** One possible result of the lab. */
export function LabReport() {
  return (
    <figure className={frame}>
      <div className="flex flex-wrap items-end justify-between gap-2 px-1">
        <div>
          <p className="font-display text-lg font-semibold text-ink">Où perd-on de l'argent, et pourquoi ?</p>
          <p className="text-xs text-muted">Profit en euros</p>
        </div>
        <div className="flex gap-1 text-xs" aria-hidden="true">
          {["2013", "2014", "2015", "2016"].map((year) => <span key={year} className="rounded-md border border-black/15 bg-white px-2 py-1 text-ink/80">{year}</span>)}
        </div>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 sm:gap-3">
        {[["Ventes", "2,94\u00a0M€"], ["Profit", "372,8\u00a0k€"], ["Marge", "12,7\u00a0%"]].map(([name, v]) => (
          <div key={name} className="rounded-xl border border-black/10 bg-white px-1 py-2.5 text-center">
            <p className="font-display text-[0.95rem] font-semibold whitespace-nowrap text-ink sm:text-xl">{v}</p>
            <p className="text-xs text-muted">{name}</p>
          </div>
        ))}
      </div>
      <div className="mt-3 grid gap-3 md:grid-cols-2">
        <div className={tile}>
          <p className={heading}>Les rayons qui perdent de l'argent</p>
          <Signed rows={SORTED} dense />
        </div>
        <div className="flex min-w-0 flex-col gap-3">
          <div className={tile}>
            <p className={heading}>Trop de remise, et les tables se vendent à perte</p>
            <p className="mt-0.5 text-xs text-muted">Profit des tables selon la remise accordée</p>
            <Signed rows={DISCOUNTS} dense />
          </div>
          <div className={`${tile} flex-1`}>
            <p className={heading}>À faire</p>
            <p className="mt-1.5 text-sm leading-relaxed text-ink/80">Limiter les remises sur les tables et revoir leur prix d'achat.</p>
          </div>
        </div>
      </div>
      <figcaption className={note}>Un résultat possible : la disposition est libre, les chiffres doivent être les mêmes.</figcaption>
    </figure>
  );
}
