import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useCached } from "../../lib/pageCache";
import { useLanguage } from "../../i18n";
import {
  allQuestions,
  blockTitle,
  deleteAssessment,
  examUsage,
  isPractical,
  listAssessments,
  questionLabels,
  saveAssessment,
  type Assessment,
  type AnswerKey,
  type Part,
  type Question,
} from "../../lib/assessments";
import { commandsMatch, totalPoints } from "../../lib/autograde";
import { fmtPoints } from "../../components/assessment/CopyView";
import { printAssessment } from "../../lib/printAssessment";

// Admin → Examens: every exam, and an editor where all of it can be changed:
// titles, instructions, questions, answers, points, and which points the
// students may see. The total is always the sum of the questions. Marks
// already given follow a change of points or of answer key (regradeCopies).

const T = {
  fr: {
    title: "Examens",
    lead: "Créer et modifier les examens. Le partage se fait ensuite depuis la page d'une classe.",
    create: "Nouvel examen",
    open: "Modifier",
    duplicate: "Dupliquer",
    remove: "Supprimer",
    confirmRemove: "Supprimer cet examen ? C'est définitif.",
    copyOf: (x: string) => `${x} (copie)`,
    untitled: "Examen sans titre",
    usage: (c: number, n: number) => (c === 0 ? "Pas encore partagé" : `Partagé avec ${c} classe${c > 1 ? "s" : ""}, ${n} copie${n > 1 ? "s" : ""}`),
    meta: (q: number, p: string, m: number) => `${q} questions, ${p} points, ${m} minutes`,
    back: "Tous les examens",
    name: "Titre de l'examen",
    desc: "Description courte",
    minutes: "Durée (minutes)",
    intro: "Consignes, une par ligne",
    part: "Titre de la partie",
    note: "Note sous le titre (facultatif)",
    block: "Titre du bloc (facultatif)",
    question: "Question",
    questionHelp: "Mettre une commande entre `accents graves` pour l'afficher comme du code.",
    kind: "Type",
    kinds: { choice: "QCM", command: "Commande", text: "Texte libre", file: "Fichier à déposer" },
    points: "Points",
    hide: "Cacher les points",
    options: "Réponses, cocher la bonne",
    addOption: "Ajouter une réponse",
    solution: "Réponse attendue (visible par le correcteur seul)",
    accept: "Correction automatique",
    acceptHelp: "Une commande par ligne. OU sépare les variantes, * remplace n'importe quel texte, ? en début de ligne la rend facultative.",
    acceptNone: "Vide : question corrigée à la main.",
    acceptOk: "La réponse attendue est bien reconnue.",
    acceptKo: "La réponse attendue n'est pas reconnue par ces règles.",
    manual: "Toujours corrigé à la main.",
    proof: "Capture demandée à la fin du bloc (facultatif)",
    addQuestion: "Ajouter une question",
    addBlock: "Ajouter un bloc",
    addPart: "Ajouter une partie",
    up: "Monter",
    down: "Descendre",
    del: "Supprimer",
    delPart: "Supprimer la partie",
    delBlock: "Supprimer le bloc",
    confirmDel: "Supprimer cet élément et son contenu ?",
    locked: "Des participants ont déjà commencé : il reste possible de tout renommer et de changer les points, mais plus de supprimer ni de déplacer des réponses. Pour un autre sujet, dupliquer l'examen.",
    total: "Total",
    save: "Enregistrer",
    saving: "Enregistrement…",
    saved: "Examen enregistré.",
    regraded: (n: number) => `Examen enregistré, ${n} copie${n > 1 ? "s" : ""} mise${n > 1 ? "s" : ""} à jour.`,
    unsaved: "Modifications non enregistrées",
    leave: "Quitter sans enregistrer les modifications ?",
    preview: "Aperçu imprimable",
    error: "L'opération a échoué. Merci de réessayer.",
    needTitle: "Il manque un titre à l'examen.",
    needText: (n: string) => `La question ${n} n'a pas d'énoncé.`,
    needAnswer: (n: string) => `Question ${n} : il faut au moins deux réponses remplies, et la bonne cochée.`,
    tooMany: "Le total dépasse 999 points.",
    loading: "Chargement…",
    empty: "Aucun examen pour l'instant.",
    missing: "Cet examen n'existe plus.",
  },
  en: {
    title: "Exams",
    lead: "Create and edit exams. They are then shared from a class page.",
    create: "New exam",
    open: "Edit",
    duplicate: "Duplicate",
    remove: "Delete",
    confirmRemove: "Delete this exam? This can't be undone.",
    copyOf: (x: string) => `${x} (copy)`,
    untitled: "Untitled exam",
    usage: (c: number, n: number) => (c === 0 ? "Not shared yet" : `Shared with ${c} class${c > 1 ? "es" : ""}, ${n} cop${n === 1 ? "y" : "ies"}`),
    meta: (q: number, p: string, m: number) => `${q} questions, ${p} points, ${m} minutes`,
    back: "All exams",
    name: "Exam title",
    desc: "Short description",
    minutes: "Duration (minutes)",
    intro: "Instructions, one per line",
    part: "Part title",
    note: "Note under the title (optional)",
    block: "Block title (optional)",
    question: "Question",
    questionHelp: "Put a command between `backticks` to show it as code.",
    kind: "Type",
    kinds: { choice: "Multiple choice", command: "Command", text: "Free text", file: "File to upload" },
    points: "Points",
    hide: "Hide points",
    options: "Answers, tick the right one",
    addOption: "Add an answer",
    solution: "Expected answer (visible to the grader only)",
    accept: "Automatic grading",
    acceptHelp: "One command per line. OU (= or) separates variants, * stands for any text, a leading ? makes the line optional.",
    acceptNone: "Empty: question graded by hand.",
    acceptOk: "The expected answer is recognised.",
    acceptKo: "The expected answer isn't recognised by these rules.",
    manual: "Always graded by hand.",
    proof: "Screenshot asked at the end of the block (optional)",
    addQuestion: "Add a question",
    addBlock: "Add a block",
    addPart: "Add a part",
    up: "Move up",
    down: "Move down",
    del: "Delete",
    delPart: "Delete the part",
    delBlock: "Delete the block",
    confirmDel: "Delete this and everything in it?",
    locked: "Participants have already started: everything can still be renamed and points changed, but questions can no longer be deleted nor answers moved. For another paper, duplicate the exam.",
    total: "Total",
    save: "Save",
    saving: "Saving…",
    saved: "Exam saved.",
    regraded: (n: number) => `Exam saved, ${n} cop${n === 1 ? "y" : "ies"} updated.`,
    unsaved: "Unsaved changes",
    leave: "Leave without saving the changes?",
    preview: "Printable preview",
    error: "That didn't work. Please try again.",
    needTitle: "Give the exam a title.",
    needText: (n: string) => `Question ${n} has no text.`,
    needAnswer: (n: string) => `Question ${n}: at least two filled answers are needed, with the right one ticked.`,
    tooMany: "The total is over 999 points.",
    loading: "Loading…",
    empty: "No exam yet.",
    missing: "This exam no longer exists.",
  },
};
type Tx = (typeof T)["fr"];

