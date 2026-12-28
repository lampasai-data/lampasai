/** @jsxImportSource ../../lib/words */
import { useState, type FormEvent } from "react";
import type { TryExercise } from "../../lib/courses";
import { Rich } from "./SlideBlocks";

// The blocks that make a course work on its own: what the chapter covers,
// what to remember, questions to think about, and commands to type for real.

const CheckIcon = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
    <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

export function Goals({ items }: { items: string[] }) {
  return (
    <div className="@container rounded-2xl border border-teal/20 bg-teal/[0.05] px-5 py-4">
      <p className="text-sm font-semibold text-teal-dark">Ce que tu vas apprendre</p>
      {/* One line, a thin rule between the points: keep them short (about 100
          characters in all). Stacked where there is no room for that. */}
      <ol className="mt-2 flex flex-col divide-y divide-teal/20 @min-[780px]:mt-2.5 @min-[780px]:flex-row @min-[780px]:divide-x @min-[780px]:divide-y-0">
        {items.map((item, i) => (
          <li
            key={i}
            className="flex items-center gap-2 py-2 text-[0.9375rem] leading-snug text-ink/85 last:pb-0 @min-[780px]:px-3.5 @min-[780px]:py-0 @min-[780px]:text-sm @min-[780px]:whitespace-nowrap @min-[780px]:first:pl-0 @min-[780px]:last:pr-0"
          >
            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal/15 text-[0.6875rem] font-bold text-teal-dark tabular-nums" aria-hidden="true">{i + 1}</span>
            <span><Rich text={item} /></span>
          </li>
        ))}
      </ol>
    </div>
  );
}

export function Takeaways({ items }: { items: string[] }) {
  return (
    <div className="rounded-2xl border border-black/8 bg-white px-5 py-5 shadow-sm">
      <p className="font-display text-base font-semibold text-ink">À retenir</p>
      <ul className="mt-3 flex flex-col gap-2.5">
        {items.map((item, i) => (
          <li key={i} className="flex gap-3 text-[0.9375rem] leading-relaxed text-ink/85">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-green/15 text-green-ink">
              <CheckIcon />
            </span>
            <span><Rich text={item} /></span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function Reveal({ q, a }: { q: string; a: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="rounded-2xl border border-black/8 bg-white px-5 py-4 shadow-sm">
      <p className="text-sm font-semibold text-brown-ink">Question</p>
      <p className="mt-1.5 font-display text-[0.9375rem] font-medium leading-snug text-ink"><Rich text={q} /></p>
      {open ? (
        <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink/85"><Rich text={a} /></p>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="mt-3 rounded-full border border-teal/40 px-4 py-1.5 text-sm font-medium text-teal-dark transition hover:bg-teal/10"
        >
          Voir la réponse
        </button>
      )}
    </div>
  );
}

// Spaces collapsed, curly and single quotes made straight, so that
// git commit -m 'Premier commit' and git commit -m “Premier commit” both pass.
function normalise(s: string) {
  return s
    .trim()
    .replace(/^\$\s*/, "")
    .replace(/[“”«»]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/'/g, '"')
    .replace(/\s+/g, " ");
}

// Formulas are compared without case, accents, spaces, table quotes, or the
// name given to the measure; ";" is the French-locale separator for ",".
function normaliseFormula(s: string) {
  return s
    .replace(/^[^=[(]*=/, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f\s]/g, "")
    .replace(/[‘’]/g, "'")
    .replace(/[“”«»]/g, '"')
    .replace(/'([^'[\]]+)'(?=\[)/g, "$1")
    .replace(/;/g, ",")
    .toLowerCase();
}

function matches(input: string, { answers, lang }: TryExercise) {
  if (lang) return answers.some((answer) => normaliseFormula(answer) === normaliseFormula(input));
  const value = normalise(input);
  return answers.some((answer) =>
    answer.startsWith("re:") ? new RegExp(answer.slice(3)).test(value) : normalise(answer) === value
  );
}

export function TryIt({ exercise }: { exercise: TryExercise }) {
  const [value, setValue] = useState("");
  const [state, setState] = useState<"idle" | "wrong" | "right" | "shown">("idle");
  const [attempts, setAttempts] = useState(0);
  const solution = exercise.answers.find((a) => !a.startsWith("re:")) ?? "";
  const formula = Boolean(exercise.lang);
  const solved = state === "right" || state === "shown";

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!value.trim() || solved) return;
    if (matches(value, exercise)) setState("right");
    else {
      setState("wrong");
      setAttempts((n) => n + 1);
    }
  }

  return (
    <div className="rounded-2xl border border-teal/30 bg-white shadow-sm">
      <div className="flex items-center gap-2 border-b border-black/[0.06] px-5 py-3">
        <span className="brand-gradient flex h-6 w-6 items-center justify-center rounded-full text-white" aria-hidden="true">
          <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="m6 9 3 3-3 3M12 15h6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <p className="text-sm font-semibold text-teal-dark">Exercice</p>
      </div>
      <div className="px-5 py-4">
        <p className="text-[0.9375rem] leading-relaxed text-ink"><Rich text={exercise.task} /></p>
        <form onSubmit={submit} className="mt-3 flex flex-col gap-2 sm:flex-row">
          <label className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-code-line bg-code px-4 py-2.5 focus-within:border-teal">
            <span className="select-none font-mono text-sm text-code-mark" aria-hidden="true">{formula ? "fx" : "$"}</span>
            <input
              value={value}
              onChange={(e) => {
                setValue(e.target.value);
                if (state === "wrong") setState("idle");
              }}
              readOnly={solved}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              aria-label={formula ? "Ta formule" : "Ta commande"}
              placeholder={formula ? "Tape ta formule…" : "Tape ta commande…"}
              className="min-w-0 flex-1 bg-transparent font-mono text-sm text-code-ink outline-none placeholder:text-code-soft/80"
            />
          </label>
          {!solved && (
            <button
              type="submit"
              disabled={!value.trim()}
              className="brand-gradient rounded-full px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90 disabled:opacity-40"
            >
              Vérifier
            </button>
          )}
        </form>

        {state === "wrong" && (
          <div className="mt-3 rounded-xl bg-amber-500/[0.08] px-4 py-3 text-sm">
            <p className="font-semibold text-amber-ink">Pas encore.</p>
            <p className="mt-0.5 leading-relaxed text-ink/85">
              <span className="font-medium">Indice : </span>
              <Rich text={exercise.hint} />
            </p>
            {attempts >= 2 && (
              <button
                type="button"
                onClick={() => {
                  setValue(solution);
                  setState("shown");
                }}
                className="mt-2 text-sm font-medium text-teal-dark underline underline-offset-2"
              >
                Voir la solution
              </button>
            )}
          </div>
        )}
        {solved && (
          <div className="mt-3 rounded-xl bg-green/[0.08] px-4 py-3 text-sm">
            <p className="font-semibold text-green-ink">{state === "right" ? formula ? "Bravo, c'est la bonne formule." : "Bravo, c'est la bonne commande." : "La solution :"}</p>
            {state === "shown" && <code className="mt-1 block font-mono text-ink">{solution}</code>}
            <p className="mt-1 leading-relaxed text-ink/85"><Rich text={exercise.explain} /></p>
          </div>
        )}
      </div>
    </div>
  );
}
