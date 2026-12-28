/** @jsxImportSource ../../lib/words */
import { tr } from "../../lib/words/words";
import { useState, type CSSProperties, type ReactNode } from "react";
import { DiagramArrow, FlowArrow } from "./Arrows";
import { Choices, Demo } from "./DataDiagrams";
import { Named } from "./People";
import { smoothPath } from "./smooth";

// Drawings of the Git, Linux and Power BI courses: each one shows the idea the
// text next to it explains, most of them by trying it.

const panel = "rounded-2xl border border-black/10 bg-white p-4 shadow-sm";
const note = "text-sm leading-relaxed text-ink/80";
const mono = "font-mono text-xs font-semibold";

/* ---------- Git ---------- */

function Laptop({ x, y, history, off }: { x: number; y: number; history?: boolean; off?: boolean }) {
  return (
    <g transform={`translate(${x} ${y})`} className={off ? "opacity-35" : ""}>
      <rect x="-22" y="0" width="44" height="28" rx="4" className="fill-white stroke-ink/60" strokeWidth="2" />
      <path d="M-29 33h58" className="stroke-ink/60" strokeWidth="2.5" strokeLinecap="round" />
      {history && <Dots x={-11} y={14} />}
    </g>
  );
}
const Dots = ({ x, y }: { x: number; y: number }) => (
  <g>
    <path d={`M${x} ${y}h22`} className="stroke-teal" strokeWidth="2" />
    {[0, 11, 22].map((d) => <circle key={d} cx={x + d} cy={y} r="3.6" className="fill-teal" />)}
  </g>
);

/** Same outage, two outcomes: the history lives on the server only, or everywhere. */
export function VcsOutage() {
  const [state, setState] = useState<"on" | "off">("on");
  const off = state === "off";
  const drawing = (spread: boolean) => (
    <svg viewBox="0 0 260 170" className="mx-auto w-full max-w-72" aria-hidden="true">
      {[50, 130, 210].map((x) => (
        <path key={x} d={`M130 58L${x} 118`} className={off ? "stroke-ink/20" : "stroke-ink/40"} strokeWidth="2" strokeDasharray={off ? "4 5" : undefined} />
      ))}
      <g className={off ? "opacity-35" : ""}>
        <rect x="100" y="8" width="60" height="50" rx="6" className="fill-teal/15 stroke-teal" strokeWidth="2" />
        <path d="M108 20h26" className="stroke-teal" strokeWidth="2" strokeLinecap="round" />
        <Dots x={119} y={39} />
      </g>
      {off && <path d="M100 8l60 50M160 8l-60 50" className="stroke-danger-ink" strokeWidth="1.6" strokeLinecap="round" />}
      {[50, 130, 210].map((x) => <Laptop key={x} x={x} y={120} history={spread} off={off && !spread} />)}
    </svg>
  );
  return (
    <Demo>
      <Choices label="État du serveur" value={state} onChange={setState} options={[["on", "Serveur en marche"], ["off", "Serveur en panne"]]} />
      <div className="grid gap-6 sm:grid-cols-2">
        <div className="text-center">
          {drawing(false)}
          <p className="mt-2 font-display font-semibold text-ink">Centralisé</p>
          <p className={note}>{off ? "L'historique est inaccessible : tout le monde attend." : "L'historique est sur le serveur, et seulement là."}</p>
        </div>
        <div className="text-center">
          {drawing(true)}
          <p className="mt-2 font-display font-semibold text-ink">Décentralisé</p>
          <p className={note}>{off ? "Chacun a tout l'historique : on continue à travailler." : "Le serveur a l'historique, chaque machine aussi."}</p>
        </div>
      </div>
    </Demo>
  );
}

