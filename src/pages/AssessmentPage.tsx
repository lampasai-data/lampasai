import { useCallback, useEffect, useRef, useState, type ClipboardEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../i18n";
import { localePath } from "../lib/localePath";
import {
  allQuestions,
  copyFileUrls,
  openAssessment,
  saveCopy,
  uploadCopyFile,
  type Answers,
  type CopyFile,
  type OpenedAssessment,
} from "../lib/assessments";
import { ChoiceResult, FileList, filesOf, fmtPoints, Paper, TextResult } from "../components/assessment/CopyView";
import { Rich } from "../components/course/SlideBlocks";
import AuthPanel from "../components/AuthPanel";
import ThemeSwitch from "../components/ThemeSwitch";

// A class exam, on the student's side: instructions, then the paper with its
// clock, saved as it is filled in, handed in once, and read again with grades
// and comments when the teacher returns it. A draft is also kept in this
// browser, so a network cut loses nothing.

const T = {
  fr: {
    loading: "Chargement…",
    notFound: "Cet examen n'est pas disponible. La connexion doit être faite avec le compte inscrit dans la classe.",
    back: "Retour à ma classe",
    before: "Avant de commencer",
    meta: (m: number, p: string | null) => `${m} minutes${p ? `, sur ${p} points` : ""}`,
    start: "Commencer l'examen",
    startNote: (m: number) => `Le chronomètre de ${m} minutes démarre dès le clic, et continue même si la page est fermée.`,
    closed: "Cet examen est terminé : il n'est plus possible de le commencer.",
    answered: (n: number, t: number) => `${n} réponse${n > 1 ? "s" : ""} sur ${t}`,
    saving: "Enregistrement…",
    saved: "Enregistré",
    offline: "Non enregistré, nouvel essai…",
    submit: "Rendre ma copie",
    confirmTitle: "Rendre la copie ?",
    confirmText: "Elle ne pourra plus être modifiée.",
    missing: (n: number) => (n === 1 ? "Il reste 1 question sans réponse." : `Il reste ${n} questions sans réponse.`),
    cancel: "Continuer l'examen",
    command: "Commande",
    text: "Réponse",
    addShot: "Ajouter une capture",
    addArchive: "Déposer l'archive .tar.gz",
    paste: "ou cliquer ici et coller avec Ctrl + V",
    uploading: "Envoi…",
    remove: "Retirer",
    errType: "Format non accepté : une image PNG, JPG ou WebP est attendue.",
    errArchive: "Dépose un fichier .tar.gz.",
    errSize: "Fichier trop lourd : 5 Mo au maximum.",
    errUpload: "L'envoi a échoué. Merci de réessayer.",
    errSubmit: "La copie n'a pas pu être rendue. Vérifier la connexion internet, puis réessayer.",
    submitted: "Copie rendue",
    submittedText: "La correction est en attente. La note et les commentaires s'afficheront ici.",
    timeUp: "Le temps est écoulé, la copie a été rendue avec les réponses enregistrées.",
    returned: "Copie corrigée",
    feedback: "Commentaire du formateur",
    empty: "Sans réponse",
    left: "Temps restant",
  },
  en: {
    loading: "Loading…",
    notFound: "This exam isn't available. Check that you're signed in with your class account.",
    back: "Back to my class",
    before: "Before you start",
    meta: (m: number, p: string | null) => `${m} minutes${p ? `, out of ${p} points` : ""}`,
    start: "Start the exam",
    startNote: (m: number) => `The ${m}-minute clock starts when you click, and keeps running even if you close the page.`,
    closed: "This exam is over: it can't be started any more.",
    answered: (n: number, t: number) => `${n} answers out of ${t}`,
    saving: "Saving…",
    saved: "Saved",
    offline: "Not saved, trying again…",
    submit: "Hand in my copy",
    confirmTitle: "Hand in your copy?",
    confirmText: "You won't be able to change it.",
    missing: (n: number) => (n === 1 ? "1 question has no answer." : `${n} questions have no answer.`),
    cancel: "Keep working",
    command: "Your command",
    text: "Your answer",
    addShot: "Add a screenshot",
    addArchive: "Upload the .tar.gz archive",
    paste: "or click here and paste it with Ctrl + V",
    uploading: "Uploading…",
    remove: "Remove",
    errType: "Unsupported format: a PNG, JPG or WebP image is expected.",
    errArchive: "Upload a .tar.gz file.",
    errSize: "File too large: 5 MB maximum.",
    errUpload: "Upload failed. Please try again.",
    errSubmit: "Your copy couldn't be handed in. Check your connection and try again.",
    submitted: "Copy handed in",
    submittedText: "Your teacher will grade it. You'll find your grade and comments here.",
    timeUp: "Time is up: your copy was handed in with the saved answers.",
    returned: "Graded copy",
    feedback: "Your teacher's comment",
    empty: "No answer",
    left: "Time left",
  },
};
type Tx = (typeof T)["fr"];

const draftKey = (copyId: string) => `lampasai-copy-${copyId}`;

function FileZone({ copyId, questionId, archive, files, onAdd, onRemove, urls, t }: {
  copyId: string;
  questionId: string;
  archive?: boolean;
  files: CopyFile[];
  onAdd: (f: CopyFile, url: string) => void;
  onRemove: (f: CopyFile) => void;
  urls: Record<string, string>;
  t: Tx;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function add(list: File[]) {
    if (!list.length) return;
    setBusy(true);
    setError(null);
    for (const file of list) {
      try {
        if (archive && !/\.(tar\.gz|tgz)$/i.test(file.name)) throw new Error("archive");
        onAdd(await uploadCopyFile(copyId, questionId, file), URL.createObjectURL(file));
      } catch (e) {
        const m = (e as Error).message;
        setError(m === "archive" ? t.errArchive : m === "type" ? t.errType : m === "size" ? t.errSize : t.errUpload);
      }
    }
    setBusy(false);
  }
  function onPaste(e: ClipboardEvent) {
    const images = [...e.clipboardData.files].filter((f) => f.type.startsWith("image/"));
    if (images.length) {
      e.preventDefault();
      void add(images);
    }
  }

  return (
    <div className="mt-3">
      <div
        tabIndex={archive ? undefined : 0}
        onPaste={archive ? undefined : onPaste}
        className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border-2 border-dashed border-black/15 px-4 py-3.5 text-sm text-muted transition focus-within:border-teal focus:border-teal focus:outline-none"
      >
        <label className="cursor-pointer rounded-full border border-teal/40 bg-white px-4 py-2 font-semibold text-teal-dark transition hover:bg-teal/10 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-teal/40">
          {busy ? t.uploading : archive ? t.addArchive : t.addShot}
          <input
            type="file"
            accept={archive ? ".tar.gz,.tgz,application/gzip" : "image/png,image/jpeg,image/webp"}
            multiple={!archive}
            disabled={busy}
            className="sr-only"
            onChange={(e) => {
              void add([...(e.target.files ?? [])]);
              e.target.value = "";
            }}
          />
        </label>
        {!archive && <span>{t.paste}</span>}
      </div>
      {error && <p className="mt-2 text-sm text-danger-ink" role="alert">{error}</p>}
      <FileList files={files} urls={urls} onRemove={onRemove} removeLabel={t.remove} />
    </div>
  );
}

export default function AssessmentPage() {
  const { id = "" } = useParams();
  const { lang } = useLanguage();
  const t = T[lang];
  const { user, ready } = useAuth();
  const userId = user?.id;
  const [exam, setExam] = useState<OpenedAssessment | null | undefined>(undefined);
  const [answers, setAnswers] = useState<Answers>({});
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "offline">("idle");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [timeUp, setTimeUp] = useState(false);
  const [left, setLeft] = useState<number | null>(null);
  const latest = useRef<Answers>({});
  const dirty = useRef(false);
  const saving = useRef<Promise<void> | null>(null);
  const clockOffset = useRef(0);

  const show = useCallback((e: OpenedAssessment) => {
    clockOffset.current = new Date(e.now).getTime() - Date.now();
    let a = e.copy?.answers ?? {};
    if (e.copy && !e.copy.submitted_at) {
      // Answers typed while offline, never confirmed by the server.
      try {
        const raw = localStorage.getItem(draftKey(e.copy.id));
        if (raw) {
          a = JSON.parse(raw) as Answers;
          dirty.current = true;
        }
      } catch {
        // no draft
      }
    }
    latest.current = a;
    setAnswers(a);
    setExam(e);
    document.title = `${e.title} | Lampas .ai`;
    void copyFileUrls(a).then((u) => setUrls((prev) => ({ ...u, ...prev })));
  }, []);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    openAssessment(id)
      .then((e) => !cancelled && show(e))
      .catch(() => !cancelled && setExam(null));
    return () => {
      cancelled = true;
    };
  }, [id, userId, show]);

  const copy = exam?.copy;
  const writing = Boolean(copy && !copy.submitted_at);
  const copyId = copy?.id;
  const endsAt = copy?.ends_at;

  // One save at a time; whatever changed meanwhile goes in the next one.
  const flush = useCallback(async () => {
    if (!copyId) return;
    if (saving.current) await saving.current;
    if (!dirty.current) return;
    dirty.current = false;
    setStatus("saving");
    saving.current = saveCopy(copyId, latest.current)
      .then(() => {
        setStatus("saved");
        if (!dirty.current) localStorage.removeItem(draftKey(copyId));
      })
      .catch(() => {
        dirty.current = true;
        setStatus("offline");
      })
      .finally(() => {
        saving.current = null;
      });
    await saving.current;
  }, [copyId]);

  useEffect(() => {
    if (!writing) return;
    const timer = window.setInterval(() => dirty.current && void flush(), 3000);
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("beforeunload", warn);
    };
  }, [writing, flush]);

  const handIn = useCallback(async (auto: boolean) => {
    if (!copyId) return;
    setBusy(true);
    setError(null);
    try {
      if (saving.current) await saving.current;
      await saveCopy(copyId, latest.current, true).catch((e: { message?: string }) => {
        if (!e?.message?.includes("already_submitted")) throw e;
      });
      dirty.current = false;
      localStorage.removeItem(draftKey(copyId));
      const fresh = await openAssessment(id);
      setConfirm(false);
      setTimeUp(auto);
      show(fresh);
      window.scrollTo({ top: 0 });
    } catch {
      setError(t.errSubmit);
    } finally {
      setBusy(false);
    }
  }, [copyId, id, show, t.errSubmit]);

  // The clock follows the server's time; at zero the copy hands itself in.
  const autoTried = useRef(0);
  useEffect(() => {
    if (!writing || !endsAt) return;
    const tick = () => {
      const s = Math.floor((new Date(endsAt).getTime() - Date.now() - clockOffset.current) / 1000);
      setLeft(Math.max(0, s));
      if (s <= 0 && Date.now() - autoTried.current > 8000) {
        autoTried.current = Date.now();
        void handIn(true);
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [writing, endsAt, handIn]);

  function change(next: Answers) {
    latest.current = next;
    dirty.current = true;
    setAnswers(next);
    try {
      if (copyId) localStorage.setItem(draftKey(copyId), JSON.stringify(next));
    } catch {
      // storage full: the server copy remains
    }
  }
  const setValue = (qid: string, v: string | number) => change({ ...latest.current, values: { ...latest.current.values, [qid]: v } });
  const setFiles = (qid: string, f: (prev: CopyFile[]) => CopyFile[]) =>
    change({ ...latest.current, files: { ...latest.current.files, [qid]: f(filesOf(latest.current, qid)) } });

  const page = "mx-auto w-full max-w-3xl px-5 pb-32 sm:px-8";
  if (ready && !user)
    return (
      <section className="mx-auto max-w-md px-6 py-16">
        <AuthPanel />
      </section>
    );
  if (exam === undefined) return <p className="px-6 py-24 text-center text-muted">{t.loading}</p>;
  if (exam === null)
    return (
      <section className={`${page} pt-20`}>
        <p className="leading-relaxed text-ink">{t.notFound}</p>
        <Link to={`${localePath("/academy", lang)}?onglet=formations`} className="mt-4 inline-block font-medium text-teal-dark underline underline-offset-4">{t.back}</Link>
      </section>
    );

  const max = Number(exam.max_points);
  const classPath = localePath(`/classe/${exam.class_id}`, lang);
  const questions = exam.parts ? allQuestions(exam.parts) : [];
  const isAnswered = (q: (typeof questions)[number]) => {
    const v = answers.values?.[q.id];
    return q.kind === "file" ? filesOf(answers, q.id).length > 0 : typeof v === "number" || (typeof v === "string" && v.trim() !== "");
  };
  const answered = questions.filter(isAnswered).length;
  const mm = left === null ? "" : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, "0")}`;
  const zone = { copyId: copyId ?? "", urls, t };
  const onAdd = (qid: string) => (f: CopyFile, url: string) => {
    setUrls((u) => ({ ...u, [f.path]: url }));
    setFiles(qid, (prev) => [...prev, f]);
  };
  const field = "mt-1.5 w-full resize-y rounded-xl border border-black/15 bg-white px-4 py-2 text-ink focus:border-teal focus:outline-none";

  return (
    <div className="min-h-screen bg-surface">
      <header className="sticky top-0 z-30 border-b border-black/[0.08] bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-4 px-5 sm:px-8">
          <p className="min-w-0 flex-1 truncate font-display font-semibold text-ink">{exam.title}</p>
          {writing ? (
            <>
              <span className="hidden text-xs text-muted sm:block" role="status">
                {status === "saving" ? t.saving : status === "offline" ? t.offline : status === "saved" ? t.saved : ""}
              </span>
              <span
                aria-label={t.left}
                className={`rounded-lg px-3 py-1.5 font-mono text-lg font-semibold tabular-nums ${left !== null && left < 300 ? "bg-red-500/10 text-danger-ink" : "bg-teal/10 text-teal-dark"}`}
              >
                {mm}
              </span>
              <button type="button" onClick={() => setConfirm(true)} className="brand-gradient shrink-0 rounded-full px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90">
                {t.submit}
              </button>
            </>
          ) : (
            <>
              <ThemeSwitch lang={lang} />
              <Link to={classPath} className="shrink-0 text-sm font-medium text-teal-dark underline-offset-4 hover:underline">{t.back}</Link>
            </>
          )}
        </div>
      </header>

      {!copy ? (
        <section className={`${page} pt-14`}>
          <h1 className="font-heading text-4xl leading-tight text-ink">{exam.title}</h1>
          <p className="mt-2 text-lg text-muted">{t.meta(exam.duration_minutes, exam.max_points === null ? null : fmtPoints(max, lang))}</p>
          <h2 className="mt-10 font-display text-xl font-semibold text-ink">{t.before}</h2>
          <ul className="mt-4 flex list-disc flex-col gap-3 pl-5 leading-relaxed text-ink/85 marker:text-teal">
            {exam.intro.map((line) => (
              <li key={line}><Rich text={line} /></li>
            ))}
          </ul>
          {exam.closes_at && new Date(exam.closes_at).getTime() <= Date.now() + clockOffset.current ? (
            <p className="mt-10 font-medium text-ink">{t.closed}</p>
          ) : (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  setBusy(true);
                  setError(null);
                  openAssessment(id, true)
                    .then((e) => {
                      show(e);
                      window.scrollTo({ top: 0 });
                    })
                    .catch(() => setError(t.notFound))
                    .finally(() => setBusy(false));
                }}
                className="brand-gradient mt-10 rounded-full px-7 py-3.5 font-semibold text-white transition hover:opacity-90 disabled:opacity-50"
              >
                {t.start}
              </button>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-muted">{t.startNote(exam.duration_minutes)}</p>
              {error && <p className="mt-3 text-sm text-danger-ink" role="alert">{error}</p>}
            </>
          )}
        </section>
      ) : (
        <section className={`${page} pt-10`}>
          {copy.returned_at ? (
            <div className="rounded-3xl border border-black/8 bg-white px-6 py-7 shadow-sm sm:px-9">
              <div className="flex flex-wrap items-end justify-between gap-4">
                <h1 className="font-display text-2xl font-semibold text-ink">{t.returned}</h1>
                <p className="font-display text-5xl font-semibold text-ink tabular-nums">
                  {fmtPoints(Number(copy.score ?? 0), lang)}
                  <span className="text-2xl text-muted"> / {fmtPoints(max, lang)}</span>
                </p>
              </div>
              {copy.feedback && (
                <div className="mt-5 border-t border-black/8 pt-5">
                  <h2 className="text-sm font-semibold text-teal-dark">{t.feedback}</h2>
                  <p className="mt-1.5 leading-relaxed whitespace-pre-line text-ink">{copy.feedback}</p>
                </div>
              )}
            </div>
          ) : copy.submitted_at ? (
            <div className="rounded-3xl border border-green/30 bg-green/[0.07] px-6 py-7 sm:px-9">
              <h1 className="font-display text-2xl font-semibold text-ink">{t.submitted}</h1>
              {timeUp && <p className="mt-2 text-ink">{t.timeUp}</p>}
              <p className="mt-2 leading-relaxed text-ink/80">{t.submittedText}</p>
            </div>
          ) : (
            <p className="text-sm font-medium text-muted">{t.answered(answered, questions.length)}</p>
          )}

          <Paper
            parts={exam.parts ?? []}
            lang={lang}
            proof={(p) => (
              <div key={p.id} className="mt-1 mb-2 rounded-2xl bg-white px-5 py-5 shadow-sm ring-1 ring-black/[0.06]">
                <p className="font-medium text-ink"><Rich text={p.label} /></p>
                {writing ? (
                  <FileZone {...zone} questionId={p.id} files={filesOf(answers, p.id)} onAdd={onAdd(p.id)} onRemove={(f) => setFiles(p.id, (l) => l.filter((x) => x.path !== f.path))} />
                ) : filesOf(answers, p.id).length ? (
                  <FileList files={filesOf(answers, p.id)} urls={urls} />
                ) : (
                  <p className="mt-2 text-sm text-muted italic">{t.empty}</p>
                )}
              </div>
            )}
          >
            {(q) => {
              const value = answers.values?.[q.id];
              if (writing) {
                if (q.kind === "choice")
                  return (
                    <div role="radiogroup" aria-labelledby={`${q.id}-label`} className="mt-4 grid gap-2 sm:grid-cols-2">
                      {(q.options ?? []).map((o, i) => (
                        <label
                          key={i}
                          className="flex cursor-pointer items-start gap-3 rounded-xl border border-black/12 bg-white px-4 py-3 text-ink transition hover:border-teal/50 has-[:checked]:border-teal has-[:checked]:bg-teal/10 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-teal/40"
                        >
                          <input type="radio" name={q.id} checked={value === i} onChange={() => setValue(q.id, i)} className="mt-1 accent-[#4a8896]" />
                          <span><Rich text={o} /></span>
                        </label>
                      ))}
                    </div>
                  );
                if (q.kind === "file")
                  return <FileZone {...zone} archive questionId={q.id} files={filesOf(answers, q.id)} onAdd={onAdd(q.id)} onRemove={(f) => setFiles(q.id, (l) => l.filter((x) => x.path !== f.path))} />;
                return (
                  <textarea
                    aria-labelledby={`${q.id}-label`}
                    value={typeof value === "string" ? value : ""}
                    onChange={(e) => setValue(q.id, e.target.value)}
                    placeholder={q.kind === "command" ? t.command : t.text}
                    // One line, growing with what is typed.
                    rows={typeof value === "string" ? value.split("\n").length : 1}
                    maxLength={3000}
                    spellCheck={q.kind === "text"}
                    autoCapitalize="off"
                    className={`field-sizing-content ${field} ${q.kind === "command" ? "font-mono text-[0.92rem]" : ""}`}
                  />
                );
              }
              const g = copy.returned_at ? copy.grades?.[q.id] : undefined;
              return (
                <>
                  {q.kind === "choice" ? <ChoiceResult q={q} value={value} /> : q.kind === "file" ? <FileList files={filesOf(answers, q.id)} urls={urls} /> : <TextResult value={value} empty={t.empty} />}
                  {g && (
                    <p className="mt-3 text-[0.95rem] leading-relaxed text-ink">
                      <span className={`mr-2 font-semibold ${g.points >= q.points ? "text-green-ink" : g.points > 0 ? "text-amber-ink" : "text-danger-ink"}`}>
                        {fmtPoints(g.points, lang)} / {fmtPoints(q.points, lang)}
                      </span>
                      {g.comment}
                    </p>
                  )}
                </>
              );
            }}
          </Paper>
          {writing && (
            <button type="button" onClick={() => setConfirm(true)} className="brand-gradient mt-12 rounded-full px-7 py-3.5 font-semibold text-white transition hover:opacity-90">
              {t.submit}
            </button>
          )}
        </section>
      )}

      {confirm && writing && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-5" role="dialog" aria-modal="true" aria-labelledby="hand-in-title">
          <div className="w-full max-w-md rounded-3xl bg-white p-7 shadow-xl">
            <h2 id="hand-in-title" className="font-display text-xl font-semibold text-ink">{t.confirmTitle}</h2>
            {answered < questions.length && <p className="mt-3 font-medium text-amber-ink">{t.missing(questions.length - answered)}</p>}
            <p className="mt-2 text-ink/80">{t.confirmText}</p>
            {error && <p className="mt-3 text-sm text-danger-ink" role="alert">{error}</p>}
            <div className="mt-6 flex flex-wrap gap-3">
              <button type="button" disabled={busy} onClick={() => void handIn(false)} className="brand-gradient rounded-full px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-50">
                {t.submit}
              </button>
              <button type="button" autoFocus onClick={() => setConfirm(false)} className="rounded-full border border-black/12 px-5 py-2.5 text-sm font-medium text-ink transition hover:bg-black/[0.04]">
                {t.cancel}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
