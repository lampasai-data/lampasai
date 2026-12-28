/** @jsxImportSource ../../lib/words */
import type { ReactNode } from "react";
import { Badge } from "./People";

// Why a branch used by two people is merged, not rebased: Git knows a commit by
// its hash, and a copy (D') has another one than the original (D).

type Mark = "same" | "twice";
const FILL: Record<string, string> = { A: "fill-teal", B: "fill-teal", C: "fill-teal", F: "fill-teal", D: "fill-brown", E: "fill-brown", "D'": "fill-amber", "E'": "fill-amber", M: "fill-amber", N: "fill-ink/60" };
const RING: Record<Mark, string> = { same: "fill-green/12 stroke-green", twice: "fill-danger-ink/10 stroke-danger-ink" };

export const Dot = ({ id, x, y, mark }: { id: string; x: number; y: number; mark?: Mark }) => (
  <g>
    <circle cx={x} cy={y} r="15.500" className="fill-white" />
    {mark && <circle cx={x} cy={y} r="15.500" className={RING[mark]} strokeWidth="1.600" strokeDasharray={mark === "twice" ? "3.500 3" : undefined} />}
    <circle cx={x} cy={y} r="11.500" className={FILL[id]} />
    <text x={x} y={y + 3.600} textAnchor="middle" fontSize="10.500" fontWeight="700" className={`font-mono ${id === "N" ? "fill-white" : ""}`} fill={FILL[id] === "fill-amber" ? "#3b2503" : "#ffffff"}>{id}</text>
  </g>
);

const card = "rounded-2xl border border-black/10 bg-white p-4 shadow-sm sm:p-5";

/** The same work with another parent: another hash, so another commit. */
export function CommitHash() {
  const commit = (id: "D" | "D'", parent: string, hash: string) => (
    <div className={`${card} flex items-center gap-4`}>
      <svg viewBox="0 0 32 32" className="h-11 w-11 shrink-0" aria-hidden="true"><Dot id={id} x={16} y={16} /></svg>
      <dl className="grid flex-1 grid-cols-[auto_1fr] items-center gap-x-4 gap-y-1.5 text-[0.9375rem]">
        <dt className="text-muted">Contenu</dt>
        <dd className="text-ink">Page contact</dd>
        <dt className="text-muted">Parent</dt>
        <dd className="font-mono font-semibold text-ink">{parent}</dd>
        <dt className="text-muted">Hash</dt>
        <dd><span className={`rounded-md px-2 py-0.5 font-mono text-sm font-semibold ${id === "D" ? "bg-brown/12 text-brown-ink" : "bg-amber/20 text-amber-ink"}`}>{hash}</span></dd>
      </dl>
    </div>
  );
  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2">
        {commit("D", "B", "a1b2c3")}
        {commit("D'", "C", "f7e8d9")}
      </div>
      <p className="mt-3 text-[0.9375rem] text-ink/85">Même contenu, autre parent : le hash change. Pour Git, ce sont deux commits différents.</p>
    </div>
  );
}

/** The branch as one person has it. */
const Lane = ({ who, y, ids, marks = {} }: { who: "Toi" | "Alice" | "GitHub"; y: number; ids: string[]; marks?: Record<string, Mark> }) => (
  <g>
    <Badge who={who} x={20} y={y - 6} r={11} />
    <text x="20" y={y + 17} textAnchor="middle" fontSize="10" fontWeight="600" className="fill-ink">{who}</text>
    <path d={`M62 ${y}H${62 + (ids.length - 1) * 56}`} className="stroke-ink/25" strokeWidth="2.200" />
    {ids.map((id, i) => <Dot key={id} id={id} x={62 + i * 56} y={y} mark={marks[id]} />)}
  </g>
);

