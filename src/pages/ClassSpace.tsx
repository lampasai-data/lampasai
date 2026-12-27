import { useEffect, type ReactNode } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../i18n";
import { useCached } from "../lib/pageCache";
import { localize } from "../lib/i18nText";
import { localePath } from "../lib/localePath";
import { myClasses, type JoinedClass } from "../lib/classes";
import { courseOutline, readProgress, type Course } from "../lib/courses";
import { claimLocalProgress, remoteSeen } from "../lib/courseSync";
import { labPath, labTasks, labOutline, type Lab } from "../lib/labs";
import { myAssessments, type ClassAssessment } from "../lib/assessments";
import { getPurchasedCertificationIds, listCertifications, type CertificationSummary } from "../lib/quizData";
import BackLink from "../components/BackLink";

// A student's class space: what the teacher gave the class, in the order it is
// worked through (courses, labs, certification preps), and the exams once shared.

const T = {
  fr: {
    back: "Toutes les formations",
    welcome: "Bienvenue dans la classe",
    yourClass: "Ma classe",
    loading: "Chargement…",
    notFound: "Cette classe n'est pas accessible avec ce compte, ou elle est terminée.",
    signIn: "Se connecter pour ouvrir la classe.",
    empty: "Rien n'est encore partagé ici. À revoir un peu plus tard.",
    exams: "Examens",
    courses: "Formations",
    labs: "Pratico-pratique",
    certs: "Préparation aux certifications",
    start: "Commencer",
    resume: "Continuer",
    open: "Ouvrir",
    steps: (n: number, t: number) => `${n} étape${n > 1 ? "s" : ""} sur ${t}`,
    until: (d: string) => `Accès offert jusqu'au ${d}`,
    examMeta: (m: number, p: number) => `${m} minutes${p ? `, sur ${p} points` : ""}`,
    closes: (d: string) => `À faire avant le ${d}`,
    examOpen: "Voir les consignes",
    examResume: "Reprendre ma copie",
    examSubmitted: "Copie rendue, en attente de correction",
    examOver: "Temps écoulé",
    examClosed: "Examen terminé",
    examSee: "Voir ma copie",
    examResult: "Voir la correction",
    score: (s: number, p: number) => `${s} / ${p}`,
  },
  en: {
    back: "All courses",
    welcome: "Welcome to the class",
    yourClass: "Your class",
    loading: "Loading…",
    notFound: "You're not in this class, or it's over.",
    signIn: "Sign in to open your class.",
    empty: "Your teacher hasn't shared anything here yet. Come back a little later.",
    exams: "Exams",
    courses: "Courses",
    labs: "Hands-on labs",
    certs: "Certification prep",
    start: "Start",
    resume: "Continue",
    open: "Open",
    steps: (n: number, t: number) => `${n} steps out of ${t}`,
    until: (d: string) => `Free access until ${d}`,
    examMeta: (m: number, p: number) => `${m} minutes${p ? `, out of ${p} points` : ""}`,
    closes: (d: string) => `Due before ${d}`,
    examOpen: "See the instructions",
    examResume: "Back to my copy",
    examSubmitted: "Handed in, waiting to be graded",
    examOver: "Time is up",
    examClosed: "Exam closed",
    examSee: "See my copy",
    examResult: "See the feedback",
    score: (s: number, p: number) => `${s} / ${p}`,
  },
};

function Row({ to, title, sub, action, aside }: { to?: string; title: string; sub?: string; action?: string; aside?: ReactNode }) {
  const body = (
    <>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-lg font-semibold text-ink">{title}</span>
        {sub && <span className="mt-0.5 block text-sm text-muted">{sub}</span>}
      </span>
      {aside}
      {action && <span className="shrink-0 rounded-full border border-teal/40 px-4 py-2 text-sm font-semibold text-teal-dark transition group-hover:bg-teal/10">{action}</span>}
    </>
  );
  const cls = "group flex flex-wrap items-center gap-x-5 gap-y-3 px-5 py-5 sm:px-6";
  return <li>{to ? <Link to={to} className={`${cls} transition hover:bg-teal/[0.03]`}>{body}</Link> : <div className={cls}>{body}</div>}</li>;
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="font-display text-xl font-semibold text-ink">{title}</h2>
      <ul className="mt-3 divide-y divide-black/[0.07] overflow-hidden rounded-3xl border border-black/8 bg-white shadow-sm">{children}</ul>
    </section>
  );
}

// One instance per student and class: what is remembered never mixes.
export default function ClassSpace() {
  const { id = "" } = useParams();
  const { user } = useAuth();
  return <Space key={`${user?.id ?? ""}:${id}`} />;
}

