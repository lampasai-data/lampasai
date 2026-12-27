import { useEffect, useMemo, useState } from "react";
import { allQuestions, copyFileUrls, gradeCopy, type Assessment, type Grades, type StudentCopy } from "../../lib/assessments";
import { currentGrades, scoreOf } from "../../lib/autograde";
import { ChoiceResult, FileList, filesOf, fmtPoints, Paper, TextResult } from "./CopyView";
import { Rich } from "../course/SlideBlocks";

// The teacher's grading screen: the student's copy with the model answer
// under each question. The first pass is automatic (lib/autograde.ts); the
// teacher checks it, grades the rest, and can change any mark. The student
// sees nothing until the copy is returned.

const T = {
  fr: {
    back: "Toutes les copies",
    empty: "Sans réponse",
    expected: "Réponse attendue",
    comment: "Commentaire (facultatif)",
    points: "Points",
    general: "Commentaire général",
    generalPh: "Ce qui est réussi, ce qu'il faut retravailler…",
    save: "Enregistrer",
    giveBack: "Rendre la copie au participant",
    update: "Mettre à jour la copie rendue",
    saved: "Correction enregistrée. Le participant ne la voit pas encore.",
    returned: "Copie rendue : le participant voit sa note et les commentaires.",
    error: "L'enregistrement a échoué. Merci de réessayer.",
    auto: "Corrigé automatiquement",
    toCheck: "À vérifier",
    filterAll: (n: number) => `Toutes les questions (${n})`,
    filterMine: (n: number) => `À vérifier (${n})`,
    nothing: "Plus rien à vérifier : relire le total, puis rendre la copie.",
    other: "Autre note",
    left: (n: number) => (n === 0 ? "Toutes les questions sont notées" : n === 1 ? "1 question à noter" : `${n} questions à noter`),
    notHanded: "Copie non rendue : voici les dernières réponses enregistrées.",
  },
  en: {
    back: "All copies",
    empty: "No answer",
    expected: "Expected answer",
    comment: "Comment (optional)",
    points: "Points",
    general: "Overall comment",
    generalPh: "What went well, what to work on…",
    save: "Save",
    giveBack: "Return the copy to the participant",
    update: "Update the returned copy",
    saved: "Grading saved. The participant doesn't see it yet.",
    returned: "Copy returned: the participant sees the grade and the comments.",
    error: "Saving failed. Please try again.",
    auto: "Graded automatically",
    toCheck: "To check",
    filterAll: (n: number) => `All questions (${n})`,
    filterMine: (n: number) => `To check (${n})`,
    nothing: "Nothing left to check: review the total, then return the copy.",
    other: "Other mark",
    left: (n: number) => (n === 0 ? "Every question is graded" : n === 1 ? "1 question left to grade" : `${n} questions left to grade`),
    notHanded: "Copy not handed in: these are the last saved answers.",
  },
};

