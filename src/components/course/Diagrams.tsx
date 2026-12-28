/** @jsxImportSource ../../lib/words */
import type { ReactNode } from "react";
import { Badge, Named } from "./People";
import { FlowArrow } from "./Arrows";
import ChartChooser from "./ChartChooser";
import EyeSignals from "./EyeSignals";
import Gestalt from "./Gestalt";
import * as Data from "./DataDiagrams";
import * as Git from "./GitDemos";
import GitLogRow from "./GitLogRow";
import MergeRebase from "./MergeRebase";
import SharedBranch, { CommitHash, PullCases, PullRebase, RebaseRisks } from "./SharedBranch";
import * as Demos from "./PowerBiDemos";
import * as Art from "./Illustrations";
import { LabReport, ProfitBars, ProfitHierarchy, ProfitLosses, ReportPage, TableDiscounts } from "./ReportPage";

// Course diagrams, drawn in the site's colours so they follow the light and
// dark themes. Named from the course JSON with { "diagram": "<name>" }.

function Box({ title, sub, icon, accent = false }: { title: string; sub?: ReactNode; icon?: ReactNode; accent?: boolean }) {
  return (
    <div
      className={`flex min-w-0 flex-1 flex-col items-center gap-1.5 rounded-2xl border px-4 py-4 text-center shadow-sm ${
        accent ? "border-teal/40 bg-teal/[0.07]" : "border-black/10 bg-white"
      }`}
    >
      {icon && <span className="text-teal-dark">{icon}</span>}
      <p className="font-display text-[0.95rem] font-semibold leading-tight text-ink">{title}</p>
      {sub && <p className="text-xs leading-snug text-muted">{sub}</p>}
    </div>
  );
}

const CloudIcon = () => (
  <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
    <path d="M7 18a4 4 0 0 1-.5-7.97A6 6 0 0 1 18 9a4.5 4.5 0 0 1-.5 9z" />
  </svg>
);

function TeamFile() {
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center sm:gap-7">
      <div className="flex gap-4">
        <Named who="alice" name="Alice" />
        <Named who="brice" name="Brice" />
        <Named who="chloe" name="Chloé" />
      </div>
      <FlowArrow />
      <div className="relative rounded-2xl border border-black/10 bg-white px-5 py-3 shadow-sm">
        <p className="font-mono text-xs text-muted">analyse.py</p>
        <pre className="mt-1 font-mono text-xs leading-relaxed text-ink">{"import pandas as pd\ndf = pd.read_csv(...)\n..."}</pre>
        <span className="absolute -top-2.5 -right-2.5 flex h-6 w-6 items-center justify-center rounded-full bg-amber text-xs font-bold text-white">?</span>
      </div>
    </div>
  );
}

// A small row of commits, the last ones optionally highlighted.
function Chain({ commits, accent = [] as string[] }: { commits: string[]; accent?: string[] }) {
  return (
    <div className="flex items-center justify-center">
      {commits.map((c, i) => (
        <div key={c} className="flex items-center">
          {i > 0 && <span className="h-0.5 w-3 bg-black/20" aria-hidden="true" />}
          <span
            className={`flex h-8 w-8 items-center justify-center rounded-full font-mono text-[0.8125rem] font-semibold text-white ${
              accent.includes(c) ? "bg-amber" : "bg-teal"
            }`}
          >
            {c}
          </span>
        </div>
      ))}
    </div>
  );
}

// Why a push is refused, and how git pull --rebase fixes it, in three panels.
function PushRejected() {
  const panel = "flex flex-col items-center gap-3 rounded-2xl border border-black/10 bg-white px-4 py-4 text-center shadow-sm";
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      <div className={panel}>
        <Named who="alice" name="Alice" size={56} />
        <p className="text-sm leading-snug text-ink/85">Alice pousse son commit <b>C</b> en premier</p>
        <Chain commits={["A", "B", "C"]} accent={["C"]} />
        <span className="rounded-full bg-green/12 px-2.5 py-0.5 text-xs font-semibold text-green-ink">push accepté</span>
      </div>
      <div className={panel}>
        <Named who="toi" name="Toi" size={56} />
        <p className="text-sm leading-snug text-ink/85">Ton commit <b>D</b> part de B, sans C</p>
        <Chain commits={["A", "B", "D"]} accent={["D"]} />
        <span className="rounded-full bg-red-500/10 px-2.5 py-0.5 text-xs font-semibold text-danger-ink">push refusé</span>
      </div>
      <div className={panel}>
        <code className="rounded-md bg-teal/10 px-2 py-1 font-mono text-xs font-semibold text-teal-dark">git pull --rebase</code>
        <p className="text-sm leading-snug text-ink/85">Git récupère C, puis copie D après</p>
        <Chain commits={["A", "B", "C", "D'"]} accent={["D'"]} />
        <span className="rounded-full bg-green/12 px-2.5 py-0.5 text-xs font-semibold text-green-ink">push accepté</span>
      </div>
    </div>
  );
}

