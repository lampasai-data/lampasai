import { useEffect, useState, type ReactNode } from "react";
import { labLocks, labTasks, setLabLock, type Lab, type LabLock, type LabLockKind, type LabSolution, type LabTask } from "../../lib/labs";
import { listClasses, type ClassRow } from "../../lib/classes";
import { courseAnswer, readProgress, writeProgress } from "../../lib/courses";
import { schedulePush, syncCourseProgress } from "../../lib/courseSync";
import FilterSelect from "../admin/FilterSelect";
import CertificationNext from "./CertificationNext";
import { StepArt } from "./DataDiagrams";
import MissionArt from "./MissionArt";
import { Download, Panel, Rich, SlideBlock } from "./SlideBlocks";

// The last part of a course: its lab, every exercise on one page, each task
// ticked by hand once it works, with an optional hint and the solution on
// demand (asked to the server at that moment). Ticks are saved like course progress.

const T = {
  fr: {
    hint: "Indice",
    solution: "Solution",
    hide: "Masquer la solution",
    loading: "Chargement…",
    failed: "Solution indisponible : connexion à contrôler, puis nouvel essai.",
    check: "Vérifie",
    mission: "La mission",
    exercise: "Exercice",
    finished: "Tout est fait, bravo.",
    finishedText: "Toutes les notions de la formation ont été mises en pratique.",
    tick: "Étape terminée",
    finishedStep: "terminé",
    hints: "Indices",
    solutions: "Solutions",
    visible: "Visible pendant le TP",
    visibleAll: "Tous les exercices",
    scope: "Réglage pour",
    everyone: "Tout le monde",
    forEveryone: "Masqué pour tout le monde",
    lockFailed: "Réglage non enregistré : connexion à contrôler, puis nouvel essai.",
  },
  en: {
    hint: "Hint",
    solution: "Solution",
    hide: "Hide the solution",
    loading: "Loading…",
    failed: "Solution unavailable: check the connection, then try again.",
    check: "Check",
    mission: "The mission",
    exercise: "Exercise",
    finished: "All done, well played.",
    finishedText: "You practised every topic of the course on your own machine.",
    tick: "Step done",
    finishedStep: "done",
    hints: "Hints",
    solutions: "Solutions",
    visible: "Visible during the lab",
    visibleAll: "All exercises",
    scope: "Setting for",
    everyone: "Everyone",
    forEveryone: "Hidden for everyone",
    lockFailed: "Setting not saved: check the connection, then try again.",
  },
};

function Code({ title, text }: { title: string; text: string }) {
  return (
    <Panel title={title} copy={text}>
      <pre className="whitespace-pre-wrap font-mono text-[0.85rem] leading-relaxed text-code-ink">{text}</pre>
    </Panel>
  );
}

const Check = ({ className = "h-4 w-4" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
    <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const HintIcon = <path d="M9.5 18h5M10.5 21h3M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.3 1.1 2.2h5c0-.9.4-1.6 1.1-2.2A6 6 0 0 0 12 3Z" />;
const SolutionIcon = (
  <>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
    <circle cx="12" cy="12" r="2.8" />
  </>
);
const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true } as const;

/** On, off, or off for everyone, which a class cannot change. */
type Shown = boolean | "everyone";

// A globe for everyone, people for a class.
const ScopeIcon = ({ everyone = false }: { everyone?: boolean }) => (
  <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0 text-teal-dark" {...stroke}>
    {everyone ? (
      <path d="M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.500 5.600 12 3Z" />
    ) : (
      <path d="M9 11.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7ZM2.500 19.500c.5-3.200 3-5 6.500-5s6 1.800 6.500 5M16 4.800a3.500 3.500 0 0 1 0 6.400M18 14.800c2 .7 3.200 2.300 3.500 4.700" />
    )}
  </svg>
);

// Admin only: what the participants can open, as two switches.
function Visibility({ label, hint, solution, busy, onChange, t }: { label: ReactNode; hint?: Shown; solution: Shown; busy: boolean; onChange: (kind: LabLockKind, visible: boolean) => void; t: (typeof T)["fr"] }) {
  const toggle = (kind: LabLockKind, name: string, shown: Shown) => {
    const on = shown === true;
    return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      disabled={busy || shown === "everyone"}
      title={shown === "everyone" ? t.forEveryone : undefined}
      onClick={() => onChange(kind, !on)}
      className={`flex items-center gap-2 rounded-full border border-black/10 bg-white py-1.5 pl-2.5 pr-2 text-sm font-medium transition hover:border-teal/50 disabled:opacity-60 ${on ? "text-ink" : "text-muted"}`}
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4" {...stroke}>{kind === "hint" ? HintIcon : SolutionIcon}</svg>
      {name}
      <span className={`flex h-5 w-9 items-center rounded-full p-0.5 transition ${on ? "bg-green" : "bg-black/25"}`} aria-hidden="true">
        <span className={`h-4 w-4 rounded-full bg-[#ffffff] shadow-sm transition-transform ${on ? "translate-x-4" : ""}`} />
      </span>
    </button>
    );
  };
  return (
    <div role="group" className="mt-4 flex flex-wrap items-center gap-2 rounded-2xl border border-dashed border-teal/40 px-3.5 py-2.5">
      <div className="mr-auto text-sm text-ink/80">{label}</div>
      {hint !== undefined && toggle("hint", t.hints, hint)}
      {toggle("solution", t.solutions, solution)}
    </div>
  );
}