/** What GitHub adds to Git: a proposal that a teammate reviews before the merge. */
export function PullRequest() {
  const [step, setStep] = useState(0);
  return (
    <Demo>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className={`rounded-full px-3 py-1 text-xs font-semibold ${step === 2 ? "bg-brown/15 text-brown-ink" : "bg-green/12 text-green-ink"}`}>{step === 2 ? "Mergée" : "Ouverte"}</span>
        <p className="font-display font-semibold text-ink">Ajoute la page contact</p>
      </div>
      <p className="-mt-1 flex flex-wrap items-center gap-2 text-sm text-muted">
        <code className={`rounded-md bg-teal/10 px-2 py-0.5 text-teal-dark ${mono}`}>feature/contact</code>
        <DiagramArrow />
        <code className={`rounded-md bg-teal/10 px-2 py-0.5 text-teal-dark ${mono}`}>main</code>
      </p>
      <div className="overflow-hidden rounded-xl border border-black/10 font-mono text-xs leading-6">
        <p className="border-b border-black/10 bg-black/[0.03] px-3 py-1 text-muted">contact.html</p>
        <p className="bg-green/10 px-3 text-ink">+ &lt;h1&gt;Contact&lt;/h1&gt;</p>
        <p className="bg-green/10 px-3 text-ink">+ &lt;p&gt;Écris-nous à bonjour@exemple.fr&lt;/p&gt;</p>
      </div>
      <div className="flex items-center gap-4">
        <Named who="alice" name="Alice" size={56} />
        <p className="flex-1 rounded-2xl bg-black/[0.04] px-4 py-3 text-sm text-ink/85">
          {step === 0 ? "Je relis tes changements avant qu'ils arrivent dans main." : "C'est clair, j'approuve."}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {step === 0 && <Action onClick={() => setStep(1)}>Alice approuve</Action>}
        {step === 1 && <Action onClick={() => setStep(2)}>Merger la pull request</Action>}
        {step === 2 && (
          <>
            <p className={note}>La page contact est dans <code className="font-mono text-teal-dark">main</code>, relue par une deuxième personne.</p>
            <Action onClick={() => setStep(0)}>Revoir</Action>
          </>
        )}
      </div>
    </Demo>
  );
}

function Action({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="rounded-full border border-teal/40 px-4 py-1.5 text-sm font-medium text-teal-dark transition hover:bg-teal/10">
      {children}
    </button>
  );
}

const BRANCH_STEPS = [
  ["git switch -c feature/contact", "Une étiquette de plus sur le même commit. HEAD te suit : tu es sur la nouvelle branche."],
  ["git commit", "Le commit C s'ajoute à ta branche. main n'a pas bougé."],
  ["git switch main", "Tu reviens sur main. La page contact disparaît de ton dossier, mais elle est en sécurité dans C."],
  ["git merge feature/contact", "main avance jusqu'à C : la page contact est dans la version principale."],
  ["git branch -d feature/contact", "La branche a servi, on retire son étiquette. Les commits restent."],
] as const;