// The lab, done alone: two folders on one computer, each a full copy linked to
// the same remote repository, play the part of two teammates.
function TwoFolders() {
  const folder = (name: string, who: "Toi" | "Alice", role: string) => (
    <div className="flex items-center gap-3 rounded-xl border border-black/10 bg-white px-3.5 py-2.5 shadow-sm">
      <svg viewBox="0 0 36 36" className="h-9 w-9 shrink-0" aria-hidden="true"><Badge who={who} x={18} y={18} r={18} /></svg>
      <div className="text-left">
        <p className="font-mono text-sm font-semibold text-ink">{name}</p>
        <p className="text-[0.8125rem] text-muted">{role}</p>
      </div>
    </div>
  );
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center sm:gap-6">
      <div className="flex flex-col gap-2">
        {folder("tp-git/", "Toi", "Ton dossier")}
        {folder("tp-git-copie/", "Alice", "Joue le rôle d'Alice")}
      </div>
      <div className="flex flex-col items-center gap-0.5">
        <code className="rounded-md bg-teal/10 px-2 py-0.5 font-mono text-xs font-semibold text-teal-dark">push / pull</code>
        <FlowArrow both />
      </div>
      <Box icon={<CloudIcon />} title="Dépôt distant" sub="GitHub ou GitLab" accent />
    </div>
  );
}

// Linux: from the person typing to the hardware, layer by layer.
function ShellLayers() {
  const layer = (title: string, sub: string, tone: string) => (
    <div className={`rounded-xl border px-4 py-2.5 text-center ${tone}`}>
      <p className="font-display text-sm font-semibold text-ink">{title}</p>
      <p className="text-xs text-muted">{sub}</p>
    </div>
  );
  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:justify-center sm:gap-5">
      <Named who="toi" name="Toi" />
      <FlowArrow />
      <div className="flex w-full max-w-xs flex-col gap-1.5">
        {layer("Terminal", "la fenêtre où tu tapes", "border-black/10 bg-white")}
        {layer("Shell : Bash", "lit et interprète tes commandes", "border-teal/30 bg-teal/[0.06]")}
        {layer("Noyau Linux", "pilote le processeur, la mémoire, les fichiers", "border-black/10 bg-black/[0.03]")}
      </div>
    </div>
  );
}

// How to read a permission string such as -rwxr-xr--.
function Permissions() {
  const group = (label: string, who: string, letters: string, tone: string) => (
    <div className="flex flex-col items-center gap-1.5">
      <div className={`flex gap-0.5 rounded-lg px-2 py-1.5 font-mono text-base font-semibold ${tone}`}>
        {letters.split("").map((ch, i) => (
          <span key={i} className="w-4 text-center">{ch}</span>
        ))}
      </div>
      <p className="text-xs font-semibold text-ink">{label}</p>
      <p className="text-[11px] text-muted">{who}</p>
    </div>
  );
  return (
    <div className="flex flex-wrap items-start justify-center gap-3 rounded-2xl border border-black/10 bg-white px-4 py-4 shadow-sm sm:gap-5">
      <div className="flex flex-col items-center gap-1.5">
        <div className="rounded-lg bg-black/[0.05] px-2 py-1.5 font-mono text-base font-semibold text-muted">
          <span className="w-4 text-center">-</span>
        </div>
        <p className="text-xs font-semibold text-ink">Type</p>
        <p className="text-[11px] text-muted">- fichier, d dossier</p>
      </div>
      {group("Propriétaire", "u (user)", "rwx", "bg-teal/15 text-teal-dark")}
      {group("Groupe", "g (group)", "r-x", "bg-brown/12 text-brown-ink")}
      {group("Les autres", "o (others)", "r--", "bg-amber/15 text-amber-ink")}
    </div>
  );
}

