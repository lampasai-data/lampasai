/** @jsxImportSource ../../lib/words */
import { Fragment, useState, type ReactNode } from "react";
import { DiagramArrow, FlowArrow } from "./Arrows";
import { Demo } from "./DataDiagrams";
import { COURSE_LOGOS } from "./logos";
import { Badge } from "./People";
import PickTiles from "./PickTiles";
import { Dot } from "./SharedBranch";

// Small demos of the Git course: installing, the three areas, local and remote,
// the words of the history, and a conflict to settle.

const caption = "text-[0.9375rem] leading-relaxed text-ink/85";
const panel = "flex flex-col rounded-xl border border-black/10 bg-white p-4";
const icon = (art: ReactNode) => (
  <svg viewBox="0 0 24 24" className="h-8 w-8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{art}</svg>
);
const Cmd = ({ children }: { children: string }) => <code className="rounded-md bg-teal/10 px-2 py-0.5 font-mono text-[0.85rem] font-medium text-teal-dark">{children}</code>;

/** Commits in a row, the ones that have just arrived ringed in green. */
const Row = ({ ids, fresh = [] }: { ids: string[]; fresh?: string[] }) => (
  <svg viewBox={`0 0 ${ids.length * 44} 36`} className="block h-auto w-full" style={{ maxWidth: ids.length * 61 }} aria-hidden="true">
    <path d={`M22 18H${ids.length * 44 - 22}`} className="stroke-ink/25" strokeWidth="2" />
    {ids.map((id, i) => <Dot key={id} id={id} x={22 + i * 44} y={18} mark={fresh.includes(id) ? "same" : undefined} />)}
  </svg>
);

/* ---------- Install ---------- */

type System = "windows" | "mac" | "linux";
const INSTALL: Record<System, { label: string; icon: ReactNode; steps: [string, string?][] }> = {
  windows: {
    label: "Windows",
    icon: <svg viewBox="0 0 24 24" className="h-8 w-8" fill="currentColor" aria-hidden="true"><path d="M3 5.300 10.700 4.200v7.300H3ZM11.800 4 21 2.700v8.800h-9.200ZM3 12.500h7.700v7.300L3 18.700ZM11.800 12.500H21v8.800L11.800 20Z" /></svg>,
    steps: [["Télécharge l'installeur sur", "git-scm.com"], ["Garde les options par défaut"], ["Éditeur : VS Code ou Bloc-notes, plutôt que Vim"], ["Branche par défaut : choisis", "main"]],
  },
  mac: {
    label: "macOS",
    icon: icon(<path d="M9 9V6.500A2.500 2.500 0 1 0 6.500 9h11A2.500 2.500 0 1 0 15 6.500v11a2.500 2.500 0 1 0 2.500-2.500h-11A2.500 2.500 0 1 0 9 17.500Z" />),
    steps: [["Avec Homebrew, le gestionnaire de logiciels du Mac :", "brew install git"], ["Ou avec les outils Apple :", "xcode-select --install"]],
  },
  linux: {
    label: "Linux",
    // On white in both themes: the black of the penguin is lost on a dark tile.
    icon: <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#ffffff] p-[3px]"><img src={COURSE_LOGOS.linux} alt="" className="h-full w-full object-contain" /></span>,
    steps: [["Mets à jour la liste des logiciels :", "sudo apt update"], ["Installe Git :", "sudo apt install git"]],
  },
};

export function InstallGit() {
  const [system, setSystem] = useState<System>("windows");
  const { steps } = INSTALL[system];
  return (
    <Demo>
      <PickTiles label="Système" value={system} onChange={setSystem} options={(Object.keys(INSTALL) as System[]).map((key) => ({ key, label: INSTALL[key].label, icon: INSTALL[key].icon }))} />
      <ol key={system} className="flex animate-[course-step-in_.25s_ease-out] flex-col divide-y divide-black/[0.07]">
        {steps.map(([text, code], i) => (
          <li key={text} className="flex items-start gap-3 py-3 first:pt-1 last:pb-1">
            <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal/12 text-xs font-semibold text-teal-dark">{system === "mac" ? "AB"[i] : i + 1}</span>
            <span className={`${caption} flex flex-wrap items-center gap-x-2 gap-y-1`}><span>{text}</span>{code && <Cmd>{code}</Cmd>}</span>
          </li>
        ))}
      </ol>
      {system === "linux" && <p className="text-sm text-muted">Pour Debian et Ubuntu.</p>}
    </Demo>
  );
}