function Space() {
  const { id = "" } = useParams();
  const [params] = useSearchParams();
  const { lang } = useLanguage();
  const t = T[lang];
  const { user, ready, openAuthModal } = useAuth();
  const userId = user?.id;
  const key = `space:${userId ?? ""}:${id}`;
  const [cls, setCls] = useCached<JoinedClass | null | undefined>(key, undefined);
  const [courses, setCourses] = useCached<Course[]>(`${key}:courses:${lang}`, []);
  const [labs, setLabs] = useCached<Lab[]>(`${key}:labs:${lang}`, []);
  const [certs, setCerts] = useCached<(CertificationSummary & { until?: string })[]>(`${key}:certs`, []);
  const [seen, setSeen] = useCached<Record<string, string[]>>(`${key}:seen`, {});
  const [exams, setExams] = useCached<ClassAssessment[]>(`${key}:exams`, []);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    claimLocalProgress(userId);
    (async () => {
      const c = (await myClasses(userId)).find((x) => x.class_id === id) ?? null;
      const [cs, ls, allCerts, access, ex, progress] = await Promise.all([
        Promise.all((c?.course_slugs ?? []).map((s) => courseOutline(s, lang))),
        Promise.all((c?.lab_slugs ?? []).map((s) => labOutline(s, lang))),
        c?.certification_ids.length ? listCertifications() : [],
        c?.certification_ids.length ? getPurchasedCertificationIds(userId) : new Map<string, { expiresAt: string }>(),
        c ? myAssessments(id).catch(() => []) : [],
        remoteSeen(userId),
      ]);
      if (cancelled) return;
      setCourses(cs.filter((x): x is Course => x !== null));
      setLabs(ls.filter((x): x is Lab => x !== null));
      setCerts(allCerts.filter((x) => c!.certification_ids.includes(x.id)).map((x) => ({ ...x, until: access.get(x.id)?.expiresAt })));
      setExams(ex);
      setSeen(progress);
      setCls(c);
    })().catch(() => !cancelled && setCls(null));
    return () => {
      cancelled = true;
    };
  }, [userId, id, lang, setCls, setCourses, setLabs, setCerts, setSeen, setExams]);

  const wrap = "mx-auto max-w-3xl px-6 pt-10 pb-24";
  const back = <BackLink to={`${localePath("/academy", lang)}?onglet=formations`} label={t.back} />;
  if (ready && !user)
    return (
      <section className={wrap}>
        {back}
        <button type="button" onClick={openAuthModal} className="mt-8 block font-medium text-teal-dark underline underline-offset-4">{t.signIn}</button>
      </section>
    );
  if (cls === undefined) return <p className="px-6 py-24 text-center text-muted">{t.loading}</p>;
  if (cls === null) return <section className={wrap}>{back}<p className="mt-8 text-muted">{t.notFound}</p></section>;

  const day = (d: string, time = false) =>
    new Date(d).toLocaleString(lang === "fr" ? "fr-FR" : "en-US", { day: "numeric", month: "long", ...(time ? { hour: "2-digit", minute: "2-digit" } : { year: "numeric" }) });
  const now = Date.now();
  // This browser may be ahead of the account by a second or two, or new to it.
  const seenOf = (slug: string) => readProgress(slug)?.seen ?? seen[slug] ?? [];

  return (
    <section className={wrap}>
      {back}
      <p className="mt-8 text-sm font-medium text-teal-dark">{params.has("bienvenue") ? t.welcome : t.yourClass}</p>
      <h1 className="mt-1 font-heading text-3xl leading-tight text-ink md:text-4xl">{cls.name}</h1>

      {courses.length + labs.length + certs.length + exams.length === 0 && <p className="mt-8 leading-relaxed text-muted">{t.empty}</p>}

      {exams.length > 0 && (
        <Group title={t.exams}>
          {exams.map((e) => {
            const over = e.ends_at !== null && new Date(e.ends_at).getTime() <= now;
            const closed = e.closes_at !== null && new Date(e.closes_at).getTime() <= now;
            const max = Number(e.max_points);
            const sub = e.returned_at
              ? undefined
              : e.submitted_at
                ? t.examSubmitted
                : e.started_at
                  ? over ? t.examOver : t.examMeta(e.duration_minutes, max)
                  : closed
                    ? t.examClosed
                    : [t.examMeta(e.duration_minutes, max), e.closes_at && t.closes(day(e.closes_at, true))].filter(Boolean).join(". ");
            const action = e.returned_at ? t.examResult : e.submitted_at ? t.examSee : e.started_at ? t.examResume : closed ? undefined : t.examOpen;
            return (
              <Row
                key={e.id}
                to={action ? `/examen/${e.id}` : undefined}
                title={e.title}
                sub={sub}
                action={action}
                aside={e.returned_at && e.score !== null ? <span className="font-display text-2xl font-semibold text-ink tabular-nums">{t.score(Number(e.score), max)}</span> : undefined}
              />
            );
          })}
        </Group>
      )}
      {courses.length > 0 && (
        <Group title={t.courses}>
          {courses.map((c) => {
            const started = seenOf(c.slug).some((x) => x !== c.chapters[0].steps[0].id);
            return <Row key={c.slug} to={localePath(`/cours/${c.slug}`, lang)} title={c.title} sub={c.subtitle} action={started ? t.resume : t.start} />;
          })}
        </Group>
      )}
      {labs.length > 0 && (
        <Group title={t.labs}>
          {labs.map((l) => {
            const done = seenOf(l.slug);
            const tasks = labTasks(l);
            const n = tasks.filter((x) => done.includes(x.id)).length;
            return <Row key={l.slug} to={labPath(l.slug, lang)} title={l.title.replace(/^Pratico-pratique /, "")} sub={n ? t.steps(n, tasks.length) : undefined} action={n ? t.resume : t.start} />;
          })}
        </Group>
      )}
      {certs.length > 0 && (
        <Group title={t.certs}>
          {certs.map((c) => (
            <Row key={c.id} to={localePath(`/formations/${c.slug}`, lang)} title={localize(c.name, lang)} sub={c.until ? t.until(day(c.until)) : undefined} action={t.open} />
          ))}
        </Group>
      )}
    </section>
  );
}