// The commits and their labels on the left, what the folder holds on the right.
// C sits on its own lane until the merge brings it onto the line of main.
export function BranchStory() {
  const [step, setStep] = useState(0);
  const committed = step >= 1;
  const merged = step >= 3;
  const onMain = step >= 2;
  const contact = step === 1 || merged;
  const cy = merged ? 140 : 70;
  const move = "transition-all duration-500 motion-reduce:transition-none";
  const at = (x: number, y: number) => ({ transform: `translate(${x}px, ${y}px)` });
  const link = committed ? `M240 140C320 140 320 ${cy} 400 ${cy}` : "M240 140C240 140 240 140 240 140";
  const label = (x: number, y: number, text: string, w: number, head: boolean, tone: "teal" | "brown") => (
    <g style={at(x, y)} className={move}>
      <path d={tone === "teal" ? "M0 -13V-28" : "M0 13V28"} className={tone === "teal" ? "stroke-teal" : "stroke-brown"} strokeWidth="2" />
      <rect x={-w / 2} y="-13" width={w} height="26" rx="8" className={tone === "teal" ? "fill-teal/20" : "fill-brown/20"} />
      <text y="4.5" textAnchor="middle" fontSize="13" fontWeight="600" className={`font-mono ${tone === "teal" ? "fill-teal-dark" : "fill-brown-ink"}`}>{text}</text>
      <g className={`${move} ${head ? "" : "opacity-0"}`}>
        <rect x={w / 2 + 6} y="-13" width="48" height="26" rx="8" className="fill-ink" />
        <text x={w / 2 + 30} y="4.5" textAnchor="middle" fontSize="13" fontWeight="600" className="fill-white font-mono">HEAD</text>
      </g>
    </g>
  );
  const commit = (name: string, x: number, y: number, tone: string, shown = true) => (
    <g style={at(x, y)} className={`${move} ${shown ? "" : "opacity-0"}`}>
      {/* Same size as in the other drawings of commits; larger units on a phone, where the drawing shrinks. */}
      <circle r="12.7" className={`${move} ${tone} [r:22px] md:[r:12.7px]`} />
      <text dy="0.35em" textAnchor="middle" fontWeight="700" fill="#fff" className="font-mono text-[17px] md:text-[11px]">{name}</text>
    </g>
  );
  const file = (name: string, there: boolean) => (
    <li className={`flex items-center gap-2 rounded-lg border px-3 py-2 ${mono} ${move} ${there ? "border-black/12 bg-white text-ink" : "border-dashed border-black/20 text-ink/35"}`}>
      <svg viewBox="0 0 16 16" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 1.5h6l3 3v10h-9zM9.5 1.5v3h3" /></svg>
      {name}
    </li>
  );
  return (
    <Demo>
      <div role="group" aria-label={tr("Commande")} className="flex flex-wrap gap-2 xl:flex-nowrap xl:justify-between xl:gap-1">
        {BRANCH_STEPS.map(([cmd], i) => (
          <button
            key={cmd}
            type="button"
            aria-pressed={step === i}
            onClick={() => setStep(i)}
            className={`rounded-full border px-2 py-1.5 font-mono text-xs font-semibold whitespace-nowrap transition xl:text-[11px] ${step === i ? "border-teal bg-teal/15 text-teal-dark" : "border-black/12 text-ink/75 hover:border-teal/50"}`}
          >
            {cmd}
          </button>
        ))}
      </div>
      <div className="grid items-center gap-4 md:grid-cols-[1fr_13rem]">
        <svg viewBox="40 0 500 212" className="w-full" role="img" aria-label={tr(BRANCH_STEPS[step][1])}>
          <path d="M80 140H240" className="stroke-teal/50" strokeWidth="3" />
          <path d={link} style={{ d: `path("${link}")` } as CSSProperties} fill="none" className={`${move} ${merged ? "stroke-teal/50" : "stroke-brown/50"}`} strokeWidth="3" />
          {commit("C", committed ? 400 : 240, committed ? cy : 140, merged ? "fill-teal" : "fill-brown", committed)}
          {commit("A", 80, 140, "fill-teal")}
          {commit("B", 240, 140, "fill-teal")}
          {label(merged ? 400 : 240, 186, "main", 56, onMain, "teal")}
          <g className={`${move} ${step === 4 ? "opacity-0" : ""}`}>{label(committed ? 400 : 240, (committed ? cy : 140) - 46, "feature/contact", 138, !onMain, "brown")}</g>
        </svg>
        <div className="rounded-xl bg-black/[0.04] p-4">
          <p className="text-sm font-semibold text-ink">Ton dossier</p>
          <p className={`mt-1 ${mono} ${onMain ? "text-teal-dark" : "text-brown-ink"}`}>{onMain ? "main" : "feature/contact"}</p>
          <ul className="mt-3 space-y-2">
            {file("index.html", true)}
            {file("contact.html", contact)}
          </ul>
        </div>
      </div>
      <p className={note} aria-live="polite">{BRANCH_STEPS[step][1]}</p>
    </Demo>
  );
}

export function StashDrawer() {
  const [stashed, setStashed] = useState(false);
  const file = (
    <span className="flex items-center gap-2 rounded-lg border border-amber/50 bg-amber/15 px-3 py-2 font-mono text-xs font-semibold text-ink">
      contact.html <span className="font-sans font-medium text-amber-ink">modifié</span>
    </span>
  );
  const zone = (title: string, empty: string, full: boolean, dashed: boolean) => (
    <div className={`flex min-h-32 w-full flex-1 flex-col items-center gap-3 rounded-2xl border-2 px-4 py-4 ${dashed ? "border-dashed border-teal/40 bg-teal/[0.05]" : "border-black/12"}`}>
      <p className="font-display text-sm font-semibold text-ink">{title}</p>
      {full ? file : <p className="my-auto text-center text-sm text-muted">{empty}</p>}
    </div>
  );
  return (
    <Demo>
      <div className="flex flex-col items-center gap-3 sm:flex-row">
        {zone("Ton dossier", "Propre : tu peux changer de branche", !stashed, false)}
        <FlowArrow back={stashed} />
        {zone("La réserve (stash)", "Vide", stashed, true)}
      </div>
      <div className="flex justify-center">
        <Action onClick={() => setStashed(!stashed)}><code className="font-mono">{stashed ? "git stash pop" : "git stash"}</code></Action>
      </div>
    </Demo>
  );
}