/* ---------- Who signs a commit ---------- */

export function CommitCard() {
  return (
    <div className="flex items-center gap-4 rounded-2xl border border-black/10 bg-white p-4 shadow-sm sm:p-5">
      <svg viewBox="0 0 48 48" className="h-12 w-12 shrink-0" aria-hidden="true"><Badge who="Toi" x={24} y={24} r={24} /></svg>
      <div className="min-w-0 flex-1">
        <p className="font-display font-semibold text-ink">Ajoute le README</p>
        <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-sm">
          <span className="rounded-md bg-amber/20 px-2 py-0.5 font-medium text-amber-ink">Ton Nom</span>
          <span className="rounded-md bg-amber/20 px-2 py-0.5 font-medium text-amber-ink">ton.email@example.com</span>
        </p>
      </div>
      <code className="hidden rounded-md bg-teal/10 px-2 py-1 font-mono text-sm font-medium text-teal-dark sm:block">3f2a1c4</code>
    </div>
  );
}

/* ---------- The three areas ---------- */

type Area = "edit" | "add" | "commit";
const AREA_TEXT: Record<Area, string> = {
  edit: "Deux fichiers modifiés. Rien n'est encore prêt ni enregistré.",
  add: "index.html est prêt pour la prochaine version. style.css attend.",
  commit: "Un nouveau commit, C, enregistre index.html. style.css reste modifié.",
};

