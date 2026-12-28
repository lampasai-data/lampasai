/** @jsxImportSource ../../lib/words */
import { useState, type ReactNode } from "react";
import { Badge } from "./People";

// Merge or rebase, on one example: a menu added on main (C) while a contact page
// (D) and its form (E) are written on a branch. A click on a commit tells what
// the project holds at that point: it shows that D ignores the menu, and D' has it.

type Tone = "main" | "feat" | "new" | "old";
type Dot = { id: string; x: number; y: number; tone: Tone };

const FILES = ["Menu", "Page contact", "Formulaire"];
const HOLDS: Record<string, boolean[]> = {
  A: [false, false, false],
  B: [false, false, false],
  C: [true, false, false],
  D: [false, true, false],
  E: [false, true, true],
  M: [true, true, true],
  "D'": [true, true, false],
  "E'": [true, true, true],
};
const FILL: Record<Tone, string> = { main: "fill-teal", feat: "fill-brown", new: "fill-amber", old: "fill-brown" };

/** Name of a branch, on the commit it points to. */
const Label = ({ x, y, name }: { x: number; y: number; name: "main" | "feature/contact" }) => {
  const w = name === "main" ? 40 : 104;
  return (
    <g>
      <rect x={x - w / 2} y={y - 10} width={w} height="20" rx="10" className={name === "main" ? "fill-teal/15 stroke-teal" : "fill-brown/12 stroke-brown"} strokeWidth="1.2" />
      <text x={x} y={y + 3.8} textAnchor="middle" fontSize="10.500" fontWeight="600" className={`font-mono ${name === "main" ? "fill-teal-dark" : "fill-brown-ink"}`}>{name}</text>
    </g>
  );
};

function Graph({ dots, lines, old, labels, pick, onPick, title }: { dots: Dot[]; lines: string; old?: string; labels: ReactNode; pick: string; onPick: (id: string) => void; title: string }) {
  return (
    <svg viewBox="0 0 290 142" className="mx-auto block h-auto w-full max-w-[21.5rem]" role="group" aria-label={title}>
      <path d={lines} fill="none" className="stroke-ink/25" strokeWidth="2.5" strokeLinejoin="round" />
      {old && <path d={old} fill="none" className="stroke-ink/25" strokeWidth="2" strokeDasharray="4 5" />}
      {labels}
      {dots.map((d) => (
        <g
          key={d.id}
          role="button"
          tabIndex={0}
          aria-label={`Commit ${d.id}`}
          aria-pressed={pick === d.id}
          onClick={() => onPick(d.id)}
          onKeyDown={(e) => {
            if (e.key !== "Enter" && e.key !== " ") return;
            e.preventDefault();
            e.stopPropagation();
            onPick(d.id);
          }}
          className="group cursor-pointer outline-none"
        >
          <circle cx={d.x} cy={d.y} r="18.500" className={`transition ${pick === d.id ? "fill-teal/15 stroke-teal" : "fill-transparent stroke-transparent group-hover:stroke-ink/25 group-focus-visible:stroke-teal"}`} strokeWidth="1.800" />
          <circle cx={d.x} cy={d.y} r="13.500" className="fill-white" />
          <g opacity={d.tone === "old" ? 0.35 : 1}>
            <circle cx={d.x} cy={d.y} r="13.500" className={FILL[d.tone]} />
            <text x={d.x} y={d.y + 4} textAnchor="middle" fontSize="11.500" fontWeight="700" className="font-mono" fill={d.tone === "new" ? "#3b2503" : "#ffffff"}>{d.id}</text>
          </g>
        </g>
      ))}
    </svg>
  );
}