export function RevertReset() {
  const node = (x: number, text: string, cls: string, ghost = false) => (
    <g key={text}>
      <circle cx={x} cy="34" r="11.5" className={ghost ? "fill-none stroke-ink/40" : cls} strokeWidth="2" strokeDasharray={ghost ? "4 4" : undefined} />
      <text x={x} y="37.7" textAnchor="middle" fontSize="10.5" fontWeight="700" className={`font-mono ${ghost ? "fill-muted" : ""}`} fill={ghost ? undefined : "#fff"}>{text}</text>
    </g>
  );
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <figure className={panel}>
        <figcaption className={`${mono} text-ink`}>git revert HEAD</figcaption>
        <svg viewBox="0 10 250 48" className="mx-auto block w-full max-w-[21.75rem]" aria-hidden="true">
          <path d="M25 34h200" className="stroke-ink/25" strokeWidth="2.2" />
          {node(25, "A", "fill-teal")}{node(90, "B", "fill-teal")}{node(155, "C", "fill-teal")}{node(220, "−C", "fill-brown")}
        </svg>
        <p className={note}>Un nouveau commit fait l'inverse de C. L'historique garde tout.</p>
      </figure>
      <figure className={panel}>
        <figcaption className={`${mono} text-ink`}>git reset --hard HEAD~1</figcaption>
        <svg viewBox="0 10 250 48" className="mx-auto block w-full max-w-[21.75rem]" aria-hidden="true">
          <path d="M25 34h65" className="stroke-ink/25" strokeWidth="2.2" />
          <path d="M101 34h42" className="stroke-ink/30" strokeWidth="2" strokeDasharray="4 4" />
          {node(25, "A", "fill-teal")}{node(90, "B", "fill-teal")}{node(155, "C", "", true)}
        </svg>
        <p className={note}>La branche recule sur B. C disparaît, avec le travail non commité.</p>
      </figure>
    </div>
  );
}

/** Branches move on, a tag stays on its commit. */
export function TagLine() {
  const commits = ["A", "B", "C", "D", "E"];
  const x = (i: number) => 48 + i * 100;
  return (
    <figure className={panel}>
        <svg viewBox="0 0 496 142" className="mx-auto block w-full max-w-xl" role="img" aria-label="Deux tags fixés sur leur commit, et la branche main qui avance">
          <path d={`M${x(0)} 92H${x(4)}`} className="stroke-ink/25" strokeWidth="3" />
          {commits.map((c, i) => (
            <g key={c}>
              <circle cx={x(i)} cy="92" r="13.8" className="fill-teal [r:22px] sm:[r:13.8px]" />
              <text x={x(i)} y="92" dy="0.35em" textAnchor="middle" fontWeight="700" fill="#ffffff" className="font-mono text-[18px] sm:text-[11.6px]">{c}</text>
            </g>
          ))}
          {([[1, "v1.0"], [3, "v1.1"]] as const).map(([i, name]) => (
            <g key={name}>
              <path d={`M${x(i)} 46V69`} className="stroke-amber" strokeWidth="2" />
              <path d={`M${x(i) - 32} 16h54l14 14-14 14h-54a5 5 0 0 1-5-5V21a5 5 0 0 1 5-5Z`} className="fill-amber/20 stroke-amber" strokeWidth="1.8" strokeLinejoin="round" />
              <text x={x(i) - 5} y="35" textAnchor="middle" fontWeight="700" className="fill-amber-ink font-mono text-[18px] sm:text-[13px]">{name}</text>
            </g>
          ))}
          <path d={`M${x(4)} 46V69`} className="stroke-teal" strokeWidth="2" />
          <rect x={x(4) - 33} y="16" width="66" height="28" rx="6" className="fill-teal/15 stroke-teal/60" strokeWidth="1.4" />
          <text x={x(4)} y="35" textAnchor="middle" fontWeight="700" className="fill-teal-dark font-mono text-[18px] sm:text-[13px]">main</text>
          <text x={x(1)} y="134" textAnchor="middle" className="fill-ink/70 text-[17px] sm:text-[13px]">Livrée au client</text>
          <text x={x(3)} y="134" textAnchor="middle" className="fill-ink/70 text-[17px] sm:text-[13px]">Corrigée</text>
        </svg>
      <figcaption className={`${note} mt-2 text-center`}>La branche avance à chaque commit, le tag ne bouge pas.</figcaption>
    </figure>
  );
}

/* ---------- Linux ---------- */

const PLACES: Record<string, { depth: number; name: string; rel: string }> = {
  "/": { depth: 0, name: "/", rel: "home/ada/data/ventes.csv" },
  "/home": { depth: 1, name: "home", rel: "ada/data/ventes.csv" },
  "/home/ada": { depth: 2, name: "ada", rel: "data/ventes.csv" },
  "/home/ada/documents": { depth: 3, name: "documents", rel: "../data/ventes.csv" },
  "/home/ada/data": { depth: 3, name: "data", rel: "ventes.csv" },
};