export function ThreeAreas() {
  const [step, setStep] = useState<Area>("edit");
  const file = (name: string, state: string, ready = false) => (
    <span className={`flex w-full items-center justify-between gap-2 rounded-lg border px-3 py-1.5 font-mono text-[0.8125rem] font-medium text-ink ${ready ? "border-green/50 bg-green/12" : "border-amber/60 bg-amber/15"}`}>
      {name}
      <span className={`font-sans text-xs ${ready ? "text-green-ink" : "text-amber-ink"}`}>{state}</span>
    </span>
  );
  const area = (title: string, sub: string, on: boolean, content: ReactNode) => (
    <div className={`flex w-full min-w-0 flex-1 flex-col rounded-xl border p-4 transition ${on ? "border-teal/60 bg-teal/[0.06]" : "border-black/10"}`}>
      <p className="font-display text-[0.95rem] font-semibold text-ink">{title}</p>
      <p className="text-sm text-muted">{sub}</p>
      <div className="mt-3 flex min-h-[4.75rem] flex-col justify-center gap-2">{content}</div>
    </div>
  );
  const empty = <p className="text-center text-sm text-muted">Vide</p>;
  return (
    <Demo>
      <PickTiles
        label="Étape"
        value={step}
        onChange={setStep}
        options={[
          { key: "edit", label: "Modifier", icon: icon(<path d="M4 20h4L19 9l-4-4L4 16ZM13 7l4 4" />) },
          { key: "add", label: "git add", icon: icon(<><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M12 8.500v7M8.500 12h7" /></>) },
          { key: "commit", label: "git commit", icon: icon(<><circle cx="12" cy="12" r="4" /><path d="M2.500 12H8M16 12h5.500" /></>) },
        ]}
      />
      <div className="flex flex-col items-center gap-2 sm:flex-row">
        {area("Répertoire de travail", "Tes fichiers", step === "edit", <>{step === "edit" && file("index.html", "modifié")}{file("style.css", "modifié")}</>)}
        <FlowArrow />
        {area("Index", "Ce qui est prêt", step === "add", step === "add" ? file("index.html", "prêt", true) : empty)}
        <FlowArrow />
        {area("Dépôt", "L'historique", step === "commit", <Row ids={step === "commit" ? ["A", "B", "C"] : ["A", "B"]} fresh={step === "commit" ? ["C"] : []} />)}
      </div>
      <p className={caption} aria-live="polite">{AREA_TEXT[step]}</p>
    </Demo>
  );
}

/* ---------- Local and remote ---------- */

type Move = "clone" | "push" | "pull";
const MOVES: Record<Move, { local: string[]; remote: string[]; freshLocal: string[]; freshRemote: string[]; text: string; art: ReactNode }> = {
  clone: { local: ["A", "B"], remote: ["A", "B"], freshLocal: ["A", "B"], freshRemote: [], text: "Copie tout le dépôt sur ta machine. Une seule fois, au début.", art: <><rect x="8.500" y="8.500" width="11.500" height="11.500" rx="2.500" /><path d="M15.500 8.500V6.500A2.500 2.500 0 0 0 13 4H6.500A2.500 2.500 0 0 0 4 6.500V13a2.500 2.500 0 0 0 2.500 2.500h2" /></> },
  push: { local: ["A", "B", "C"], remote: ["A", "B", "C"], freshLocal: [], freshRemote: ["C"], text: "Envoie ton nouveau commit C vers GitHub.", art: <path d="M12 20V5M6 11l6-6 6 6" /> },
  pull: { local: ["A", "B", "C", "D"], remote: ["A", "B", "C", "D"], freshLocal: ["D"], freshRemote: [], text: "Récupère le commit D, qu'Alice a envoyé sur GitHub.", art: <path d="M12 4v15M6 13l6 6 6-6" /> },
};

export function LocalRemote() {
  const [move, setMove] = useState<Move>("clone");
  const m = MOVES[move];
  const side = (who: "Toi" | "GitHub", title: string, sub: string, ids: string[], fresh: string[]) => (
    <div className={`${panel} w-full flex-1 ${fresh.length ? "border-green/50 bg-green/[0.05]" : ""}`}>
      <div className="flex items-center gap-3">
        <svg viewBox="0 0 36 36" className="h-9 w-9 shrink-0" aria-hidden="true"><Badge who={who} x={18} y={18} r={18} /></svg>
        <div>
          <p className="font-display text-[0.95rem] font-semibold text-ink">{title}</p>
          <p className="text-sm text-muted">{sub}</p>
        </div>
      </div>
      <div className="mt-3 flex min-h-12 items-center">
        <Row ids={ids} fresh={fresh} />
      </div>
    </div>
  );
  return (
    <Demo>
      <PickTiles label="Commande git" value={move} onChange={setMove} options={(Object.keys(MOVES) as Move[]).map((key) => ({ key, label: `git ${key}`, icon: icon(MOVES[key].art) }))} />
      <div className="flex flex-col items-center gap-2 sm:flex-row">
        {side("Toi", "Dépôt local", "Sur ta machine", m.local, m.freshLocal)}
        <FlowArrow back={move !== "push"} />
        {side("GitHub", "Dépôt distant", "origin", m.remote, m.freshRemote)}
      </div>
      <p className={caption} aria-live="polite">{m.text}</p>
    </Demo>
  );
}

/* ---------- The words of the history ---------- */

export function CommitGraph() {
  const label = "rounded-lg px-2.5 py-1 font-mono text-[0.8125rem] font-semibold";
  const down = <DiagramArrow dir="down" className="my-2 h-2! w-5!" />;
  const commits: { id: string; hash: string; above?: ReactNode }[] = [
    { id: "A", hash: "98ca9" },
    { id: "B", hash: "34ac2", above: <><span className={`${label} bg-amber/20 text-amber-ink`}>v1.0</span>{down}</> },
    { id: "C", hash: "f30ab", above: <><span className={`${label} bg-brown/15 text-brown-ink`}>HEAD</span>{down}<span className={`${label} bg-teal/15 text-teal-dark`}>main</span>{down}</> },
  ];
  return (
    <div className="rounded-2xl border border-black/10 bg-white px-4 py-5 shadow-sm">
      <div className="flex items-end justify-center">
        {commits.map((c, i) => (
          <Fragment key={c.id}>
            {i > 0 && <span className="mx-1 mb-8 flex h-11 items-center sm:mx-4"><DiagramArrow dir="left" /></span>}
            <div className="flex w-16 flex-col items-center">
              {c.above}
              <svg viewBox="0 0 32 32" className="h-11 w-11" aria-hidden="true"><Dot id={c.id} x={16} y={16} /></svg>
              <span className="h-8 pt-1 font-mono text-[0.8125rem] text-muted">{c.hash}</span>
            </div>
          </Fragment>
        ))}
      </div>
      <p className={`${caption} text-center`}>Chaque commit pointe vers son parent</p>
    </div>
  );
}

/* ---------- A conflict to settle ---------- */

type Keep = "head" | "other" | "mix";
const KEEPS: Record<Keep, { label: string; line: string }> = {
  head: { label: "Garder main", line: "<h1>Bienvenue</h1>" },
  other: { label: "Garder accueil", line: "<h1>Bienvenue sur notre site</h1>" },
  mix: { label: "Écrire autre chose", line: "<h1>Bienvenue chez nous</h1>" },
};

export function ConflictPicker() {
  const [keep, setKeep] = useState<Keep | null>(null);
  const mark = "font-semibold text-code-warn";
  const file = (title: string, body: ReactNode) => (
    <div className="flex w-full min-w-0 flex-1 flex-col overflow-hidden rounded-xl border border-code-line bg-code">
      <p className="border-b border-code-line px-4 py-2 font-mono text-xs text-code-soft">{title}</p>
      <div className="flex-1 overflow-x-auto py-3 font-mono text-[0.8125rem] leading-7 whitespace-pre text-code-ink">{body}</div>
    </div>
  );
  return (
    <Demo>
      <PickTiles
        label="Choix"
        value={keep ?? ("" as Keep)}
        onChange={setKeep}
        options={[
          { key: "head", label: KEEPS.head.label, icon: icon(<><path d="M4 5h16v5H4z" fill="currentColor" /><path d="M4 14h16v5H4z" strokeDasharray="2.500 2.500" /></>) },
          { key: "other", label: KEEPS.other.label, icon: icon(<><path d="M4 5h16v5H4z" strokeDasharray="2.500 2.500" /><path d="M4 14h16v5H4z" fill="currentColor" /></>) },
          { key: "mix", label: KEEPS.mix.label, icon: icon(<path d="M4 20h4L19 9l-4-4L4 16ZM13 7l4 4" />) },
        ]}
      />
      <div className="flex flex-col items-center gap-2 sm:flex-row sm:items-stretch">
        {file("index.html, avec le conflit", (
          <>
            <p className={`px-4 ${mark}`}>{"<<<<<<< HEAD"}</p>
            <p className="bg-teal/15 px-4">{KEEPS.head.line}</p>
            <p className={`px-4 ${mark}`}>=======</p>
            <p className="bg-[#c98f63]/25 px-4">{KEEPS.other.line}</p>
            <p className={`px-4 ${mark}`}>{">>>>>>> feature/accueil"}</p>
          </>
        ))}
        <span className="flex items-center"><FlowArrow /></span>
        {file("index.html, une fois réglé", keep ? (
          <p key={keep} className="animate-[course-step-in_.25s_ease-out] bg-green/15 px-4">{KEEPS[keep].line}</p>
        ) : (
          <p className="px-4 font-sans text-sm text-code-soft">Choisis une version.</p>
        ))}
      </div>
      <p className={caption} aria-live="polite">{keep ? "Les trois marqueurs ont disparu : il reste git add, puis git commit." : "En bleu, la version de main. En marron, celle de feature/accueil."}</p>
    </Demo>
  );
}

/* ---------- The daily cycle ---------- */

export function GitCycle() {
  const steps: [string, string, ReactNode][] = [
    ["Modifier", "Tes fichiers", <path key="a" d="M4 20h4L19 9l-4-4L4 16ZM13 7l4 4" />],
    ["git add", "Préparer", <Fragment key="b"><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M12 8.500v7M8.500 12h7" /></Fragment>],
    ["git commit", "Enregistrer", <Fragment key="c"><circle cx="12" cy="12" r="4" /><path d="M2.500 12H8M16 12h5.500" /></Fragment>],
    ["git push", "Partager", <path key="d" d="M12 20V5M6 11l6-6 6 6" />],
  ];
  return (
    <div className="flex flex-col items-center gap-1 sm:flex-row">
      {steps.map(([title, sub, art], i) => (
        <Fragment key={title}>
          {i > 0 && <FlowArrow />}
          <div className="flex w-full flex-1 items-center gap-4 rounded-2xl border border-black/10 bg-white px-4 py-3 shadow-sm sm:flex-col sm:gap-1.5 sm:px-2 sm:py-4 sm:text-center">
            <span className="text-teal-dark">{icon(art)}</span>
            <span>
              <span className="block font-display text-[0.95rem] font-semibold text-ink">{title}</span>
              <span className="block text-sm text-muted">{sub}</span>
            </span>
          </div>
        </Fragment>
      ))}
    </div>
  );
}