/** What the project holds at the chosen commit. */
function Holds({ id }: { id: string }) {
  return (
    <div className="mt-1 rounded-xl bg-black/[0.03] px-3.5 py-3" aria-live="polite">
      <p className="text-sm text-ink/80">Le projet au commit <b className="font-mono font-semibold text-ink">{id}</b></p>
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {FILES.map((file, i) => {
          const on = HOLDS[id][i];
          return (
            <li key={file} className={`flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[0.8125rem] font-medium whitespace-nowrap ${on ? "border-green/40 bg-green/12 text-green-ink" : "border-dashed border-ink/20 text-muted"}`}>
              <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d={on ? "m3 8.500 3.200 3.200L13 4.800" : "M4 4l8 8M12 4l-8 8"} />
              </svg>
              {file}
              <span className="sr-only">{on ? "présent" : "absent"}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

const card = "rounded-2xl border border-black/10 bg-white p-4 shadow-sm sm:p-5";
const HISTORY: Dot[] = [{ id: "A", x: 26, y: 46, tone: "main" }, { id: "B", x: 78, y: 46, tone: "main" }];

export default function MergeRebase() {
  const [merge, setMerge] = useState("D");
  const [rebase, setRebase] = useState("D'");
  return (
    <div data-no-zone className="flex flex-col gap-4">
      {/* The starting point: who did what, on which branch. */}
      <div className={card}>
        <p className="font-display text-base font-semibold text-ink">Au départ : deux branches</p>
        <svg viewBox="0 0 580 128" className="mx-auto mt-2 hidden h-auto w-full max-w-[41.5rem] sm:block" aria-hidden="true">
          <path d="M30 36H270M100 36l70 56h100" fill="none" className="stroke-ink/25" strokeWidth="2.500" strokeLinejoin="round" />
          {([["A", 30, 36, "main"], ["B", 100, 36, "main"], ["C", 270, 36, "main"], ["D", 170, 92, "feat"], ["E", 270, 92, "feat"]] as [string, number, number, Tone][]).map(([id, x, y, tone]) => (
            <g key={id}>
              <circle cx={x} cy={y} r="14" className={FILL[tone]} />
              <text x={x} y={y + 4} textAnchor="middle" fontSize="12" fontWeight="700" className="font-mono" fill="#ffffff">{id}</text>
            </g>
          ))}
          {([["Menu", 270, 14], ["Page contact", 170, 122], ["Formulaire", 270, 122]] as [string, number, number][]).map(([name, x, y]) => (
            <text key={name} x={x} y={y} textAnchor="middle" fontSize="11" className="fill-ink/75">{name}</text>
          ))}
          <Label x={324} y={36} name="main" />
          <Badge who="Alice" x={362} y={36} r={11} />
          <text x="380" y="40" fontSize="12" className="fill-ink/80">Alice ajoute un menu</text>
          <Label x={356} y={92} name="feature/contact" />
          <Badge who="Toi" x={426} y={92} r={11} />
          <text x="444" y="96" fontSize="12" className="fill-ink/80">Toi, en deux commits</text>
        </svg>
        <svg viewBox="0 0 290 176" className="mx-auto mt-2 block h-auto w-full max-w-[21.5rem] sm:hidden" aria-hidden="true">
          <path d="M24 52H210M74 52l50 66h86" fill="none" className="stroke-ink/25" strokeWidth="2.500" strokeLinejoin="round" />
          {([["A", 24, 52, "main"], ["B", 74, 52, "main"], ["C", 210, 52, "main"], ["D", 124, 118, "feat"], ["E", 210, 118, "feat"]] as [string, number, number, Tone][]).map(([id, x, y, tone]) => (
            <g key={id}>
              <circle cx={x} cy={y} r="13.500" className={FILL[tone]} />
              <text x={x} y={y + 4} textAnchor="middle" fontSize="11.500" fontWeight="700" className="font-mono" fill="#ffffff">{id}</text>
            </g>
          ))}
          <Label x={210} y={18} name="main" />
          <Badge who="Alice" x={174} y={18} r={11} />
          <Badge who="Toi" x={92} y={118} r={11} />
          <text x="230" y="56" fontSize="12" className="fill-ink/80">Menu</text>
          <text x="124" y="146" textAnchor="middle" fontSize="12" className="fill-ink/80">Page contact</text>
          <text x="210" y="146" textAnchor="middle" fontSize="12" className="fill-ink/80">Formulaire</text>
          <Label x={210} y={164} name="feature/contact" />
        </svg>
      </div>

      <p className="text-[0.9375rem] text-ink/85">Clique sur un commit pour voir ce que contient le projet à ce moment-là.</p>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className={card}>
          <p className="font-mono text-sm font-semibold text-ink">git merge main</p>
          <Graph
            title="git merge main"
            pick={merge}
            onPick={setMerge}
            lines="M26 46H150M78 46l42 52H238M150 46l88 52"
            dots={[...HISTORY, { id: "C", x: 150, y: 46, tone: "main" }, { id: "D", x: 120, y: 98, tone: "feat" }, { id: "E", x: 176, y: 98, tone: "feat" }, { id: "M", x: 238, y: 98, tone: "new" }]}
            labels={<><Label x={150} y={14} name="main" /><Label x={234} y={129} name="feature/contact" /></>}
          />
          <Holds id={merge} />
          <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink/85">M relie C et E : l'historique a deux chemins.</p>
        </div>
        <div className={card}>
          <p className="font-mono text-sm font-semibold text-ink">git rebase main</p>
          <Graph
            title="git rebase main"
            pick={rebase}
            onPick={setRebase}
            lines="M26 46H132l54 52H240"
            old="M78 46l4 52H134"
            dots={[...HISTORY, { id: "C", x: 132, y: 46, tone: "main" }, { id: "D", x: 82, y: 98, tone: "old" }, { id: "E", x: 134, y: 98, tone: "old" }, { id: "D'", x: 186, y: 98, tone: "new" }, { id: "E'", x: 240, y: 98, tone: "new" }]}
            labels={<><Label x={132} y={14} name="main" /><Label x={234} y={129} name="feature/contact" /></>}
          />
          <Holds id={rebase} />
          <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink/85">D' et E' copient D et E après C : un seul chemin.</p>
        </div>
      </div>
    </div>
  );
}