/** The relative path changes with the folder you are in; the absolute one doesn't. */
export function PathTree() {
  const [here, setHere] = useState("/home/ada");
  return (
    <Demo>
      <p className="font-display font-medium text-ink">Clique sur un dossier pour t'y placer</p>
      <div className="grid gap-5 sm:grid-cols-[1fr_1.2fr] sm:items-center">
        <ul className="flex flex-col gap-1">
          {Object.entries(PLACES).map(([path, p]) => (
            <li key={path} style={{ paddingLeft: `${p.depth * 1.15}rem` }}>
              <button
                type="button"
                onClick={() => setHere(path)}
                aria-pressed={here === path}
                className={`flex items-center gap-2 rounded-lg px-2.5 py-1 font-mono text-sm transition ${here === path ? "bg-teal/15 font-semibold text-teal-dark" : "text-ink/80 hover:bg-black/[0.05]"}`}
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                  <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
                </svg>
                {p.name}
                {here === path && <span className="font-sans text-xs font-medium">tu es ici</span>}
              </button>
            </li>
          ))}
          <li className="pl-[5.6rem] font-mono text-sm font-semibold text-brown-ink">ventes.csv</li>
        </ul>
        <dl className="flex flex-col gap-3 text-sm">
          <div>
            <dt className="text-muted">Résultat de <code className="font-mono">pwd</code></dt>
            <dd className="font-mono font-semibold text-ink">{here}</dd>
          </div>
          <div>
            <dt className="text-muted">Chemin relatif vers le fichier</dt>
            <dd className="font-mono font-semibold break-all text-teal-dark">{PLACES[here].rel}</dd>
          </div>
          <div>
            <dt className="text-muted">Chemin absolu, toujours le même</dt>
            <dd className="font-mono font-semibold break-all text-ink">/home/ada/data/ventes.csv</dd>
          </div>
        </dl>
      </div>
    </Demo>
  );
}

const WHO = ["Toi", "Ton groupe", "Les autres"];
const BITS: [string, string, number][] = [["r", "lire", 4], ["w", "écrire", 2], ["x", "exécuter", 1]];

export function ChmodCalc() {
  const [mode, setMode] = useState([7, 5, 5]);
  const letters = mode.map((n) => BITS.map(([l, , v]) => (n & v ? l : "-")).join("")).join("");
  return (
    <Demo>
      <p className="font-display font-medium text-ink">Coche les droits, lis le chiffre</p>
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        {WHO.map((who, i) => (
          <div key={who} className="flex flex-col items-center gap-2 rounded-xl border border-black/10 px-2 py-3">
            <p className="text-center text-sm font-semibold text-ink">{who}</p>
            {BITS.map(([l, verb, v]) => {
              const on = Boolean(mode[i] & v);
              return (
                <button
                  key={l}
                  type="button"
                  aria-pressed={on}
                  aria-label={`${tr(who)} : ${tr(verb)}`}
                  onClick={() => setMode(mode.map((n, k) => (k === i ? n ^ v : n)))}
                  className={`flex w-full max-w-36 items-center justify-between rounded-lg border px-2.5 py-1.5 text-sm transition ${on ? "border-teal bg-teal/15 text-teal-dark" : "border-black/12 text-muted"}`}
                >
                  <span><b className="font-mono font-semibold">{l}</b><span className="ml-1.5 hidden sm:inline">{verb}</span></span>
                  <span className="font-mono">{v}</span>
                </button>
              );
            })}
            <p className="font-display text-2xl font-semibold text-ink">{mode[i]}</p>
          </div>
        ))}
      </div>
      <p className="text-center font-mono text-base font-semibold text-ink">
        chmod {mode.join("")} analyse.sh <span className="ml-3 whitespace-nowrap text-teal-dark">-{letters}</span>
      </p>
    </Demo>
  );
}