// Bulb for the hint, eye for the solution (crossed out once it is shown).
function Reveal({ kind, label, open, onClick }: { kind: "hint" | "solution"; label: string; open: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      aria-expanded={open}
      title={label}
      className={`flex h-9 w-9 items-center justify-center rounded-full border transition ${
        open ? "border-teal/50 bg-teal/15 text-teal-dark" : "border-black/10 bg-white text-teal-dark hover:border-teal/50 hover:bg-teal/[0.07]"
      }`}
    >
      <svg viewBox="0 0 24 24" className="h-[1.15rem] w-[1.15rem]" {...stroke}>
        {kind === "hint" ? HintIcon : SolutionIcon}
        {kind === "solution" && open && <path d="M4 20 20 4" />}
      </svg>
    </button>
  );
}

function Task({ lab, lang, task, done, showHint, showSolution, onToggle, t }: { lab: string; lang: "fr" | "en"; task: LabTask; done: boolean; showHint: boolean; showSolution: boolean; onToggle: () => void; t: (typeof T)["fr"] }) {
  const [wanted, setOpen] = useState<LabLockKind | null>(null);
  // Hidden by the admin while it was open: it closes.
  const open = wanted === "hint" ? (showHint ? wanted : null) : showSolution ? wanted : null;
  const [answer, setAnswer] = useState<{ lang: string; value: LabSolution | null } | null>(null);
  const solution = answer?.lang === lang ? answer.value : undefined;
  useEffect(() => {
    if (open !== "solution" || solution) return;
    let cancelled = false;
    courseAnswer<LabSolution>(lab, lang, task.id)
      .then((value) => !cancelled && setAnswer({ lang, value }))
      .catch(() => !cancelled && setAnswer({ lang, value: null }));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, lab, lang, task.id]);
  return (
    <li className="flex gap-4 py-[1.1rem]">
      <button
        type="button"
        role="checkbox"
        aria-checked={done}
        aria-label={t.tick}
        onClick={onToggle}
        className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-2 transition ${
          done ? "border-green bg-green text-white" : "border-black/20 bg-white hover:border-teal"
        }`}
      >
        {done && <Check />}
      </button>
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-3">
          <p className={`min-w-0 flex-1 text-[0.9375rem] leading-relaxed ${done ? "text-muted" : "text-ink"}`}><Rich text={task.text} /></p>
          <div className="-mt-1 flex shrink-0 gap-1.5">
            {showHint && task.hint && <Reveal kind="hint" label={t.hint} open={open === "hint"} onClick={() => setOpen(open === "hint" ? null : "hint")} />}
            {showSolution && <Reveal kind="solution" label={open === "solution" ? t.hide : t.solution} open={open === "solution"} onClick={() => setOpen(open === "solution" ? null : "solution")} />}
          </div>
        </div>
        {open === "hint" && task.hint && (
          <div className="mt-3 flex animate-[course-step-in_.25s_ease-out] items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/[0.08] px-4 py-2.5">
            <svg viewBox="0 0 24 24" className="mt-0.5 h-5 w-5 shrink-0 text-amber-ink" {...stroke}>{HintIcon}</svg>
            <p className="text-[0.9375rem] leading-relaxed text-ink/85"><Rich text={task.hint} /></p>
          </div>
        )}
        {open === "solution" && (
          <div className="mt-3 flex animate-[course-step-in_.25s_ease-out] flex-col gap-3 rounded-2xl border border-teal/20 bg-teal/[0.03] p-4 sm:p-5">
            {!solution && <p role="status" className="text-[0.95rem] text-muted">{solution === null ? t.failed : t.loading}</p>}
            {solution?.solution && <Code title={t.solution} text={solution.solution} />}
            {solution?.answer?.map((block, i) => ("code" in block ? <Code key={i} title={block.title ?? t.solution} text={block.code} /> : "p" in block ? <p key={i} className="text-[0.95rem] leading-relaxed text-ink/85"><Rich text={block.p} /></p> : <SlideBlock key={i} block={block} />))}
            {solution?.note && <p className="text-[0.95rem] leading-relaxed text-ink/80"><Rich text={solution.note} /></p>}
          </div>
        )}
      </div>
    </li>
  );
}

/** How often an open lab asks what is hidden. */
const LOCKS_EVERY = 10_000;
const SCOPE_KEY = "lampasai-lab-scope";

export default function LabBlock({ lab, userId, lang, isAdmin, onHintsBack }: { lab: Lab; userId?: string; lang: "fr" | "en"; isAdmin: boolean; /** Hints left out of this lab can be asked again. */ onHintsBack: () => void }) {
  const t = T[lang];
  const slug = lab.slug;
  const [done, setDone] = useState<string[]>(() => readProgress(slug)?.seen ?? []);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    void syncCourseProgress(userId, slug).then((m) => m && !cancelled && setDone(m.seen));
    return () => {
      cancelled = true;
    };
  }, [userId, slug]);

  // Null until known: the buttons wait, so a hidden solution never shows for a second.
  const [locks, setLocks] = useState<LabLock[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [lockFailed, setLockFailed] = useState(false);
  useEffect(() => {
    let cancelled = false;
    const read = () => {
      if (document.hidden) return;
      // Unreadable: keep what is known. The server refuses what is hidden anyway.
      void labLocks(slug).then((l) => !cancelled && setLocks((known) => l ?? known ?? []));
    };
    read();
    // The admin's page changes the setting itself: no need to ask again.
    const timer = isAdmin ? undefined : window.setInterval(read, LOCKS_EVERY);
    document.addEventListener("visibilitychange", read);
    return () => {
      cancelled = true;
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", read);
    };
  }, [slug, isAdmin]);
  // Admin: the class being set, or null for everyone. The last choice is kept.
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [scope, setScope] = useState<string | null>(() => {
    try {
      return localStorage.getItem(SCOPE_KEY) || null;
    } catch {
      return null;
    }
  });
  useEffect(() => {
    if (!isAdmin) return;
    let cancelled = false;
    listClasses()
      .then((list) => {
        if (cancelled) return;
        const active = list.filter((c) => !c.archived);
        setClasses(active);
        setScope((id) => (active.some((c) => c.id === id) ? id : null));
      })
      .catch(() => !cancelled && setScope(null));
    return () => {
      cancelled = true;
    };
  }, [isAdmin]);
  function chooseScope(id: string | null) {
    setScope(id);
    try {
      localStorage.setItem(SCOPE_KEY, id ?? "");
    } catch {
      /* private mode: chosen again next time */
    }
  }
  const locked = (exercise: number, kind: LabLockKind, classId: string | null) => locks?.some((l) => l.exercise === exercise && (l.class ?? null) === classId && l[kind]) ?? false;
  const shownFor = (exercises: number[], kind: LabLockKind): Shown =>
    scope && exercises.every((i) => locked(i, kind, null)) ? "everyone" : exercises.every((i) => !locked(i, kind, null) && !locked(i, kind, scope));
  // For a participant: the server already put everyone's and their classes' settings together.
  const hidden = (exercise: number, kind: LabLockKind) => locked(exercise, kind, null);
  const shows = (exercise: number, kind: LabLockKind) => isAdmin || (locks !== null && !hidden(exercise, kind));
  const hintsBack = locks !== null && lab.exercises.some((ex, i) => ex.hintsHidden && !hidden(i, "hint"));
  useEffect(() => {
    if (hintsBack) onHintsBack();
  }, [hintsBack, onHintsBack]);

  async function setVisible(exercises: number[], kind: LabLockKind, visible: boolean) {
    setSaving(true);
    const next = await setLabLock(slug, exercises, kind, !visible, scope);
    setSaving(false);
    setLockFailed(next === null);
    if (next) setLocks(next);
  }
  const every = lab.exercises.map((_, i) => i);
  const withHints = every.filter((i) => lab.exercises[i].tasks.some((x) => x.hint));

  const total = labTasks(lab).length;
  const count = labTasks(lab).filter((x) => done.includes(x.id)).length;

  function toggle(id: string) {
    const next = done.includes(id) ? done.filter((x) => x !== id) : [...done, id];
    setDone(next);
    writeProgress(slug, next, id);
    if (userId) schedulePush(userId, slug);
  }

  return (
    <section data-no-zone className="mx-auto max-w-4xl">
      <h1 className="font-display text-2xl font-semibold leading-tight text-ink sm:text-[2rem]">{lab.title}</h1>
      {lab.mission ? (
        <div className="mt-5 rounded-3xl border border-teal/25 bg-teal/[0.06] p-5 sm:px-7 sm:py-4">
          <div className={lab.art ? "grid items-center gap-6 sm:grid-cols-[1fr_8.5rem] sm:gap-6" : undefined}>
            <div>
              <p className="text-sm font-semibold text-teal-dark">{t.mission}</p>
              <p className="mt-1.5 font-display text-xl font-semibold leading-snug text-ink sm:text-xl">{lab.mission}</p>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink/80">{lab.intro}</p>
            </div>
            {lab.art && <MissionArt name={lab.art} />}
          </div>
          {lab.file && <div className="mt-4 sm:mt-3 sm:mb-1"><Download file={lab.file} /></div>}
        </div>
      ) : (
        <>
          <p className="mt-3 text-lg leading-relaxed text-ink/80">{lab.intro}</p>
          {lab.file && <div className="mt-5"><Download file={lab.file} /></div>}
        </>
      )}
      {lab.mission && (
        <ol className="mt-5 grid gap-1.5 sm:gap-3" style={{ gridTemplateColumns: `repeat(${lab.exercises.length}, minmax(0, 1fr))` }}>
          {lab.exercises.map((ex, i) => {
            const ticked = ex.tasks.filter((x) => done.includes(x.id)).length;
            const all = ticked === ex.tasks.length;
            return (
              <li key={ex.title}>
                <button
                  type="button"
                  aria-label={`${ex.short ?? ex.title}${all ? ` - ${t.finishedStep}` : ""}`}
                  onClick={() => document.getElementById(`lab-${i + 1}`)?.scrollIntoView({ behavior: "smooth" })}
                  className={`flex h-full w-full flex-col items-center rounded-xl border px-1 py-2 shadow-sm transition sm:px-2 ${all ? "border-green/60 bg-green/[0.16]" : "border-black/10 bg-white hover:border-teal/50"}`}
                >
                  {ex.art && <StepArt name={ex.art} className="h-6 w-[2.7rem] sm:h-9 sm:w-[4.05rem]" />}
                  <span className="mt-1 text-[0.6875rem] leading-tight font-semibold text-ink sm:font-display sm:text-sm">{ex.short ?? ex.title}</span>
                  {/* How far this exercise is: one dash per step. */}
                  <span className="mt-1.5 flex w-full max-w-24 gap-0.5 px-1 sm:gap-1" aria-hidden="true">
                    {ex.tasks.map((x, n) => <span key={x.id} className={`h-1 flex-1 rounded-full transition-colors ${n < ticked ? "bg-green" : "bg-ink/12"}`} />)}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}
      {isAdmin && locks && (
        <Visibility
          label={
            <span className="flex flex-wrap items-center gap-x-4 gap-y-2">
              {t.visibleAll}
              <span className="flex w-full items-center gap-2 sm:w-auto">
                {t.scope}
                <FilterSelect
                  label={t.scope}
                  value={scope ?? ""}
                  onChange={(id) => chooseScope(id || null)}
                  className="max-w-[min(11.5rem,45vw)]"
                  listClassName="max-w-[58vw] sm:max-w-96"
                  options={[
                    { value: "", label: t.everyone, mark: <ScopeIcon everyone /> },
                    ...classes.map((c) => ({ value: c.id, label: c.name, mark: <ScopeIcon /> })),
                  ]}
                />
              </span>
            </span>
          }
          hint={withHints.length ? shownFor(withHints, "hint") : undefined}
          solution={shownFor(every, "solution")}
          busy={saving}
          onChange={(kind, visible) => void setVisible(kind === "hint" ? withHints : every, kind, visible)}
          t={t}
        />
      )}
      {lockFailed && <p role="alert" className="mt-2 text-sm text-danger-ink">{t.lockFailed}</p>}
      {lab.exercises.map((ex, i) => (
        <section key={ex.title} id={`lab-${i + 1}`} className={lab.mission ? "mt-8 scroll-mt-20 rounded-3xl border border-black/[0.08] bg-white p-5 shadow-sm sm:p-7" : "mt-11"}>
          {lab.mission ? (
            <div className="flex items-center gap-4">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-teal-dark">{t.exercise} {i + 1}</p>
                <h2 className="mt-0.5 font-display text-xl font-semibold text-ink sm:text-2xl">{ex.title}</h2>
              </div>
              {ex.art && (
                <span className="flex shrink-0 rounded-xl bg-teal/[0.06] px-2.5 py-2 sm:px-5">
                  <StepArt name={ex.art} className="h-9 w-16 sm:h-14 sm:w-[6.25rem]" />
                </span>
              )}
            </div>
          ) : (
            <h2 className="font-display text-2xl font-semibold text-ink">
              {i + 1}. {ex.title}
            </h2>
          )}
          {ex.goal && <p className="mt-2 leading-relaxed text-ink/80"><Rich text={ex.goal} /></p>}
          {isAdmin && locks && (
            <Visibility
              label={shownFor([i], "solution") === "everyone" || shownFor([i], "hint") === "everyone" ? t.forEveryone : t.visible}
              hint={withHints.includes(i) ? shownFor([i], "hint") : undefined}
              solution={shownFor([i], "solution")}
              busy={saving}
              onChange={(kind, visible) => void setVisible([i], kind, visible)}
              t={t}
            />
          )}
          <ul className={`mt-3 divide-y divide-black/[0.07] ${lab.mission ? "border-t border-black/[0.07]" : "border-y border-black/[0.07]"}`}>
            {ex.tasks.map((task) => (
              <Task key={task.id} lab={lab.slug} lang={lang} task={task} done={done.includes(task.id)} showHint={shows(i, "hint")} showSolution={shows(i, "solution")} onToggle={() => toggle(task.id)} t={t} />
            ))}
          </ul>
          {ex.check && (
            <div className="mt-4 rounded-2xl bg-teal/[0.07] px-5 py-4 text-[0.9375rem] leading-relaxed text-ink/85">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal/15 text-teal-dark"><Check className="h-3.5 w-3.5" /></span>
                <p>
                  <strong className="font-semibold text-ink">{t.check} </strong>
                  <Rich text={ex.check} />
                </p>
              </div>
              {ex.figures && (
                <dl className="mt-3.5 flex flex-wrap gap-2">
                  {ex.figures.map(([value, name]) => (
                    <div key={name} className="flex grow basis-24 flex-col-reverse rounded-xl border border-teal/20 bg-white px-3 py-2.5 text-center">
                      <dt className="text-xs text-muted">{name}</dt>
                      <dd className="font-display text-lg font-semibold text-ink tabular-nums">{value}</dd>
                    </div>
                  ))}
                </dl>
              )}
            </div>
          )}
        </section>
      ))}
      {count === total && (
        <>
        <div className="mt-12 rounded-3xl border border-green/30 bg-green/[0.07] px-6 py-7 sm:px-8">
          <p className="font-display text-xl font-semibold text-ink">{t.finished}</p>
          <p className="mt-1.5 text-ink/80">{t.finishedText}</p>
        </div>
        <div className="mt-6"><CertificationNext course={lab.course} lang={lang} /></div>
        </>
      )}
    </section>
  );
}