// A pipe: each command's output feeds the next one.
function Pipeline() {
  const steps = [
    { cmd: "cat ventes.csv", out: "toutes les lignes" },
    { cmd: "grep Paris", out: "les lignes avec Paris" },
    { cmd: "wc -l", out: "3" },
  ];
  return (
    <div className="flex flex-col items-stretch sm:flex-row sm:items-center">
      {steps.map((s, i) => (
        <div key={s.cmd} className="flex flex-col items-stretch sm:flex-1 sm:flex-row sm:items-center">
          {i > 0 && (
            <div className="flex shrink-0 flex-col items-center justify-center px-2 py-1">
              <code className="rounded-md bg-teal/10 px-2 py-0.5 font-mono text-sm font-bold text-teal-dark">|</code>
              <FlowArrow />
            </div>
          )}
          <div className="flex-1 rounded-xl border border-black/10 bg-white px-4 py-3 text-center shadow-sm">
            <code className="font-mono text-sm font-semibold text-ink">{s.cmd}</code>
            <p className="mt-1 text-xs text-muted">{s.out}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

const DIAGRAMS: Record<string, () => ReactNode> = {
  "three-areas": Git.ThreeAreas,
  "local-remote": Git.LocalRemote,
  "team-file": TeamFile,
  "commit-graph": Git.CommitGraph,
  "merge-vs-rebase": MergeRebase,
  "commit-hash": CommitHash,
  "shared-branch": SharedBranch,
  "rebase-risks": RebaseRisks,
  "pull-rebase": PullRebase,
  "pull-cases": PullCases,
  "git-log-row": GitLogRow,
  "install-git": Git.InstallGit,
  "commit-card": Git.CommitCard,
  "conflict-picker": Git.ConflictPicker,
  "git-cycle": Git.GitCycle,
  "push-rejected": PushRejected,
  "two-folders": TwoFolders,
  "shell-layers": ShellLayers,
  permissions: Permissions,
  pipeline: Pipeline,
  iceberg: Data.Iceberg,
  "count-sixes": Data.CountSixes,
  "truncated-axis": Data.TruncatedAxis,
  "pie-or-bars": Data.PieOrBars,
  gestalt: Gestalt,
  "kpi-context": Data.KpiContext,
  "report-layout": Data.ReportLayout,
  "chart-chooser": ChartChooser,
  "chart-makeover": Data.ChartMakeover,
  "dax-functions": Demos.DaxFunctions,
  "calculate-demo": Demos.CalculateDemo,
  "status-rule": Demos.StatusRule,
  "month-order": Demos.MonthOrder,
  "pbi-flow": Data.PbiFlow,
  "pbi-window": Data.PbiWindow,
  "pq-window": Data.PqWindow,
  interactions: Data.Interactions,
  drill: Data.Drill,
  "applied-steps": Data.AppliedSteps,
  "star-schema": Data.StarSchema,
  "filter-direction": Data.FilterDirection,
  "measure-context": Data.MeasureContext,
  "vcs-outage": Art.VcsOutage,
  "pull-request": Art.PullRequest,
  "branch-story": Art.BranchStory,
  "stash-drawer": Art.StashDrawer,
  "revert-reset": Art.RevertReset,
  "tag-line": Art.TagLine,
  "path-tree": Art.PathTree,
  "chmod-calc": Art.ChmodCalc,
  "redirect-demo": Art.RedirectDemo,
  "pipe-steps": Art.PipeSteps,
  "show-or-tell": Art.ShowOrTell,
  "three-mistakes": Art.ThreeMistakes,
  "eye-signals": EyeSignals,
  "profit-bars": ProfitBars,
  "profit-losses": ProfitLosses,
  "table-discounts": TableDiscounts,
  "lab-report": LabReport,
  "profit-hierarchy": ProfitHierarchy,
  "publish-flow": Art.PublishFlow,
  "report-page": ReportPage,
};

export default function Diagram({ name }: { name: string }) {
  const Render = DIAGRAMS[name];
  return Render ? <div className="my-2"><Render key={name} /></div> : null;
}