export function RedirectDemo() {
  const [lines, setLines] = useState(["Lyon"]);
  const [last, setLast] = useState("");
  const run = (op: ">" | ">>") => {
    setLines(op === ">" ? ["Paris"] : [...lines, "Paris"].slice(-6));
    setLast(op);
  };
  return (
    <Demo>
      <p className="font-display font-medium text-ink">Lance chaque commande et regarde le fichier</p>
      <div className="grid gap-4 sm:grid-cols-[auto_1fr] sm:items-center">
        <div className="flex flex-col items-start gap-2.5">
          <Action onClick={() => run(">")}><code className="font-mono">{'echo "Paris" > villes.txt'}</code></Action>
          <Action onClick={() => run(">>")}><code className="font-mono">{'echo "Paris" >> villes.txt'}</code></Action>
          <button type="button" onClick={() => { setLines(["Lyon"]); setLast(""); }} className="px-4 text-sm text-muted hover:text-ink">Remettre à zéro</button>
        </div>
        <div className="min-h-44 rounded-xl border border-black/12">
          <p className="border-b border-black/10 px-4 py-1.5 font-mono text-xs text-muted">villes.txt</p>
          <pre className="px-4 py-2 font-mono text-sm leading-6 text-ink">{lines.join("\n")}</pre>
        </div>
      </div>
      <p className={note} aria-live="polite">
        {last === ">" ? "Tout ce que le fichier contenait a été remplacé." : last === ">>" ? "La ligne s'est ajoutée à la fin, le reste est toujours là." : "Le fichier contient déjà une ligne : Lyon."}
      </p>
    </Demo>
  );
}

const CSV = ["date,ville,produit,montant", "2026-01-03,Paris,Clavier,49", "2026-01-03,Lyon,Souris,19", "2026-01-04,Paris,Écran,189", "2026-01-05,Lille,Souris,19", "2026-01-05,Paris,Souris,19"];
const CITIES = ["Paris", "Lyon", "Paris", "Lille", "Paris"];
const PIPE: [string, string[], string][] = [
  ["ventes.csv", CSV, "Le fichier de départ, avec son en-tête."],
  ["tail -n +2", CSV.slice(1), "On repart de la deuxième ligne : l'en-tête est retiré."],
  ["cut -d',' -f2", CITIES, "On coupe sur les virgules et on garde la deuxième colonne."],
  ["sort", [...CITIES].sort(), "Les villes identiques se retrouvent côte à côte."],
  ["uniq -c", ["1 Lille", "1 Lyon", "3 Paris"], "Les lignes identiques qui se suivent sont comptées."],
];

export function PipeSteps() {
  const [step, setStep] = useState(0);
  return (
    <Demo>
      <Choices label="Étape" value={String(step)} onChange={(k) => setStep(Number(k))} options={PIPE.map(([cmd], i) => [String(i), cmd])} />
      <pre className="min-h-44 overflow-x-auto rounded-xl border border-black/12 px-4 py-3 font-mono text-sm leading-6 text-ink">{PIPE[step][1].map(tr).join("\n")}</pre>
      <p className={note} aria-live="polite">{PIPE[step][2]}</p>
    </Demo>
  );
}

/* ---------- Power BI ---------- */

const SALES = [20, 21, 19, 22, 21, 38, 43, 47];
const SALES_MONTHS = ["Janv.", "Févr.", "Mars", "Avr.", "Mai", "Juin", "Juil.", "Août"];
/** Free delivery starts after this month. */
const CHANGE = 4;
const saleX = (i: number) => 36 + i * 43;
const saleY = (v: number) => 164 - v * 2.6;
const salesPoints = SALES.map((v, i): [number, number] => [saleX(i), saleY(v)]);
const salesArea = (from: number) =>
  `${smoothPath(salesPoints, from)}L${saleX(SALES.length - 1)} ${saleY(0)}L${saleX(from)} ${saleY(0)}Z`;

const Tag = ({ x, y, w, text, className }: { x: number; y: number; w: number; text: string; className: string }) => (
  <g className="pointer-events-none">
    <rect x={x - w / 2} y={y - 9} width={w} height="18" rx="9" className={className} />
    <text x={x} y={y + 3.8} textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#ffffff">{text}</text>
  </g>
);