export default function SharedBranch() {
  const one = (title: string, command: string, lanes: ReactNode, joined: ReactNode, good: boolean, text: string) => (
    <div className={`${card} flex flex-col`}>
      <p className="font-display text-base font-semibold text-ink">{title}</p>
      <p className="mt-0.5 font-mono text-sm text-muted">{command}</p>
      <svg viewBox="0 0 250 100" className="mx-auto mt-3 block h-auto w-full max-w-[21.75rem]" aria-hidden="true">{lanes}</svg>
      <p className="mt-2 border-t border-black/[0.07] pt-3 text-sm font-semibold text-ink">Vos deux versions réunies dans N</p>
      <svg viewBox="0 0 250 116" className="mx-auto mt-1 block h-auto w-full max-w-[21.75rem]" aria-hidden="true">{joined}</svg>
      <p className={`mt-3 rounded-xl px-3.5 py-2.5 text-[0.9375rem] leading-relaxed ${good ? "bg-green/12 text-green-ink" : "bg-danger-ink/10 text-danger-ink"}`}>{text}</p>
    </div>
  );
  const edge = { fill: "none", className: "stroke-ink/25", strokeWidth: 2.2, strokeLinejoin: "round" } as const;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {one(
        "Cas 1 : tu fais un merge", "git merge main",
        <>
          <Lane who="Toi" y={24} ids={["B", "D", "E", "M"]} marks={{ D: "same", E: "same" }} />
          <Lane who="Alice" y={76} ids={["B", "D", "E", "F"]} marks={{ D: "same", E: "same" }} />
        </>,
        <>
          <path d="M20 58H132L182 24 230 58 182 92 132 58M20 58 76 18 182 24" {...edge} />
          <Dot id="B" x={20} y={58} />
          <Dot id="C" x={76} y={18} />
          <Dot id="D" x={76} y={58} mark="same" />
          <Dot id="E" x={132} y={58} mark="same" />
          <Dot id="M" x={182} y={24} />
          <Dot id="F" x={182} y={92} />
          <Dot id="N" x={230} y={58} />
        </>,
        true, "Même hash : D et E sont là une seule fois.",
      )}
      {one(
        "Cas 2 : tu fais un rebase", "git rebase main",
        <>
          <Lane who="Toi" y={24} ids={["B", "C", "D'", "E'"]} marks={{ "D'": "twice", "E'": "twice" }} />
          <Lane who="Alice" y={76} ids={["B", "D", "E", "F"]} marks={{ D: "twice", E: "twice" }} />
        </>,
        <>
          <path d="M20 58 70 24H182L230 58 182 92H70Z" {...edge} />
          <Dot id="B" x={20} y={58} />
          <Dot id="C" x={70} y={24} />
          <Dot id="D'" x={126} y={24} mark="twice" />
          <Dot id="E'" x={182} y={24} mark="twice" />
          <Dot id="D" x={70} y={92} mark="twice" />
          <Dot id="E" x={126} y={92} mark="twice" />
          <Dot id="F" x={182} y={92} />
          <Dot id="N" x={230} y={58} />
        </>,
        false, "Autre hash : tes commits sont en double.",
      )}
    </div>
  );
}

/** The button of the example, and what Git answers when both changed it. */
const Button = ({ name }: { name: string }) => <span className="rounded-lg bg-teal px-3 py-1 text-sm font-semibold text-white">{name}</span>;
const Conflict = () => <span className="rounded-lg border border-dashed border-danger-ink bg-danger-ink/10 px-3 py-1 text-sm font-semibold text-danger-ink">Conflit</span>;

/** Two real troubles of a rebase on a shared branch: a needless conflict, and a commit wiped out by a forced push. */
export function RebaseRisks() {
  const row = (who: string, what: ReactNode) => (
    <div className="flex min-h-9 items-center justify-between gap-3">
      <span className="text-[0.9375rem] text-ink/85">{who}</span>
      {what}
    </div>
  );
  const head = (title: string, text: string) => (
    <>
      <p className="font-display text-base font-semibold text-ink">{title}</p>
      <p className="mt-1 text-[0.9375rem] leading-relaxed text-ink/85">{text}</p>
    </>
  );
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className={`${card} flex flex-col`}>
        {head("Un conflit inutile", "Alice a changé ton bouton dans F.")}
        <div className="mt-3 flex flex-1 flex-col justify-center gap-1.5">
          {row("Toi, dans E", <Button name="Envoyer" />)}
          {row("Alice, dans F", <Button name="Valider" />)}
        </div>
        <div className="mt-3 flex flex-col gap-1.5 border-t border-black/[0.07] pt-3">
          {row("Après un merge", <Button name="Valider" />)}
          {row("Après un rebase", <Conflict />)}
        </div>
        <p className="mt-3 rounded-xl bg-danger-ink/10 px-3.5 py-2.5 text-[0.9375rem] text-danger-ink">Git ne sait plus que F vient après E.</p>
      </div>
      <div className={`${card} flex flex-col`}>
        {head("Un commit effacé", "Alice a déjà envoyé F sur GitHub.")}
        <svg viewBox="0 0 250 150" className="mx-auto mt-3 block h-auto w-full max-w-[21.75rem]" aria-hidden="true">
          <text x="4" y="12" fontSize="11.500" fontWeight="600" className="fill-ink">Sur GitHub, avant</text>
          <path d="M24 38H192" className="stroke-ink/25" strokeWidth="2.200" />
          {["B", "D", "E", "F"].map((id, i) => <Dot key={id} id={id} x={24 + i * 56} y={38} mark={id === "F" ? "same" : undefined} />)}
          <text x="4" y="88" fontSize="11.500" fontWeight="600" className="fill-ink">Après git push --force</text>
          <path d="M24 116H192" className="stroke-ink/25" strokeWidth="2.200" />
          {["B", "C", "D'", "E'"].map((id, i) => <Dot key={id} id={id} x={24 + i * 56} y={116} />)}
          <circle cx="232" cy="116" r="12" className="fill-danger-ink/10 stroke-danger-ink" strokeWidth="1.600" strokeDasharray="3.500 3" />
          <text x="232" y="119.600" textAnchor="middle" fontSize="10.500" fontWeight="700" className="fill-danger-ink font-mono">F</text>
        </svg>
        <p className="mt-auto rounded-xl bg-danger-ink/10 px-3.5 py-2.5 text-[0.9375rem] text-danger-ink">Le commit d'Alice n'est plus sur GitHub.</p>
      </div>
    </div>
  );
}

