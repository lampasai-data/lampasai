import { useEffect, useState } from "react";
import { labTasks, type Lab, type LabTask } from "../../lib/labs";
import { readProgress, writeProgress } from "../../lib/courses";
import { schedulePush, syncCourseProgress } from "../../lib/courseSync";
import CertificationNext from "./CertificationNext";
import { Download, Panel, Rich } from "./SlideBlocks";

// The last part of a course: its lab, every exercise on one page, each task
// ticked by hand once it works, with an optional hint and the solution on
// demand. Ticks are saved like course progress.

const T = {
  fr: {
    hint: "Indice",
    solution: "Solution",
    hide: "Masquer la solution",
    check: "Vérifie",
    done: (n: number, t: number) => `${n} étape${n > 1 ? "s" : ""} sur ${t}`,
    finished: "Tout est fait, bravo.",
    finishedText: "Tu as pratiqué toutes les notions du cours sur ta propre machine.",
    tick: "Étape terminée",
  },
  en: {
    hint: "Hint",
    solution: "Solution",
    hide: "Hide the solution",
    check: "Check",
    done: (n: number, t: number) => `${n} steps out of ${t}`,
    finished: "All done, well played.",
    finishedText: "You practised every topic of the course on your own machine.",
    tick: "Step done",
  },
};

function Task({ task, done, onToggle, t }: { task: LabTask; done: boolean; onToggle: () => void; t: (typeof T)["fr"] }) {
  const [open, setOpen] = useState<"hint" | "solution" | null>(null);
  const link = "text-sm font-medium text-teal-dark underline-offset-4 hover:underline";
  return (
    <li className="flex gap-4 py-5">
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
        {done && (
          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="3" aria-hidden="true">
            <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        )}
      </button>
      <div className="min-w-0 flex-1">
        <p className={`leading-relaxed ${done ? "text-muted" : "text-ink"}`}><Rich text={task.text} /></p>
        <div className="mt-2 flex gap-5">
          {task.hint && open !== "solution" && (
            <button type="button" className={link} onClick={() => setOpen(open === "hint" ? null : "hint")}>{t.hint}</button>
          )}
          <button type="button" className={link} onClick={() => setOpen(open === "solution" ? null : "solution")}>
            {open === "solution" ? t.hide : t.solution}
          </button>
        </div>
        {open === "hint" && task.hint && <p className="mt-2 text-[0.95rem] leading-relaxed text-ink/80"><Rich text={task.hint} /></p>}
        {open === "solution" && (
          <div className="mt-3 flex flex-col gap-2.5">
            <Panel title={t.solution} copy={task.solution}>
              <pre className="whitespace-pre-wrap font-mono text-[0.85rem] leading-relaxed text-[#f1f1f7]">{task.solution}</pre>
            </Panel>
            {task.note && <p className="text-[0.95rem] leading-relaxed text-ink/80"><Rich text={task.note} /></p>}
          </div>
        )}
      </div>
    </li>
  );
}

export default function LabBlock({ lab, userId, lang }: { lab: Lab; userId?: string; lang: "fr" | "en" }) {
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

  const total = labTasks(lab).length;
  const count = labTasks(lab).filter((x) => done.includes(x.id)).length;

  function toggle(id: string) {
    const next = done.includes(id) ? done.filter((x) => x !== id) : [...done, id];
    setDone(next);
    writeProgress(slug, next, id);
    if (userId) schedulePush(userId, slug);
  }

  return (
    <section data-no-zone className="mx-auto max-w-3xl">
      <h1 className="font-display text-2xl font-semibold leading-tight text-ink sm:text-[2rem]">{lab.title}</h1>
      <p className="mt-3 text-lg leading-relaxed text-ink/80">{lab.intro}</p>
      {lab.file && <div className="mt-5"><Download file={lab.file} /></div>}
      <p className="mt-5 text-sm font-medium text-teal-dark" aria-live="polite">{t.done(count, total)}</p>
      {lab.exercises.map((ex, i) => (
        <section key={ex.title} className="mt-11">
          <h2 className="font-display text-2xl font-semibold text-ink">
            {i + 1}. {ex.title}
          </h2>
          {ex.goal && <p className="mt-2 leading-relaxed text-ink/80"><Rich text={ex.goal} /></p>}
          <ul className="mt-3 divide-y divide-black/[0.07] border-y border-black/[0.07]">
            {ex.tasks.map((task) => (
              <Task key={task.id} task={task} done={done.includes(task.id)} onToggle={() => toggle(task.id)} t={t} />
            ))}
          </ul>
          {ex.check && (
            <p className="mt-4 rounded-2xl bg-teal/[0.07] px-5 py-4 text-[0.97rem] leading-relaxed text-ink/85">
              <strong className="font-semibold text-ink">{t.check} </strong>
              <Rich text={ex.check} />
            </p>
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