/** The same sales twice: as a plain chart, then with the message. A month's figure shows on hover. */
function SalesPlot({ told, label }: { told: boolean; label: string }) {
  const [month, setMonth] = useState<number | null>(null);
  const id = told ? "sales-told" : "sales-shown";
  const last = SALES.length - 1;
  return (
    <svg viewBox="0 0 360 188" className="mt-3 w-full" role="img" aria-label={label} onPointerLeave={() => setMonth(null)}>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--color-teal)" stopOpacity={told ? 0.32 : 0.18} />
          <stop offset="1" stopColor="var(--color-teal)" stopOpacity="0" />
        </linearGradient>
      </defs>
      {told ? (
        <>
          <rect x={saleX(CHANGE)} y="26" width={saleX(last) - saleX(CHANGE)} height={saleY(0) - 26} className="fill-teal/[0.06]" />
          <path d={`M${saleX(0)} ${saleY(0)}H${saleX(last)}`} className="stroke-ink/25" />
        </>
      ) : (
        [0, 20, 40].map((v) => (
          <g key={v}>
            <path d={`M${saleX(0)} ${saleY(v)}H${saleX(last)}`} className={v ? "stroke-ink/10" : "stroke-ink/25"} />
            <text x="26" y={saleY(v) + 3.5} textAnchor="end" fontSize="10" className="fill-muted">{v}</text>
          </g>
        ))
      )}
      {SALES_MONTHS.map((m, i) => (
        <text key={m} x={saleX(i)} y="181" textAnchor="middle" fontSize="10" className={month === i ? "fill-ink" : "fill-muted"}>{m}</text>
      ))}
      <path d={salesArea(told ? CHANGE : 0)} fill={`url(#${id})`} />
      <path d={smoothPath(salesPoints)} fill="none" className={told ? "stroke-ink/30" : "stroke-teal"} strokeWidth="2.2" strokeLinecap="round" />
      {told ? (
        <>
          <path d={smoothPath(salesPoints, CHANGE)} fill="none" className="stroke-teal" strokeWidth="3" strokeLinecap="round" />
          <path d={`M${saleX(CHANGE)} 26V${saleY(0)}`} className="stroke-brown" strokeDasharray="3 4" strokeWidth="1.4" />
          <Tag x={saleX(CHANGE)} y={17} w={108} text="Livraison gratuite" className="fill-brown" />
          <circle cx={saleX(CHANGE)} cy={saleY(SALES[CHANGE])} r="4.5" className="fill-white stroke-brown" strokeWidth="2" />
          <text x={saleX(CHANGE) - 9} y={saleY(SALES[CHANGE]) - 9} textAnchor="end" fontSize="12" fontWeight="600" className="fill-ink/70">21 k€</text>
          <circle cx={saleX(last)} cy={saleY(SALES[last])} r="4.5" className="fill-white stroke-teal" strokeWidth="2.4" />
          <text x={saleX(last) + 6} y={saleY(SALES[last]) - 11} textAnchor="end" fontSize="16" fontWeight="700" className="fill-teal-dark">47 k€</text>
        </>
      ) : (
        salesPoints.map(([x, y], i) => <circle key={x} cx={x} cy={y} r={month === i ? 4.5 : 3} className="fill-white stroke-teal" strokeWidth="1.8" />)
      )}
      {month !== null && !(told && (month === CHANGE || month === last)) && (
        <>
          {told && <circle cx={saleX(month)} cy={saleY(SALES[month])} r="4" className="fill-white stroke-teal" strokeWidth="2" />}
          <Tag x={saleX(month)} y={saleY(SALES[month]) - 17} w={40} text={`${SALES[month]} k€`} className="fill-[#3a6b77]" />
        </>
      )}
      {salesPoints.map(([x], i) => <rect key={x} x={x - 21} y="0" width="42" height="188" fill="transparent" onPointerEnter={() => setMonth(i)} />)}
    </svg>
  );
}

/** The same curve: shown, then told. */
export function ShowOrTell() {
  const card = "flex flex-col rounded-2xl border border-black/10 bg-white p-5 shadow-sm sm:p-6";
  const foot = `${note} mt-3 border-t border-black/[0.06] pt-3`;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <figure className={card}>
        <p className="font-display text-[0.9375rem] leading-snug text-ink/75">Ventes par mois, en k€</p>
        <SalesPlot told={false} label="Une courbe de ventes sans explication" />
        <figcaption className={foot}><b className="font-semibold text-ink">Dataviz : </b>je vois que ça monte.</figcaption>
      </figure>
      <figure className={card}>
        <p className="font-display text-[0.9375rem] font-semibold leading-snug text-ink">La livraison gratuite a doublé les ventes</p>
        <SalesPlot told label="La même courbe, avec un titre et une annotation" />
        <figcaption className={foot}><b className="font-semibold text-ink">Storytelling : </b>je sais pourquoi, et quoi en faire.</figcaption>
      </figure>
    </div>
  );
}