/** git pull or git pull --rebase: the same choice, with what a teammate has pushed. */
export function PullRebase() {
  const result = (command: string, art: ReactNode, text: string) => (
    <div className={card}>
      <p className="font-mono text-sm font-semibold text-ink">{command}</p>
      <svg viewBox="0 0 208 92" className="mx-auto mt-2 block h-auto w-full max-w-[18rem]" aria-hidden="true">{art}</svg>
      <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink/85">{text}</p>
    </div>
  );
  const edge = { fill: "none", className: "stroke-ink/25", strokeWidth: 2.2, strokeLinejoin: "round" } as const;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div className={`${card} sm:col-span-2`}>
        <p className="font-display text-base font-semibold text-ink">Au départ : Alice a déjà envoyé C</p>
        <svg viewBox="0 0 250 100" className="mx-auto mt-2 block h-auto w-full max-w-[21.75rem]" aria-hidden="true">
          <Lane who="GitHub" y={24} ids={["A", "B", "C"]} />
          <Lane who="Toi" y={76} ids={["A", "B", "D"]} />
        </svg>
      </div>
      {result("git pull", (
        <>
          <path d="M20 24H132L188 46M76 24 132 70 188 46" {...edge} />
          <Dot id="A" x={20} y={24} />
          <Dot id="B" x={76} y={24} />
          <Dot id="C" x={132} y={24} />
          <Dot id="D" x={132} y={70} />
          <Dot id="M" x={188} y={46} />
        </>
      ), "Git fait un merge : M réunit C et D.")}
      {result("git pull --rebase", (
        <>
          <path d="M20 24H188" {...edge} />
          {/* The first D, left behind. */}
          <path d="M76 24 132 70" {...edge} strokeDasharray="4 4" />
          <circle cx="132" cy="70" r="15.500" className="fill-white" />
          <g opacity="0.35"><Dot id="D" x={132} y={70} /></g>
          {["A", "B", "C", "D'"].map((id, i) => <Dot key={id} id={id} x={20 + i * 56} y={24} />)}
        </>
      ), "Git fait un rebase : D est copié après C.")}
    </div>
  );
}

/** What git pull --rebase gives, depending on what was done meanwhile. */
export function PullCases() {
  const cases: [string, string, ReactNode][] = [
    ["Aucun nouveau commit", "Tu reçois le travail d'Alice, c'est tout.", <Button key="b" name="Valider" />],
    ["Un commit, bouton inchangé", "Ton commit passe après le sien.", <Button key="b" name="Valider" />],
    ["Un commit, bouton changé en OK", "Même ligne changée : à toi de choisir.", <Conflict key="c" />],
  ];
  return (
    <table className="block w-full overflow-hidden rounded-2xl border border-black/10 bg-white text-left text-[0.9375rem] shadow-sm sm:table">
      <thead className="hidden bg-teal/[0.07] font-display text-ink sm:table-header-group">
        <tr>{["Chez toi", "Résultat", "Bouton"].map((h) => <th key={h} className="px-5 py-3 font-semibold last:text-right">{h}</th>)}</tr>
      </thead>
      <tbody className="block sm:table-row-group">
        {cases.map(([mine, result, button]) => (
          <tr key={mine} className="grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-1 border-t border-black/[0.07] px-4 py-3.5 first:border-t-0 sm:table-row sm:p-0">
            <td className="font-medium text-ink sm:border-t sm:border-black/[0.07] sm:px-5 sm:py-3.5">{mine}</td>
            <td className="order-last col-span-2 text-ink/80 sm:border-t sm:border-black/[0.07] sm:px-5 sm:py-3.5">{result}</td>
            <td className="text-right whitespace-nowrap sm:border-t sm:border-black/[0.07] sm:px-5 sm:py-3.5">{button}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
