/** @jsxImportSource ../../lib/words */

// The history after a rebase on a shared branch, laid out from left to right:
// each pair of commits that do the same work is lit in its own colour.

const LOG: { id: string; hash: string; name: string; twice?: "page" | "form" }[] = [
  { id: "D", hash: "a1b2c3", name: "Page contact", twice: "page" },
  { id: "E", hash: "b3d9e4", name: "Formulaire", twice: "form" },
  { id: "C", hash: "8e1f6b", name: "Menu" },
  { id: "F", hash: "4a7c30", name: "Commit d'Alice" },
  { id: "D'", hash: "f7e8d9", name: "Page contact", twice: "page" },
  { id: "E'", hash: "c5b8f1", name: "Formulaire", twice: "form" },
  { id: "N", hash: "9d4e2a", name: "Réunion" },
];
const LIT = {
  page: { box: "bg-danger-ink/[0.11] ring-danger-ink/35", ring: "border-danger-ink", text: "text-danger-ink" },
  form: { box: "bg-amber/20 ring-amber/60", ring: "border-amber-ink", text: "text-amber-ink" },
};
const tone = (id: string) => (id.endsWith("'") ? "bg-amber text-[#3b2503]" : id === "D" || id === "E" ? "bg-brown text-[#ffffff]" : id === "N" ? "bg-muted text-white" : "bg-teal text-white");

export default function GitLogRow() {
  return (
    <div className="rounded-2xl border border-black/10 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="font-mono text-sm font-semibold text-ink">git log --oneline</p>
        <p className="text-sm text-muted">Du plus ancien au plus récent</p>
      </div>
      {/* One row on a screen, one line per commit on a phone. */}
      <ol className="relative mt-4 grid gap-1.5 sm:grid-cols-7 sm:gap-1">
        <span className="absolute top-[1.6rem] right-[7%] left-[7%] hidden h-0.5 bg-ink/15 sm:block" aria-hidden="true" />
        {LOG.map((c) => {
          const lit = c.twice && LIT[c.twice];
          return (
          <li key={c.id} className={`relative flex items-center gap-3 rounded-xl px-2 py-0.5 sm:flex-col sm:gap-1.5 sm:px-1 sm:pt-0 sm:pb-2.5 sm:text-center ${lit ? `ring-1 ring-inset ${lit.box}` : ""}`}>
            <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full sm:h-[3.2rem] sm:w-[3.2rem] ${lit ? "" : "bg-white"}`}>
              <span className={`flex h-[2.7rem] w-[2.7rem] items-center justify-center rounded-full ${lit ? `border-[1.5px] bg-white ${lit.ring}` : ""}`}>
                <span className={`flex h-8 w-8 items-center justify-center rounded-full font-mono text-[0.8125rem] font-bold ${tone(c.id)}`}>{c.id}</span>
              </span>
            </span>
            <span className="font-mono text-[0.8125rem] text-muted">{c.hash}</span>
            <span className={`text-sm leading-tight font-medium ${lit ? lit.text : "text-ink"}`}>{c.name}</span>
          </li>
          );
        })}
      </ol>
    </div>
  );
}