function Drawn({ items }: { items: [string, string, ReactNode][] }) {
  return (
    <ul className={`grid gap-4 sm:grid-cols-2 ${items.length === 3 ? "lg:grid-cols-3" : ""}`}>
      {items.map(([title, text, art]) => (
        <li key={title} className={panel}>
          <svg viewBox="0 0 160 90" className="h-28 w-full" aria-hidden="true">{art}</svg>
          <p className="mt-3 font-display font-semibold text-ink">{title}</p>
          <p className="mt-1 text-[0.9375rem] leading-relaxed text-ink/80">{text}</p>
        </li>
      ))}
    </ul>
  );
}

const frame = <rect x="1" y="1" width="158" height="88" rx="6" className="fill-none stroke-ink/25" strokeWidth="1.5" />;
const RAINBOW = ["#d94f4f", "#e8a13a", "#4aa564", "#3f7fc4", "#8a5bb5", "#d1609a"];

export function ThreeMistakes() {
  return (
    <Drawn
      items={[
        ["Trop d'informations", "Quinze graphiques, on ne sait pas où regarder. Garde les plus utiles.", (
          <>
            {frame}
            {Array.from({ length: 15 }, (_, i) => {
              const x = 7 + (i % 5) * 30, y = 7 + Math.floor(i / 5) * 27;
              return (
                <g key={i}>
                  <rect x={x} y={y} width="26" height="23" rx="2" className="fill-ink/[0.07]" />
                  {i % 3 === 0 ? <path d={`M${x + 4} ${y + 17}l6-7 5 4 7-9`} fill="none" className="stroke-teal" strokeWidth="1.8" />
                    : i % 3 === 1 ? [8, 13, 6].map((h, k) => <rect key={k} x={x + 5 + k * 6} y={y + 19 - h} width="4" height={h} className="fill-teal/70" />)
                    : <circle cx={x + 13} cy={y + 11.5} r="6.5" className="fill-teal/25 stroke-teal" strokeWidth="2.5" strokeDasharray="14 40" />}
                </g>
              );
            })}
          </>
        )],
        ["Pas assez d'informations", "Un chiffre seul, sans unité ni période. Impossible de dire s'il est bon.", (
          <>
            {frame}
            <text x="80" y="58" textAnchor="middle" fontSize="38" fontWeight="700" className="fill-ink">842</text>
          </>
        )],
        ["Trop de couleurs", "Si tout est en couleur, rien ne ressort. Une couleur doit avoir un sens.", (
          <>
            {frame}
            {[38, 54, 30, 62, 46, 24].map((h, i) => <rect key={i} x={14 + i * 23} y={80 - h} width="16" height={h} rx="1.5" fill={RAINBOW[i]} />)}
          </>
        )],
      ]}
    />
  );
}

export function PublishFlow() {
  const box = (title: string, sub: string, art: ReactNode) => (
    <div className={`${panel} flex w-full flex-1 flex-col items-center text-center`}>
      <svg viewBox="0 0 80 56" className="h-16 w-24" fill="none" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" aria-hidden="true">{art}</svg>
      <p className="mt-2 font-display text-[0.95rem] font-semibold text-ink">{title}</p>
      <p className="mt-0.5 text-xs text-muted">{sub}</p>
    </div>
  );
  const bars = (x: number, y: number) => [10, 16, 7].map((h, i) => <rect key={i} x={x + i * 7} y={y - h} width="4.5" height={h} className="fill-teal" />);
  return (
    <div className="flex flex-col items-center gap-2 sm:flex-row">
      {box("Power BI Desktop", "Tu construis le rapport", <><rect x="14" y="6" width="52" height="34" rx="4" className="stroke-ink/60" /><path d="M6 48h68" className="stroke-ink/60" />{bars(30, 34)}</>)}
      <FlowArrow />
      {box("Espace de travail", "Le rapport est en ligne", <><path d="M24 46a12 12 0 0 1-1.500-23.900A18 18 0 0 1 57 19a13.500 13.500 0 0 1-1.500 27z" className="fill-teal/10 stroke-teal" />{bars(31, 40)}</>)}
      <FlowArrow />
      {box("Tes collègues", "Sur ordinateur ou téléphone", <><rect x="8" y="10" width="42" height="32" rx="4" className="stroke-ink/60" /><path d="M8 18h42" className="stroke-ink/60" />{bars(19, 38)}<rect x="57" y="14" width="17" height="30" rx="3.500" className="stroke-ink/60" />{[8, 12].map((h, i) => <rect key={h} x={61 + i * 5} y={38 - h} width="3.500" height={h} className="fill-teal" />)}</>)}
    </div>
  );
}
