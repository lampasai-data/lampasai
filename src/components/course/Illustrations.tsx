/** @jsxImportSource ../../lib/words */
import { tr } from "../../lib/words/words";
import { useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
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
      {off && <path d="M96 4l68 58M164 4L96 62" className="stroke-amber-ink" strokeWidth="3" strokeLinecap="round" />}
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
      <path d={tone === "teal" ? "M0 -13V-26" : "M0 13V26"} className={tone === "teal" ? "stroke-teal" : "stroke-brown"} strokeWidth="2" />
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
      <circle r="21" className={`${move} ${tone}`} />
      <text y="5" textAnchor="middle" fontSize="15" fontWeight="600" fill="#fff" className="font-mono">{name}</text>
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
          <path d="M80 140H240" className="stroke-teal/50" strokeWidth="4" />
          <path d={link} style={{ d: `path("${link}")` } as CSSProperties} fill="none" className={`${move} ${merged ? "stroke-teal/50" : "stroke-brown/50"}`} strokeWidth="4" />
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
      <circle cx={x} cy="34" r="17" className={ghost ? "fill-none stroke-ink/40" : cls} strokeWidth="2" strokeDasharray={ghost ? "4 4" : undefined} />
      <text x={x} y="39" textAnchor="middle" fontSize="13" fontWeight="600" className={`font-mono ${ghost ? "fill-muted" : ""}`} fill={ghost ? undefined : "#fff"}>{text}</text>
    </g>
  );
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <figure className={panel}>
        <figcaption className={`${mono} text-ink`}>git revert HEAD</figcaption>
        <svg viewBox="0 0 250 68" className="w-full" aria-hidden="true">
          <path d="M25 34h200" className="stroke-ink/30" strokeWidth="3" />
          {node(25, "A", "fill-teal")}{node(90, "B", "fill-teal")}{node(155, "C", "fill-teal")}{node(220, "−C", "fill-brown")}
        </svg>
        <p className={note}>Un nouveau commit fait l'inverse de C. L'historique garde tout.</p>
      </figure>
      <figure className={panel}>
        <figcaption className={`${mono} text-ink`}>git reset --hard HEAD~1</figcaption>
        <svg viewBox="0 0 250 68" className="w-full" aria-hidden="true">
          <path d="M25 34h65" className="stroke-ink/30" strokeWidth="3" />
          <path d="M107 34h31" className="stroke-ink/30" strokeWidth="2" strokeDasharray="4 4" />
          {node(25, "A", "fill-teal")}{node(90, "B", "fill-teal")}{node(155, "C", "", true)}
        </svg>
        <p className={note}>La branche recule sur B. C disparaît, avec le travail non commité.</p>
      </figure>
    </div>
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
const salesPoints = SALES.map((v, i): [number, number] => [18 + i * 30, 128 - v * 2]);
const salesLine = smoothPath(salesPoints);