const uid = () => `q_${crypto.randomUUID().slice(0, 8)}`;
const newQuestion = (kind: Question["kind"] = "choice"): Question => ({ id: uid(), kind, points: 1, text: "", ...(kind === "choice" ? { options: ["", ""] } : {}) });
const newBlock = () => ({ title: "", questions: [newQuestion()] });

const input = "w-full rounded-xl border border-black/12 bg-white px-3.5 py-2.5 text-ink focus:border-teal focus:outline-none";
const small = "text-sm font-medium text-teal-dark underline-offset-4 hover:underline disabled:text-muted/50 disabled:no-underline";

function Field({ label, children, help }: { label: string; children: ReactNode; help?: string }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium text-ink">{label}</span>
      {children}
      {help && <span className="mt-1 block text-xs text-muted">{help}</span>}
    </label>
  );
}

function QuestionEditor({ q, n, k, locked, t, onChange, onKey, onDelete, onMove }: {
  q: Question;
  n: string;
  k: AnswerKey[string] | undefined;
  locked: boolean;
  t: Tx;
  onChange: (q: Question) => void;
  onKey: (k: AnswerKey[string]) => void;
  onDelete: () => void;
  onMove: (d: -1 | 1) => void;
}) {
  const options = q.options ?? [];
  const accept = (k?.accept ?? []).join("\n");
  const solution = k?.solution ?? "";
  const recognised = accept.trim() && solution.trim() ? commandsMatch(solution, accept.split("\n")) : null;
  return (
    <div className="border-t border-black/8 py-6">
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <span className="font-display font-semibold text-teal-dark">{n}</span>
        <select
          aria-label={t.kind}
          value={q.kind}
          disabled={locked}
          onChange={(e) => {
            const kind = e.target.value as Question["kind"];
            onChange({ ...q, kind, options: kind === "choice" ? (options.length ? options : ["", ""]) : undefined });
          }}
          className="rounded-lg border border-black/12 bg-white px-2.5 py-1.5 text-sm text-ink disabled:opacity-60"
        >
          {(Object.keys(t.kinds) as Question["kind"][]).map((x) => <option key={x} value={x}>{t.kinds[x]}</option>)}
        </select>
        <label className="flex items-center gap-2 text-sm text-ink">
          {t.points}
          <input
            type="number"
            min={0}
            max={100}
            step={0.25}
            value={q.points}
            onChange={(e) => onChange({ ...q, points: Math.min(100, Math.max(0, Number(e.target.value) || 0)) })}
            className="w-20 rounded-lg border border-black/12 bg-white px-2.5 py-1.5 tabular-nums focus:border-teal focus:outline-none"
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-ink">
          <input type="checkbox" checked={Boolean(q.hide_points)} onChange={(e) => onChange({ ...q, hide_points: e.target.checked || undefined })} className="accent-[#4a8896]" />
          {t.hide}
        </label>
        <span className="ml-auto flex gap-4">
          <button type="button" className={small} onClick={() => onMove(-1)}>{t.up}</button>
          <button type="button" className={small} onClick={() => onMove(1)}>{t.down}</button>
          <button type="button" disabled={locked} className={`${small} enabled:text-danger-ink`} onClick={onDelete}>{t.del}</button>
        </span>
      </div>
      <div className="mt-3 flex flex-col gap-4">
        <textarea aria-label={t.question} placeholder={t.question} rows={2} value={q.text} onChange={(e) => onChange({ ...q, text: e.target.value })} className={input} />
        {q.kind === "choice" ? (
          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-ink">{t.options}</legend>
            <div className="flex flex-col gap-2">
              {options.map((o, i) => (
                <div key={i} className="flex items-center gap-3">
                  <input type="radio" name={`${q.id}-right`} aria-label={`${t.options} ${i + 1}`} checked={k?.answer === i} onChange={() => onKey({ ...k, answer: i })} className="h-4 w-4 accent-[#1d9e75]" />
                  <input aria-label={`${t.options} ${i + 1}`} value={o} onChange={(e) => onChange({ ...q, options: options.map((x, j) => (j === i ? e.target.value : x)) })} className={`${input} py-2`} />
                  <button
                    type="button"
                    disabled={locked || options.length <= 2}
                    className={small}
                    onClick={() => {
                      onChange({ ...q, options: options.filter((_, j) => j !== i) });
                      const a = k?.answer;
                      onKey({ ...k, answer: a === undefined || a === i ? undefined : a > i ? a - 1 : a });
                    }}
                  >
                    {t.del}
                  </button>
                </div>
              ))}
              {options.length < 8 && <button type="button" className={`${small} self-start`} onClick={() => onChange({ ...q, options: [...options, ""] })}>{t.addOption}</button>}
            </div>
          </fieldset>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            <Field label={t.solution}>
              <textarea rows={3} spellCheck={false} value={solution} onChange={(e) => onKey({ ...k, solution: e.target.value })} className={`${input} font-mono text-sm`} />
            </Field>
            {q.kind === "command" ? (
              <Field label={t.accept} help={t.acceptHelp}>
                <textarea rows={3} spellCheck={false} value={accept} onChange={(e) => onKey({ ...k, accept: e.target.value ? e.target.value.split("\n") : undefined })} className={`${input} font-mono text-sm`} />
                <span className={`mt-1 block text-xs font-medium ${recognised === false ? "text-amber-ink" : recognised ? "text-green-ink" : "text-muted"}`}>
                  {recognised === null ? (accept.trim() ? "" : t.acceptNone) : recognised ? t.acceptOk : t.acceptKo}
                </span>
              </Field>
            ) : (
              <p className="self-center text-sm text-muted">{t.manual}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function Editor({ exam, copies, lang, t, onBack, onSaved }: {
  exam: Assessment;
  copies: number;
  lang: "fr" | "en";
  t: Tx;
  onBack: () => void;
  onSaved: (e: Assessment) => void;
}) {
  const [draft, setDraft] = useState(exam);
  const [intro, setIntro] = useState(exam.content.intro.join("\n"));
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);
  const locked = copies > 0;
  const parts = draft.content.parts;
  const questions = useMemo(() => allQuestions(parts), [parts]);
  const total = totalPoints(questions);

  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  function patch(p: Partial<Assessment>) {
    setDraft((d) => ({ ...d, ...p }));
    setDirty(true);
    setNotice(null);
  }
  const setParts = (fn: (p: Part[]) => Part[]) => {
    setDraft((d) => ({ ...d, content: { ...d.content, parts: fn(structuredClone(d.content.parts)) } }));
    setDirty(true);
    setNotice(null);
  };
  const edit = (fn: (p: Part[]) => void) => setParts((p) => {
    fn(p);
    return p;
  });
  const ask = (fn: () => void) => window.confirm(t.confirmDel) && fn();

  function problem(): string | null {
    if (draft.title.trim().length < 2) return t.needTitle;
    if (total > 999) return t.tooMany;
    const labels = questionLabels(parts);
    // "3" in a multiple-choice part, "Linux, 2. Gestion des fichiers, b)" in a practical one.
    const where = (q: Question) => {
      const part = parts.find((x) => allQuestions([x]).includes(q))!;
      if (!isPractical(part)) return labels[q.id].replace(".", "");
      return [part.title, blockTitle(part, part.blocks.findIndex((b) => b.questions.includes(q))), labels[q.id]].filter(Boolean).join(", ");
    };
    for (const q of questions) {
      if (!q.text.trim()) return t.needText(where(q));
      if (q.kind === "choice") {
        const a = draft.answer_key[q.id]?.answer;
        if ((q.options ?? []).some((o) => !o.trim()) || (q.options ?? []).length < 2 || a === undefined || !q.options?.[a]) return t.needAnswer(where(q));
      }
    }
    return null;
  }

  async function save() {
    const p = problem();
    if (p) return setNotice({ text: p, ok: false });
    setBusy(true);
    try {
      const ids = new Set(questions.map((q) => q.id));
      const next: Assessment = {
        ...draft,
        title: draft.title.trim(),
        max_points: total,
        content: { ...draft.content, intro: intro.split("\n").map((l) => l.trim()).filter(Boolean) },
        answer_key: Object.fromEntries(Object.entries(draft.answer_key).filter(([id]) => ids.has(id))),
      };
      const n = await saveAssessment(next);
      setDraft(next);
      setDirty(false);
      setNotice({ text: n ? t.regraded(n) : t.saved, ok: true });
      onSaved(next);
    } catch {
      setNotice({ text: t.error, ok: false });
    } finally {
      setBusy(false);
    }
  }

  const labels = questionLabels(parts);
  return (
    <div className="max-w-4xl pb-28">
      <button type="button" onClick={() => (!dirty || window.confirm(t.leave)) && onBack()} className="text-sm font-medium text-teal-dark hover:underline">{t.back}</button>
      {locked && <p className="mt-4 rounded-xl bg-amber/12 px-4 py-3 text-sm leading-relaxed text-ink">{t.locked}</p>}
      <div className="mt-5 grid gap-4 sm:grid-cols-[1fr_auto]">
        <Field label={t.name}>
          <input value={draft.title} maxLength={120} onChange={(e) => patch({ title: e.target.value })} className={`${input} h-12 font-display text-lg font-semibold`} />
        </Field>
        <Field label={t.minutes}>
          <input type="number" min={5} max={600} value={draft.duration_minutes} onChange={(e) => patch({ duration_minutes: Math.min(600, Math.max(5, Number(e.target.value) || 5)) })} className={`${input} h-12`} />
        </Field>
        <div className="sm:col-span-2">
          <Field label={t.desc}>
            <input value={draft.description ?? ""} maxLength={300} onChange={(e) => patch({ description: e.target.value || null })} className={input} />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label={t.intro} help={t.questionHelp}>
            <textarea
              rows={6}
              value={intro}
              onChange={(e) => {
                setIntro(e.target.value);
                setDirty(true);
              }}
              className={input}
            />
          </Field>
        </div>
      </div>

      {parts.map((part, p) => (
        <section key={p} className="mt-10 rounded-2xl border border-black/8 bg-white p-5 shadow-sm sm:p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t.part}>
              <input value={part.title} onChange={(e) => edit((x) => void (x[p].title = e.target.value))} className={`${input} font-display font-semibold`} />
            </Field>
            <Field label={t.note}>
              <input value={part.note ?? ""} onChange={(e) => edit((x) => void (x[p].note = e.target.value || undefined))} className={input} />
            </Field>
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="text-sm font-semibold text-ink tabular-nums">{fmtPoints(totalPoints(allQuestions([part])), lang)} {t.points.toLowerCase()}</span>
            <button type="button" className={small} disabled={p === 0} onClick={() => edit((x) => void x.splice(p - 1, 0, ...x.splice(p, 1)))}>{t.up}</button>
            <button type="button" className={small} disabled={p === parts.length - 1} onClick={() => edit((x) => void x.splice(p + 1, 0, ...x.splice(p, 1)))}>{t.down}</button>
            <button type="button" className={small} disabled={locked} onClick={() => ask(() => edit((x) => void x.splice(p, 1)))}>{t.delPart}</button>
          </div>

          {part.blocks.map((block, b) => (
            <div key={b} className="mt-7">
              <div className="mb-4 flex items-end gap-4">
                <div className="flex-1">
                  <Field label={t.block}>
                    <input value={block.title} onChange={(e) => edit((x) => void (x[p].blocks[b].title = e.target.value))} className={input} />
                  </Field>
                </div>
                <button type="button" className={`${small} pb-3`} disabled={locked} onClick={() => ask(() => edit((x) => void x[p].blocks.splice(b, 1)))}>{t.delBlock}</button>
              </div>
              {block.questions.map((q, i) => {
                return (
                  <QuestionEditor
                    key={q.id}
                    q={q}
                    n={labels[q.id]}
                    k={draft.answer_key[q.id]}
                    locked={locked}
                    t={t}
                    onChange={(next) => edit((x) => void (x[p].blocks[b].questions[i] = next))}
                    onKey={(k) => patch({ answer_key: { ...draft.answer_key, [q.id]: k } })}
                    onDelete={() => ask(() => edit((x) => void x[p].blocks[b].questions.splice(i, 1)))}
                    onMove={(d) => edit((x) => {
                      const list = x[p].blocks[b].questions;
                      if (i + d >= 0 && i + d < list.length) list.splice(i + d, 0, ...list.splice(i, 1));
                    })}
                  />
                );
              })}
              <button type="button" className={small} onClick={() => edit((x) => {
                const list = x[p].blocks[b].questions;
                list.push(newQuestion(list.at(-1)?.kind));
              })}>{t.addQuestion}</button>
              <div className="mt-4">
                <Field label={t.proof}>
                  <input
                    value={block.proof?.label ?? ""}
                    onChange={(e) => edit((x) => {
                      const target = x[p].blocks[b];
                      target.proof = e.target.value ? { id: target.proof?.id ?? `${uid()}_preuve`, label: e.target.value } : locked && target.proof ? { ...target.proof, label: "" } : undefined;
                    })}
                    className={input}
                  />
                </Field>
              </div>
            </div>
          ))}
          <button type="button" className={`${small} mt-6`} onClick={() => edit((x) => void x[p].blocks.push(newBlock()))}>{t.addBlock}</button>
        </section>
      ))}
      <button type="button" onClick={() => edit((x) => void x.push({ title: "", blocks: [newBlock()] }))} className="mt-6 rounded-full border border-teal/40 px-5 py-2.5 text-sm font-semibold text-teal-dark transition hover:bg-teal/10">{t.addPart}</button>

      <div className="sticky bottom-4 z-10 mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl border border-black/10 bg-white px-5 py-4 shadow-lg">
        <p className="font-display text-lg font-semibold text-ink tabular-nums">
          {t.total} {fmtPoints(total, lang)} {t.points.toLowerCase()}
        </p>
        <p role="status" className={`flex-1 text-sm ${notice ? (notice.ok ? "text-green-ink" : "font-medium text-danger-ink") : "text-muted"}`}>{notice?.text ?? (dirty ? t.unsaved : "")}</p>
        <button type="button" onClick={() => printAssessment({ ...draft, max_points: total }, "", draft.duration_minutes, true)} className="inline-flex items-center gap-2 rounded-full border border-teal/40 px-5 py-2.5 text-sm font-semibold text-teal-dark transition hover:bg-teal/10">
          <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden="true">
            <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
            <circle cx="12" cy="12" r="3" />
          </svg>
          {t.preview}
        </button>
        <button type="button" disabled={busy || !dirty} onClick={() => void save()} className="brand-gradient rounded-full px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-40">
          {busy ? t.saving : t.save}
        </button>
      </div>
    </div>
  );
}

export default function AdminExams() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { lang } = useLanguage();
  const t = T[lang];
  const [exams, setExams] = useCached<Assessment[] | null>("exams", null);
  // The editor starts from what the database holds now, never from a remembered copy.
  const [fresh, setFresh] = useState(false);
  const [usage, setUsage] = useCached<Record<string, { classes: number; copies: number }>>("exams:usage", {});
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [list, u] = await Promise.all([listAssessments(), examUsage()]);
      setUsage(u);
      setExams(list);
      setFresh(true);
    } catch {
      setError(t.error);
    }
  }, [t.error, setExams, setUsage]);
  useEffect(() => void load(), [load]);

  async function add(e: Omit<Assessment, "id">) {
    setError(null);
    try {
      const fresh = { ...e, id: crypto.randomUUID() };
      await saveAssessment(fresh, true);
      await load();
      navigate(`/admin/examens/${fresh.id}`);
    } catch {
      setError(t.error);
    }
  }

  const wrap = "w-full max-w-[1600px] px-6 pt-8 pb-16 lg:px-8";
  if (!exams || (id && !fresh)) return <section className={wrap}><p className="text-sm text-muted">{error ?? t.loading}</p></section>;
  if (id) {
    const exam = exams.find((e) => e.id === id);
    return (
      <section className={wrap}>
        {exam ? (
          <Editor key={exam.id} exam={exam} copies={usage[id]?.copies ?? 0} lang={lang} t={t} onBack={() => navigate("/admin/examens")} onSaved={(s) => setExams((l) => l!.map((e) => (e.id === s.id ? s : e)))} />
        ) : (
          <p className="text-muted">{t.missing}</p>
        )}
      </section>
    );
  }
  const btn = "rounded-full border border-black/10 bg-white px-4 py-2 text-sm font-medium text-ink transition hover:bg-black/[0.04]";
  return (
    <section className={wrap}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-semibold text-ink">{t.title}</h1>
          <p className="mt-1 text-sm text-muted">{t.lead}</p>
        </div>
        <button
          type="button"
          onClick={() => void add({ title: t.untitled, description: null, duration_minutes: 60, max_points: 0, content: { intro: [], parts: [{ title: "QCM", blocks: [newBlock()] }] }, answer_key: {} })}
          className="brand-gradient rounded-full px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
        >
          {t.create}
        </button>
      </div>
      {error && <p className="mt-4 text-sm text-danger-ink" role="alert">{error}</p>}
      {exams.length === 0 ? (
        <p className="mt-6 text-muted">{t.empty}</p>
      ) : (
        <ul className="mt-6 divide-y divide-black/[0.07] overflow-hidden rounded-2xl border border-black/8 bg-white shadow-sm">
          {exams.map((e) => {
            const u = usage[e.id] ?? { classes: 0, copies: 0 };
            return (
              <li key={e.id} className="flex flex-wrap items-center gap-x-3 gap-y-3 px-5 py-4">
                <div className="min-w-0 flex-1 basis-64">
                  <p className="font-display font-semibold text-ink">{e.title}</p>
                  <p className="text-sm text-muted">{t.meta(allQuestions(e.content.parts).length, fmtPoints(e.max_points, lang), e.duration_minutes)}. {t.usage(u.classes, u.copies)}</p>
                </div>
                {u.classes === 0 && (
                  <button type="button" className={btn} onClick={() => window.confirm(t.confirmRemove) && void deleteAssessment(e.id).then(load).catch(() => setError(t.error))}>{t.remove}</button>
                )}
                <button type="button" className={btn} onClick={() => void add({ ...structuredClone(e), title: t.copyOf(e.title).slice(0, 120) })}>{t.duplicate}</button>
                <button type="button" onClick={() => navigate(`/admin/examens/${e.id}`)} className="rounded-full border border-teal/40 px-4 py-2 text-sm font-semibold text-teal-dark transition hover:bg-teal/10">{t.open}</button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
