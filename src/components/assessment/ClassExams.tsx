import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  listAssessments,
  listShared,
  allQuestions,
  updateShared,
  shareAssessment,
  unshare,
  type Assessment,
  type SharedAssessment,
  type StudentCopy,
} from "../../lib/assessments";
import type { MemberProgress } from "../../lib/classes";
import { useCached } from "../../lib/pageCache";
import { printAssessment } from "../../lib/printAssessment";
import { currentGrades, scoreOf } from "../../lib/autograde";
import { Link } from "react-router-dom";
import { fmtPoints } from "./CopyView";
import GradeCopy from "./GradeCopy";

// Exams of a class, for the teacher: invisible to the students until shared,
// then one line per student, from "not started" to the returned grade.

const T = {
  fr: {
    title: "Examens",
    hidden: "Un examen n'est visible par la classe qu'une fois partagé.",
    share: "Partager avec la classe",
    duration: "Durée (minutes)",
    closes: "À faire avant le",
    closesHint: "Facultatif. Les copies encore ouvertes sont arrêtées à cette heure.",
    confirm: "Partager maintenant",
    cancel: "Annuler",
    print: "Imprimer ou PDF",
    popup: "Autorise les fenêtres pop-up pour imprimer.",
    meta: (m: number, p: string) => `${m} minutes, sur ${p} points`,
    until: (d: string) => `ouvert jusqu'au ${d}`,
    closed: (d: string) => `terminé le ${d}`,
    closeNow: "Terminer maintenant",
    confirmClose: "Terminer l'examen ? Les participants qui composent encore seront arrêtés immédiatement.",
    reopen: "Rouvrir",
    withdraw: "Retirer",
    notStarted: "Pas commencé",
    writing: "En train de composer",
    timeOver: "Temps écoulé, copie non rendue",
    toGrade: (n: number) => (n === 0 ? "Corrigée, à rendre" : n === 1 ? "1 question à vérifier" : `${n} questions à vérifier`),
    edit: "Modifier",
    hidePoints: "Cacher les points",
    showPoints: "Afficher les points",
    pointsHidden: "points cachés aux participants",
    withPoints: "Afficher les points aux participants",
    done: "Rendue",
    grade: "Corriger",
    see: "Revoir",
    noMembers: "La classe n'a pas encore de membre.",
    error: "L'opération a échoué. Merci de réessayer.",
    refresh: "Actualiser",
  },
  en: {
    title: "Exams",
    hidden: "The class only sees an exam once it's shared.",
    share: "Share with the class",
    duration: "Duration (minutes)",
    closes: "Due before",
    closesHint: "Optional. Copies still open are stopped at that time.",
    confirm: "Share now",
    cancel: "Cancel",
    print: "Print or PDF",
    popup: "Allow pop-ups to print.",
    meta: (m: number, p: string) => `${m} minutes, out of ${p} points`,
    until: (d: string) => `open until ${d}`,
    closed: (d: string) => `closed on ${d}`,
    closeNow: "Close now",
    confirmClose: "Close the exam? Participants still working will be stopped immediately.",
    reopen: "Reopen",
    withdraw: "Withdraw",
    notStarted: "Not started",
    writing: "Working on it",
    timeOver: "Time is up, not handed in",
    toGrade: (n: number) => (n === 0 ? "Graded, to return" : n === 1 ? "1 question to check" : `${n} questions to check`),
    edit: "Edit",
    hidePoints: "Hide points",
    showPoints: "Show points",
    pointsHidden: "points hidden from participants",
    withPoints: "Show points to participants",
    done: "Returned",
    grade: "Grade",
    see: "Review",
    noMembers: "The class has no members yet.",
    error: "That didn't work. Please try again.",
    refresh: "Refresh",
  },
};