/** The same curve: shown, then told. */
export function ShowOrTell() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <figure className={panel}>
        <svg viewBox="0 0 250 140" className="w-full" role="img" aria-label="Une courbe de ventes sans explication">
          <text x="125" y="14" textAnchor="middle" fontSize="11" className="fill-ink">Ventes par mois</text>
          {[48, 88, 128].map((y) => <path key={y} d={`M10 ${y}H240`} className="stroke-ink/15" />)}
          <path d={salesLine} fill="none" className="stroke-teal" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <figcaption className={note}><b className="font-semibold text-ink">Dataviz : </b>je vois que ça monte.</figcaption>
      </figure>
      <figure className={panel}>
        <svg viewBox="0 0 250 140" className="w-full" role="img" aria-label="La même courbe, avec un titre et une annotation">
          <text x="2" y="14" fontSize="11.5" fontWeight="700" className="fill-ink">La livraison gratuite a doublé les ventes</text>
          <path d="M10 128H240" className="stroke-ink/25" />
          <path d="M138 34V128" className="stroke-brown" strokeDasharray="3 4" strokeWidth="1.5" />
          <text x="132" y="44" textAnchor="end" fontSize="10.5" className="fill-brown-ink">Livraison gratuite</text>
          <path d={salesLine} fill="none" className="stroke-ink/30" strokeWidth="1.8" strokeLinecap="round" />
          <path d={smoothPath(salesPoints, 4)} fill="none" className="stroke-teal" strokeWidth="2.2" strokeLinecap="round" />
          <text x="240" y="28" textAnchor="end" fontSize="12" fontWeight="700" className="fill-teal-dark">47 k€</text>
        </svg>
        <figcaption className={note}><b className="font-semibold text-ink">Storytelling : </b>je sais pourquoi, et quoi en faire.</figcaption>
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
        ["Trop d'informations", "Quinze graphiques sur une page : on ne sait pas où regarder. Garde ceux qui répondent à la question, déplace les autres.", (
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
        ["Pas assez d'informations", "Un chiffre seul, sans unité, sans période, sans comparaison. Impossible de dire s'il est bon.", (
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

type SlideItem = { tab: string; title: string; text: string; art: ReactNode };

/**
 * Drawings gone through one at a time, sideways (swipe, buttons, or arrow keys
 * once inside), the last view showing them all together.
 */
function Slides({ items, label, box = "0 0 160 90" }: { items: SlideItem[]; label: string; box?: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  const last = items.length;
  // A summary on two rows leaves more height to each drawing.
  const tall = items.length > 4;

  function show(i: number) {
    const el = track.current;
    if (!el) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollTo({ left: Math.min(last, Math.max(0, i)) * el.clientWidth, behavior: calm ? "auto" : "smooth" });
  }

  // Past either end, the arrow is left to the course: previous or next page.
  function onKey(e: KeyboardEvent) {
    const next = e.key === "ArrowRight" ? at + 1 : e.key === "ArrowLeft" ? at - 1 : -1;
    if (next < 0 || next > last) return;
    e.preventDefault();
    e.stopPropagation();
    show(next);
  }

  const button = "flex h-9 w-9 items-center justify-center rounded-full border border-teal/40 text-teal-dark transition enabled:hover:bg-teal/10 disabled:opacity-35";
  return (
    <div data-no-zone role="group" aria-label={label} onKeyDown={onKey} className="overflow-hidden rounded-2xl border border-black/10 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-3 px-4 pt-4 sm:px-5">
        <div className="hidden sm:block">
          <Choices label={label} value={String(at)} onChange={(k) => show(Number(k))} options={[...items.map((x, i): [string, string] => [String(i), x.tab]), [String(last), "En résumé"]]} />
        </div>
        <p className="text-sm font-medium text-ink/80 sm:hidden">{at < last ? items[at].tab : "En résumé"}</p>
        <div className="flex shrink-0 items-center gap-2">
          <button type="button" aria-label="Précédent" disabled={at === 0} onClick={() => show(at - 1)} className={button}>
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>
          </button>
          <button type="button" aria-label="Suivant" disabled={at === last} onClick={() => show(at + 1)} className={button}>
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
          </button>
        </div>
      </div>
      <div
        ref={track}
        onScroll={(e) => setAt(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="course-noscrollbar flex snap-x snap-mandatory overflow-x-auto"
      >
        {items.map((x) => (
          <section key={x.title} className="flex w-full shrink-0 snap-start snap-always flex-col items-center justify-center gap-3 px-5 pt-4 pb-5 text-center">
            <svg viewBox={box} className={`h-40 w-full ${tall ? "sm:h-60" : "sm:h-[clamp(6rem,17dvh,12rem)]"}`} aria-hidden="true">{x.art}</svg>
            <div>
              <p className="font-display text-xl font-semibold text-ink">{x.title}</p>
              <p className="mt-1 leading-relaxed text-ink/80">{x.text}</p>
            </div>
          </section>
        ))}
        <ul className={`grid w-full shrink-0 snap-start snap-always grid-cols-2 gap-3 p-4 sm:px-5 ${tall ? "lg:grid-cols-3" : "lg:grid-cols-4"}`}>
          {items.map((x) => (
            <li key={x.title} className="rounded-xl border border-black/10 p-3 text-center">
              <svg viewBox={box} className="h-16 w-full" aria-hidden="true">{x.art}</svg>
              <p className="mt-2 font-display text-sm font-semibold text-ink">{x.title}</p>
              <p className="mt-0.5 hidden text-[0.8rem] leading-snug text-ink/80 sm:block">{x.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function EyeSignals() {
  return (
    <Slides
      label="Attributs pré-attentifs"
      items={[
        { tab: "Position", title: "Position et longueur", text: "Les plus précises. Parfaites pour comparer des valeurs : barres, courbes.", art: (
          <>{[130, 96, 74, 52].map((w, i) => <rect key={w} x="12" y={10 + i * 19} width={w} height="13" rx="2" className={i ? "fill-teal/40" : "fill-teal"} />)}</>
        ) },
        { tab: "Couleur", title: "Couleur", text: "Idéale pour attirer l'œil ou distinguer des groupes. Peu précise pour lire une quantité.", art: (
          <>{Array.from({ length: 18 }, (_, i) => <circle key={i} cx={20 + (i % 6) * 24} cy={20 + Math.floor(i / 6) * 25} r="8" className={i === 9 ? "fill-amber" : "fill-ink/20"} />)}</>
        ) },
        { tab: "Taille", title: "Taille", text: "Fait ressortir l'important : le grand chiffre se lit en premier, les comparaisons ensuite.", art: (
          <>
            <path d="M7 1h146a6 6 0 0 1 6 6v9H1V7a6 6 0 0 1 6-6z" fill="#2d5864" />
            <text x="8" y="11.8" fontSize="8.5" fontWeight="600" fill="#ffffff">Commandes du jour</text>
            {frame}
            <text x="80" y="61" textAnchor="middle" fontSize="50" fontWeight="700" className="fill-teal-dark">27</text>
            <text x="8" y="81" fontSize="9" className="fill-ink/70">Hier : 24</text>
            <path d="m66 81 4.5-7.5L75 81z" className="fill-green" />
            <text x="78" y="81" fontSize="9" fontWeight="700" className="fill-green-ink">+3</text>
            <text x="152" y="81" textAnchor="end" fontSize="9" className="fill-ink/70">Objectif : 25</text>
          </>
        ) },
        { tab: "Forme", title: "Forme et orientation", text: "Utiles pour distinguer quelques catégories ou montrer un sens.", art: (
          <>{Array.from({ length: 18 }, (_, i) => {
            const x = 20 + (i % 6) * 24, y = 20 + Math.floor(i / 6) * 25;
            return <path key={i} d={i === 10 ? `M${x - 7} ${y - 7}l14 14` : `M${x} ${y - 9}v18`} className="stroke-teal" strokeWidth="4" strokeLinecap="round" />;
          })}</>
        ) },
      ]}
    />
  );
}

export function Gestalt() {
  const dot = (x: number, y: number, cls = "fill-teal") => <circle key={`${x}-${y}`} cx={x} cy={y} r="5" className={cls} />;
  const grid = (xs: number[], ys: number[], cls?: (i: number) => string) => xs.flatMap((x, i) => ys.map((y) => dot(x, y, cls?.(i))));
  const items: SlideItem[] = [
    { tab: "Proximité", title: "Proximité", text: "Ce qui est proche va ensemble. Place chaque titre près de son graphique.", art: grid([20, 36, 52, 84, 100, 116], [22, 38, 54]) },
    { tab: "Similarité", title: "Similarité", text: "Ce qui se ressemble va ensemble. Garde la même couleur pour la même donnée, sur toutes les pages.", art: grid([28, 48, 68, 88, 108], [22, 38, 54], (i) => (i % 2 ? "fill-brown" : "fill-teal")) },
    { tab: "Région", title: "Région commune", text: "Ce qui partage un cadre ou un fond forme un groupe. Réunis tes indicateurs dans une même zone.", art: (
      <>
        <rect x="16" y="10" width="54" height="56" rx="8" className="fill-teal/15 stroke-teal/50" />
        {grid([32, 54, 86, 108], [24, 38, 52])}
      </>
    ) },
    { tab: "Continuité", title: "Continuité", text: "L'œil suit les alignements. Range tes visuels sur une grille.", art: (
      <>{[16, 30, 44, 58, 72, 86, 100, 114].map((x, i) => dot(x, 38 + Math.round(18 * Math.sin(i * 0.8))))}</>
    ) },
    { tab: "Clôture", title: "Clôture", text: "Le cerveau complète une forme inachevée. Inutile de tout encadrer.", art: (
      <circle key="ring" cx="68" cy="38" r="24" fill="none" strokeWidth="5" strokeDasharray="26 12" className="stroke-teal" />
    ) },
    { tab: "Fond", title: "Figure et fond", text: "L'œil sépare le sujet du décor. Fond neutre, donnée importante en couleur.", art: (
      <>
        {[18, 38, 78, 98].map((x, i) => <rect key={x} x={x} y={[38, 30, 34, 42][i]} width="14" height={[28, 36, 32, 24][i]} rx="2" className="fill-black/15" />)}
        <rect x="58" y="12" width="14" height="54" rx="2" className="fill-teal" />
      </>
    ) },
  ];
  return <Slides label="Principes de Gestalt" box="0 0 136 76" items={items} />;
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
      {box("Tes collègues", "Dans leur navigateur ou sur leur téléphone", <><rect x="8" y="10" width="42" height="32" rx="4" className="stroke-ink/60" /><path d="M8 18h42" className="stroke-ink/60" />{bars(19, 38)}<rect x="57" y="14" width="17" height="30" rx="3.500" className="stroke-ink/60" />{[8, 12].map((h, i) => <rect key={h} x={61 + i * 5} y={38 - h} width="3.500" height={h} className="fill-teal" />)}</>)}
    </div>
  );
}