export default function GradeCopy({ exam, copy, student, lang, onBack, onSaved }: {
  exam: Assessment;
  copy: StudentCopy;
  student: string;
  lang: "fr" | "en";
  onBack: () => void;
  onSaved: () => void;
}) {
  const t = T[lang];
  const questions = useMemo(() => allQuestions(exam.content.parts), [exam]);
  const [grades, setGrades] = useState<Grades>(() => currentGrades(questions, exam.answer_key, copy));
  // What the machine couldn't settle, fixed on opening so a question doesn't vanish as soon as it's marked.
  const [mine] = useState(() => new Set(questions.filter((q) => !grades[q.id]?.auto).map((q) => q.id)));
  const [onlyMine, setOnlyMine] = useState(false);
  // Kept apart from the points: a comment alone must not count as a grade.
  const [comments, setComments] = useState<Record<string, string>>(() =>
    Object.fromEntries(Object.entries(copy.grades).flatMap(([id, g]) => (g.comment ? [[id, g.comment]] : [])))
  );
  const [feedback, setFeedback] = useState(copy.feedback ?? "");
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{ text: string; ok: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [returned, setReturned] = useState(Boolean(copy.returned_at));

  useEffect(() => {
    void copyFileUrls(copy.answers).then(setUrls);
    window.scrollTo({ top: 0 });
  }, [copy]);

  const score = scoreOf(grades);
  const left = questions.filter((q) => !grades[q.id]).length;
  const setPoints = (id: string, points: number) => setGrades((g) => ({ ...g, [id]: { points, max: questions.find((q) => q.id === id)?.points } }));

  async function save(giveBack: boolean) {
    setBusy(true);
    setNotice(null);
    try {
      const full: Grades = Object.fromEntries(
        Object.entries(grades).map(([id, g]) => [id, { points: g.points, max: g.max, ...(g.auto ? { auto: true } : {}), ...(comments[id]?.trim() ? { comment: comments[id].trim() } : {}) }])
      );
      await gradeCopy(copy.id, { grades: full, score, feedback: feedback.trim() || null, ...(giveBack && !returned ? { returned_at: new Date().toISOString() } : {}) });
      if (giveBack) setReturned(true);
      setNotice({ text: giveBack || returned ? t.returned : t.saved, ok: true });
      onSaved();
    } catch {
      setNotice({ text: t.error, ok: false });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="max-w-3xl pb-28">
      <button type="button" onClick={onBack} className="text-sm font-medium text-teal-dark hover:underline">{t.back}</button>
      <div className="mt-4 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-semibold text-ink">{student}</h2>
          <p className="mt-0.5 text-sm text-muted">{exam.title}</p>
        </div>
      </div>
      {!copy.submitted_at && <p className="mt-4 text-sm font-medium text-amber-ink">{t.notHanded}</p>}

      <div className="mt-6 flex flex-wrap gap-2" role="group">
        {[false, true].map((only) => (
          <button
            key={String(only)}
            type="button"
            aria-pressed={onlyMine === only}
            onClick={() => setOnlyMine(only)}
            className={`rounded-full border px-4 py-2 text-sm font-semibold transition ${onlyMine === only ? "border-teal bg-teal/12 text-teal-dark" : "border-black/12 bg-white text-ink hover:border-teal/50"}`}
          >
            {only ? t.filterMine(mine.size) : t.filterAll(questions.length)}
          </button>
        ))}
      </div>
      {onlyMine && mine.size === 0 && <p className="mt-6 text-ink/80">{t.nothing}</p>}

      <Paper
        hidden={(q) => onlyMine && !mine.has(q.id)}
        parts={exam.content.parts}
        lang={lang}
        proof={(p) => (
          <div key={p.id} className="mb-2 rounded-2xl bg-white px-5 py-4 ring-1 ring-black/[0.08]">
            <p className="text-sm font-medium text-ink"><Rich text={p.label} /></p>
            {filesOf(copy.answers, p.id).length ? <FileList files={filesOf(copy.answers, p.id)} urls={urls} /> : <p className="mt-1.5 text-sm text-muted italic">{t.empty}</p>}
          </div>
        )}
      >
        {(q) => {
          const value = copy.answers.values?.[q.id];
          const key = exam.answer_key[q.id];
          const g = grades[q.id];
          return (
            <>
              {q.kind === "choice" ? (
                <ChoiceResult q={q} value={value} correct={key?.answer} />
              ) : q.kind === "file" ? (
                filesOf(copy.answers, q.id).length ? <FileList files={filesOf(copy.answers, q.id)} urls={urls} /> : <TextResult value="" empty={t.empty} />
              ) : (
                <TextResult value={value} empty={t.empty} />
              )}
              {key?.solution && (
                <p className="mt-2 font-mono text-[0.82rem] leading-relaxed whitespace-pre-wrap text-muted">
                  <span className="font-sans font-medium text-teal-dark">{t.expected} </span>
                  {key.solution}
                </p>
              )}
              <p className={`mt-3 text-xs font-semibold ${g?.auto ? "text-green-ink" : g ? "text-muted" : "text-amber-ink"}`}>{g?.auto ? t.auto : g ? "" : t.toCheck}</p>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                {[...new Set([0, q.points / 2, q.points])].map((p) => (
                  <button
                    key={p}
                    type="button"
                    aria-pressed={g?.points === p}
                    onClick={() => setPoints(q.id, p)}
                    className={`min-w-11 rounded-lg border px-2.5 py-1.5 text-sm font-semibold tabular-nums transition ${
                      g?.points === p
                        ? p === q.points ? "border-green bg-green/12 text-green-ink" : p === 0 ? "border-red-500/60 bg-red-500/10 text-danger-ink" : "border-amber bg-amber/15 text-amber-ink"
                        : "border-black/12 bg-white text-ink hover:border-teal/50"
                    }`}
                  >
                    {fmtPoints(p, lang)}
                  </button>
                ))}
                <input
                  type="number"
                  min={0}
                  max={q.points}
                  step={0.05}
                  aria-label={t.other}
                  title={t.other}
                  placeholder="…"
                  value={g && ![0, q.points / 2, q.points].includes(g.points) ? g.points : ""}
                  onChange={(e) => e.target.value !== "" && setPoints(q.id, Math.min(q.points, Math.max(0, Number(e.target.value))))}
                  className="w-20 rounded-lg border border-black/12 bg-white px-2.5 py-1.5 text-sm text-ink tabular-nums focus:border-teal focus:outline-none"
                />
                <input
                  value={comments[q.id] ?? ""}
                  onChange={(e) => setComments((prev) => ({ ...prev, [q.id]: e.target.value }))}
                  placeholder={t.comment}
                  aria-label={t.comment}
                  maxLength={500}
                  className="min-w-40 flex-1 rounded-lg border border-black/12 bg-white px-3 py-1.5 text-sm text-ink focus:border-teal focus:outline-none"
                />
              </div>
            </>
          );
        }}
      </Paper>

      <label className="mt-12 block">
        <span className="font-display text-lg font-semibold text-ink">{t.general}</span>
        <textarea
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          placeholder={t.generalPh}
          rows={4}
          maxLength={5000}
          className="mt-2 w-full rounded-xl border border-black/12 bg-white px-4 py-3 text-ink focus:border-teal focus:outline-none"
        />
      </label>

      <div className="sticky bottom-4 z-10 mt-8 flex flex-wrap items-center gap-x-5 gap-y-3 rounded-2xl border border-black/10 bg-white px-5 py-4 shadow-lg">
        <p className="font-display text-2xl font-semibold text-ink tabular-nums">
          {fmtPoints(score, lang)} <span className="text-base text-muted">/ {fmtPoints(exam.max_points, lang)}</span>
        </p>
        <p className={`flex-1 text-sm ${notice ? (notice.ok ? "text-green-ink" : "text-danger-ink") : "text-muted"}`} role="status">
          {notice?.text ?? t.left(left)}
        </p>
        {!returned && (
          <button type="button" disabled={busy} onClick={() => void save(false)} className="rounded-full border border-black/12 px-4 py-2 text-sm font-medium text-ink transition hover:bg-black/[0.04] disabled:opacity-50">
            {t.save}
          </button>
        )}
        <button type="button" disabled={busy || left > 0} onClick={() => void save(true)} className="brand-gradient rounded-full px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-40">
          {returned ? t.update : t.giveBack}
        </button>
      </div>
    </div>
  );
}