export default function ClassExams({ classId, className, members, lang, onGrading }: {
  classId: string;
  className: string;
  members: MemberProgress[];
  lang: "fr" | "en";
  /** Grading takes the whole screen: the class page hides the rest. */
  onGrading: (on: boolean) => void;
}) {
  const t = T[lang];
  const [exams, setExams] = useCached<Assessment[]>("exams:list", []);
  const [shared, setShared] = useCached<SharedAssessment[]>(`exams:shared:${classId}`, []);
  const [copies, setCopies] = useCached<StudentCopy[]>(`exams:copies:${classId}`, []);
  const [sharing, setSharing] = useState<string | null>(null);
  const [minutes, setMinutes] = useState(90);
  const [closes, setCloses] = useState("");
  const [points, setPoints] = useState(true);
  const [grading, setGrading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [all, s] = await Promise.all([listAssessments(), listShared(classId)]);
      setExams(all);
      setShared(s.shared);
      setCopies(s.copies);
    } catch {
      setError(t.error);
    }
  }, [classId, t.error, setExams, setShared, setCopies]);
  useEffect(() => void load(), [load]);

  async function act(fn: () => Promise<unknown>) {
    setError(null);
    try {
      await fn();
      await load();
      return true;
    } catch {
      setError(t.error);
      return false;
    }
  }

  const name = (id: string) => {
    const m = members.find((x) => x.userId === id);
    return m?.firstName || m?.email || id.slice(0, 8);
  };
  const open = (id: string | null) => {
    setGrading(id);
    onGrading(id !== null);
  };

  const current = copies.find((c) => c.id === grading);
  const currentExam = current && exams.find((e) => e.id === shared.find((s) => s.id === current.class_assessment_id)?.assessment_id);
  if (current && currentExam)
    return <GradeCopy key={current.id} exam={currentExam} copy={current} student={name(current.user_id)} lang={lang} onBack={() => open(null)} onSaved={() => void load()} />;

  const when = (d: string) => new Date(d).toLocaleString(lang === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  const btn = "rounded-full border border-black/10 bg-white px-4 py-2 text-sm font-medium text-ink transition hover:bg-black/[0.04]";

  return (
    <section className="mt-10">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h3 className="font-display text-lg font-semibold text-ink">{t.title}</h3>
        {shared.length > 0 && <button type="button" onClick={() => void load()} className="text-sm font-medium text-teal-dark hover:underline">{t.refresh}</button>}
      </div>
      <p className="mt-1 text-sm text-muted">{t.hidden}</p>
      {error && <p className="mt-3 text-sm text-danger-ink" role="alert">{error}</p>}
      <ul className="mt-4 flex flex-col gap-4">
        {exams.map((exam) => {
          const s = shared.find((x) => x.assessment_id === exam.id);
          const over = s?.closes_at ? new Date(s.closes_at).getTime() <= Date.now() : false;
          const mine = s ? copies.filter((c) => c.class_assessment_id === s.id) : [];
          const students = [...new Set([...members.map((m) => m.userId), ...mine.map((c) => c.user_id)])];
          return (
            <li key={exam.id} className="overflow-hidden rounded-2xl border border-black/8 bg-white shadow-sm">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4">
                <div className="min-w-0 basis-full lg:flex-1 lg:basis-0">
                  <p className="font-display font-semibold text-ink">{exam.title}</p>
                  <p className="text-sm text-muted">
                    {t.meta(s?.duration_minutes ?? exam.duration_minutes, fmtPoints(exam.max_points, lang))}
                    {s && !s.show_points && `, ${t.pointsHidden}`}
                    {s?.closes_at && `, ${over ? t.closed(when(s.closes_at)) : t.until(when(s.closes_at))}`}
                  </p>
                </div>
                <Link to={`/admin/examens/${exam.id}`} className={btn}>{t.edit}</Link>
                <button type="button" className={btn} onClick={() => !printAssessment(exam, className, s?.duration_minutes ?? exam.duration_minutes, s?.show_points ?? true) && setError(t.popup)}>{t.print}</button>
                {!s ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSharing(sharing === exam.id ? null : exam.id);
                      setMinutes(exam.duration_minutes);
                      setCloses("");
                      setPoints(true);
                    }}
                    className="brand-gradient rounded-full px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90"
                  >
                    {t.share}
                  </button>
                ) : (
                  <>
                    <button type="button" className={btn} onClick={() => void act(() => updateShared(s.id, { show_points: !s.show_points }))}>{s.show_points ? t.hidePoints : t.showPoints}</button>
                    {mine.length === 0 && <button type="button" className={btn} onClick={() => void act(() => unshare(s.id))}>{t.withdraw}</button>}
                    {over ? (
                      <button type="button" className={btn} onClick={() => void act(() => updateShared(s.id, { closes_at: null }))}>{t.reopen}</button>
                    ) : (
                      <button type="button" className={btn} onClick={() => window.confirm(t.confirmClose) && void act(() => updateShared(s.id, { closes_at: new Date().toISOString() }))}>{t.closeNow}</button>
                    )}
                  </>
                )}
              </div>
              {sharing === exam.id && !s && (
                <form
                  onSubmit={(e: FormEvent) => {
                    e.preventDefault();
                    void act(() => shareAssessment(classId, exam.id, minutes, closes ? new Date(closes).toISOString() : null, points)).then((ok) => ok && setSharing(null));
                  }}
                  className="flex flex-wrap items-end gap-4 border-t border-black/8 bg-teal/[0.04] px-5 py-4"
                >
                  <label className="flex flex-col gap-1 text-sm font-medium text-ink">
                    {t.duration}
                    <input type="number" min={5} max={600} required value={minutes} onChange={(e) => setMinutes(Number(e.target.value))} className="w-32 rounded-xl border border-black/12 bg-white px-3 py-2 focus:border-teal focus:outline-none" />
                  </label>
                  <label className="flex flex-col gap-1 text-sm font-medium text-ink">
                    {t.closes}
                    <input type="datetime-local" value={closes} onChange={(e) => setCloses(e.target.value)} className="rounded-xl border border-black/12 bg-white px-3 py-2 focus:border-teal focus:outline-none" />
                  </label>
                  <label className="flex items-center gap-2 py-2.5 text-sm font-medium text-ink">
                    <input type="checkbox" checked={points} onChange={(e) => setPoints(e.target.checked)} className="accent-[#4a8896]" />
                    {t.withPoints}
                  </label>
                  <button type="submit" className="brand-gradient rounded-full px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90">{t.confirm}</button>
                  <button type="button" onClick={() => setSharing(null)} className={btn}>{t.cancel}</button>
                  <p className="w-full text-xs text-muted">{t.closesHint}</p>
                </form>
              )}
              {s && (
                <ul className="divide-y divide-black/[0.06] border-t border-black/8">
                  {students.length === 0 && <li className="px-5 py-4 text-sm text-muted">{t.noMembers}</li>}
                  {students.map((uid) => {
                    const c = mine.find((x) => x.user_id === uid);
                    const ends = c ? Math.min(new Date(c.started_at).getTime() + s.duration_minutes * 60000, s.closes_at ? new Date(s.closes_at).getTime() : Infinity) : 0;
                    const live = c && !c.submitted_at && ends > Date.now();
                    // First pass done by the machine, the teacher's own marks on top.
                    const questions = allQuestions(exam.content.parts);
                    const grades = c && !live ? currentGrades(questions, exam.answer_key, c) : {};
                    const todo = questions.filter((q) => !grades[q.id]).length;
                    const score = c?.returned_at ? Number(c.score) : scoreOf(grades);
                    const state = !c ? t.notStarted : c.returned_at ? t.done : live ? t.writing : c.submitted_at ? t.toGrade(todo) : t.timeOver;
                    return (
                      <li key={uid} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3 text-sm">
                        <span className={`min-w-0 grow truncate font-medium text-ink ${c ? "basis-full sm:basis-0" : "basis-0"}`}>{name(uid)}</span>
                        <span className={c && !c.returned_at && !live ? "font-medium text-amber-ink" : "text-muted"}>{state}</span>
                        {c && !live && <span className="font-semibold text-ink tabular-nums">{fmtPoints(score, lang)} / {fmtPoints(exam.max_points, lang)}</span>}
                        {c && !live && (
                          <button type="button" onClick={() => open(c.id)} className="rounded-full border border-teal/40 px-3.5 py-1.5 font-semibold text-teal-dark transition hover:bg-teal/10">
                            {c.returned_at ? t.see : t.grade}
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
