import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import QRCode from "qrcode";
import { useCached } from "../../lib/pageCache";
import { useLanguage } from "../../i18n";
import {
  classMembers,
  createClass,
  joinUrl,
  listClasses,
  refreshClassAccess,
  removeMember,
  updateClass,
  type ClassInput,
  type ClassRow,
  type MemberProgress,
} from "../../lib/classes";
import { COURSE_PASS_RATIO, COURSE_SLUGS, flattenSteps, courseOutline, quizPassed, type Course } from "../../lib/courses";
import { labPath, labTasks, LAB_SLUGS, labOutline, type Lab } from "../../lib/labs";
import { localePath } from "../../lib/localePath";
import { adminLocale, percent } from "../../i18n/admin";
import ClassExams from "../../components/assessment/ClassExams";
import { listCertifications, type CertificationSummary } from "../../lib/quizData";
import { localize } from "../../lib/i18nText";

// Admin → Classes: create a class (name, courses, certification preps, end of
// access), show its code as a QR code to project in class, and follow each
// member's progress in the class's courses.

const T = {
  fr: {
    title: "Classes",
    lead: "Créer une classe, projeter son QR code en séance et suivre la progression des participants.",
    newClass: "Nouvelle classe",
    edit: "Modifier",
    name: "Nom de la classe",
    namePh: "Master 1 Modélisation, 2027",
    courses: "Formations",
    labs: "Pratico-pratique",
    labsHint: "Non coché : invisible pour la classe. À cocher à tout moment, par exemple en fin de formation.",
    certs: "Préparations aux certifications offertes",
    certsHint: "Les membres y ont accès gratuitement, sans export PDF.",
    until: "Fin de l'accès aux certifications",
    untilHint: "Vide : 90 jours à partir de l'inscription de chaque membre.",
    save: "Enregistrer",
    cancel: "Annuler",
    empty: "Aucune classe pour l'instant.",
    resources: "Ce que la classe reçoit",
    addResource: "Ajouter une ressource",
    noResources: "Rien pour l'instant : une formation, un TP ou une préparation peut être ajouté. Les participants le verront aussitôt.",
    present: "Ouvrir et projeter",
    open: "Ouvrir",
    updated: "Classe mise à jour. Les participants voient le changement en ouvrant leur classe.",
    members: (n: number) => `${n} membre${n > 1 ? "s" : ""}`,
    archived: "Archivée",
    back: "Toutes les classes",
    code: "Code d'accès",
    copyLink: "Copier le lien",
    copied: "Lien copié",
    project: "Projeter le QR code",
    archive: "Archiver",
    unarchive: "Réactiver",
    refresh: "Mettre à jour les accès",
    refreshed: (n: number) => `Accès mis à jour pour ${n} membre${n > 1 ? "s" : ""}.`,
    noMembers: "Personne n'a encore rejoint la classe. Il suffit de projeter le QR code pour ouvrir les inscriptions.",
    student: "Participant",
    joined: "Inscrit le",
    remove: "Retirer",
    confirmRemove: (who: string) => `Retirer ${who} de la classe ? Ses accès déjà ouverts restent valables.`,
    passed: "Réussi",
    notStarted: "Pas commencé",
    scan: "Scanner pour rejoindre la classe",
    orGo: "ou aller sur",
    close: "Fermer",
    error: "L'opération a échoué. Merci de réessayer.",
    loading: "Chargement…",
  },
  en: {
    title: "Classes",
    lead: "Create a class, show its QR code in class, and follow your students' progress.",
    newClass: "New class",
    edit: "Edit",
    name: "Class name",
    namePh: "Master 1 Modelling, 2027",
    courses: "Courses",
    labs: "Hands-on labs",
    labsHint: "Not ticked: invisible to the class. Can be ticked at any time, for instance at the end of the course.",
    certs: "Certification preps offered",
    certsHint: "Members get free access, without PDF export.",
    until: "End of certification access",
    untilHint: "Empty: 90 days from each member's sign-up.",
    save: "Save",
    cancel: "Cancel",
    empty: "No class yet.",
    resources: "What the class gets",
    addResource: "Add a resource",
    noResources: "Nothing yet: add a course, a lab or a prep. Participants will see it right away.",
    present: "Open and present",
    open: "Open",
    updated: "Class updated. Participants see the change when they open their class.",
    members: (n: number) => `${n} member${n > 1 ? "s" : ""}`,
    archived: "Archived",
    back: "All classes",
    code: "Access code",
    copyLink: "Copy link",
    copied: "Link copied",
    project: "Show the QR code",
    archive: "Archive",
    unarchive: "Reopen",
    refresh: "Update accesses",
    refreshed: (n: number) => `Accesses updated for ${n} member${n > 1 ? "s" : ""}.`,
    noMembers: "Nobody has joined yet. Show the QR code for participants to sign up.",
    student: "Participant",
    joined: "Joined",
    remove: "Remove",
    confirmRemove: (who: string) => `Remove ${who} from the class? Accesses already opened stay valid.`,
    passed: "Passed",
    notStarted: "Not started",
    scan: "Scan to join the class",
    orGo: "or go to",
    close: "Close",
    error: "That didn't work. Please try again.",
    loading: "Loading…",
  },
};

type Tx = (typeof T)["fr"];

function useQr(text: string | null, size = 320) {
  const [svg, setSvg] = useState<string | null>(null);
  useEffect(() => {
    if (!text) return;
    QRCode.toString(text, { type: "svg", margin: 1, width: size, color: { dark: "#14142b", light: "#ffffff" } }).then(setSvg);
  }, [text, size]);
  return svg;
}

function ClassForm({
  t,
  lang,
  initial,
  courses,
  labs,
  certs,
  onSave,
  onCancel,
}: {
  t: Tx;
  lang: "fr" | "en";
  initial?: ClassRow;
  courses: Course[];
  labs: Lab[];
  certs: CertificationSummary[];
  onSave: (input: ClassInput) => Promise<void>;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name ?? "");
  const [courseSlugs, setCourseSlugs] = useState<string[]>(initial?.course_slugs ?? []);
  const [labSlugs, setLabSlugs] = useState<string[]>(initial?.lab_slugs ?? []);
  const [certIds, setCertIds] = useState<string[]>(initial?.certification_ids ?? []);
  const [until, setUntil] = useState(initial?.access_until ? initial.access_until.slice(0, 10) : "");
  const [busy, setBusy] = useState(false);
  const toggle = (list: string[], v: string) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) return;
    setBusy(true);
    try {
      await onSave({
        name: name.trim(),
        course_slugs: courseSlugs,
        lab_slugs: labSlugs,
        certification_ids: certIds,
        access_until: until ? new Date(`${until}T23:59:59`).toISOString() : null,
      });
    } finally {
      setBusy(false);
    }
  }

  const chip = (on: boolean) =>
    `flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-sm transition ${
      on ? "border-teal bg-teal/[0.07] text-ink" : "border-black/10 text-ink/80 hover:border-teal/40"
    }`;

  return (
    <form onSubmit={submit} className="mt-6 flex flex-col gap-5 rounded-2xl border border-black/8 bg-white p-5 shadow-sm sm:p-6">
      <label className="flex flex-col gap-1.5">
        <span className="text-sm font-medium text-ink">{t.name}</span>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={t.namePh}
          maxLength={80}
          required
          className="rounded-xl border border-black/10 bg-white px-4 py-2.5 text-sm text-ink focus:border-teal focus:outline-none"
        />
      </label>
      <fieldset>
        <legend className="text-sm font-medium text-ink">{t.courses}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {courses.map((c) => (
            <label key={c.slug} className={chip(courseSlugs.includes(c.slug))}>
              <input type="checkbox" className="accent-[#4a8896]" checked={courseSlugs.includes(c.slug)} onChange={() => setCourseSlugs(toggle(courseSlugs, c.slug))} />
              {c.title}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="text-sm font-medium text-ink">{t.labs}</legend>
        <p className="text-xs text-muted">{t.labsHint}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {labs.map((l) => (
            <label key={l.slug} className={chip(labSlugs.includes(l.slug))}>
              <input type="checkbox" className="accent-[#4a8896]" checked={labSlugs.includes(l.slug)} onChange={() => setLabSlugs(toggle(labSlugs, l.slug))} />
              {l.title}
            </label>
          ))}
        </div>
      </fieldset>
      <fieldset>
        <legend className="text-sm font-medium text-ink">{t.certs}</legend>
        <p className="text-xs text-muted">{t.certsHint}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {certs.map((c) => (
            <label key={c.id} className={chip(certIds.includes(c.id))}>
              <input type="checkbox" className="accent-[#4a8896]" checked={certIds.includes(c.id)} onChange={() => setCertIds(toggle(certIds, c.id))} />
              {localize(c.name, lang)}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="flex flex-col gap-1.5 sm:max-w-xs">
        <span className="text-sm font-medium text-ink">{t.until}</span>
        <input
          type="date"
          value={until}
          onChange={(e) => setUntil(e.target.value)}
          className="rounded-xl border border-black/10 bg-white px-4 py-2.5 text-sm text-ink focus:border-teal focus:outline-none"
        />
        <span className="text-xs text-muted">{t.untilHint}</span>
      </label>
      <div className="flex gap-2">
        <button type="submit" disabled={busy || name.trim().length < 2} className="brand-gradient rounded-full px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 disabled:opacity-40">
          {t.save}
        </button>
        <button type="button" onClick={onCancel} className="rounded-full border border-black/10 bg-white px-5 py-2.5 text-sm font-medium text-ink transition hover:bg-black/[0.04]">
          {t.cancel}
        </button>
      </div>
    </form>
  );
}

function ProjectOverlay({ cls, t, onClose }: { cls: ClassRow; t: Tx; onClose: () => void }) {
  const qr = useQr(joinUrl(cls.join_code), 640);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.documentElement.requestFullscreen?.().catch(() => {});
    return () => {
      window.removeEventListener("keydown", onKey);
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
    };
  }, [onClose]);
  return (
    <div className="keep-light-colors fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 bg-[#ffffff] p-8 text-center" role="dialog" aria-modal="true">
      <button type="button" onClick={onClose} className="absolute top-5 right-6 rounded-full border border-black/10 px-4 py-2 text-sm font-medium text-ink hover:bg-black/[0.04]">
        {t.close}
      </button>
      <p className="font-display text-2xl font-semibold text-[#14142b] sm:text-3xl">{cls.name}</p>
      {qr && <div className="h-[min(56vh,56vw)] w-[min(56vh,56vw)] [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />}
      <p className="text-lg text-[#5b5b70]">{t.scan}</p>
      <p className="text-lg text-[#5b5b70]">
        {t.orGo} <span className="font-semibold text-[#14142b]">lampasai.com/rejoindre</span>
      </p>
      <p className="font-mono text-5xl font-bold tracking-[0.25em] text-[#3a6b77] sm:text-6xl">{cls.join_code}</p>
    </div>
  );
}

function ClassDetail({
  cls,
  t,
  lang,
  courses,
  labs,
  certs,
  onBack,
  onChanged,
}: {
  cls: ClassRow;
  t: Tx;
  lang: "fr" | "en";
  courses: Course[];
  labs: Lab[];
  certs: CertificationSummary[];
  onBack: () => void;
  onChanged: () => void;
}) {
  const [members, setMembers] = useCached<MemberProgress[] | null>(`classes:members:${cls.id}`, null);
  const [editing, setEditing] = useState(false);
  const [projecting, setProjecting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [grading, setGrading] = useState(false);
  const qr = useQr(joinUrl(cls.join_code), 200);
  const classCourses = useMemo(() => courses.filter((c) => cls.course_slugs.includes(c.slug)), [courses, cls.course_slugs]);

  const classLabs = useMemo(() => labs.filter((l) => cls.lab_slugs.includes(l.slug)), [labs, cls.lab_slugs]);

  // Everything the class was given, with the page to open or project.
  const resources = [
    ...classCourses.map((c) => ({ key: c.slug, kind: t.courses, title: c.title, to: localePath(`/cours/${c.slug}`, lang), action: t.present })),
    ...classLabs.map((l) => ({ key: l.slug, kind: lang === "fr" ? "TP" : "Lab", title: l.title.replace(/^Pratico-pratique /, ""), to: labPath(l.slug, lang), action: t.present })),
    ...certs.filter((c) => cls.certification_ids.includes(c.id)).map((c) => ({ key: c.id, kind: "Certification", title: localize(c.name, lang), to: localePath(`/formations/${c.slug}`, lang), action: t.open })),
  ];

  const load = useCallback(() => {
    classMembers(cls.id).then(setMembers).catch(() => setNotice(t.error));
  }, [cls.id, t.error, setMembers]);
  useEffect(load, [load]);

  async function act(fn: () => Promise<unknown>, ok?: string) {
    setNotice(null);
    try {
      await fn();
      if (ok) setNotice(ok);
      onChanged();
    } catch {
      setNotice(t.error);
    }
  }

  const btn = "rounded-full border border-black/10 bg-white px-4 py-2 text-sm font-medium text-ink transition hover:bg-black/[0.04]";

  return (
    <div>
      <div className={grading ? "hidden" : undefined}>
      <button type="button" onClick={onBack} className="text-sm font-medium text-teal-dark hover:underline">
        {t.back}
      </button>
      <div className="mt-4 flex flex-col gap-6 rounded-2xl border border-black/8 bg-white p-5 shadow-sm sm:flex-row sm:items-center sm:p-6">
        {qr && <div className="h-40 w-40 shrink-0 rounded-xl border border-black/8 bg-[#ffffff] p-2 [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr }} />}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-xl font-semibold text-ink">{cls.name}</h2>
            {cls.archived && <span className="rounded-full bg-black/[0.06] px-2.5 py-0.5 text-xs font-medium text-muted">{t.archived}</span>}
          </div>
          <p className="mt-2 text-sm text-muted">{t.code}</p>
          <p className="font-mono text-2xl font-bold tracking-[0.2em] text-teal-dark">{cls.join_code}</p>
          <p className="mt-1 text-sm break-all text-muted">{joinUrl(cls.join_code)}</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <button type="button" onClick={() => setProjecting(true)} className="brand-gradient rounded-full px-4 py-2 text-sm font-semibold text-white transition hover:opacity-90">
              {t.project}
            </button>
            <button type="button" onClick={() => navigator.clipboard?.writeText(joinUrl(cls.join_code)).then(() => setNotice(t.copied))} className={btn}>
              {t.copyLink}
            </button>
            <button type="button" onClick={() => setEditing((e) => !e)} className={btn}>
              {t.edit}
            </button>
            {cls.certification_ids.length > 0 && (
              <button type="button" onClick={() => act(async () => setNotice(t.refreshed(await refreshClassAccess(cls.id))))} className={btn}>
                {t.refresh}
              </button>
            )}
            <button type="button" onClick={() => act(() => updateClass(cls.id, { archived: !cls.archived }))} className={btn}>
              {cls.archived ? t.unarchive : t.archive}
            </button>
          </div>
        </div>
      </div>
      {notice && <p className="mt-3 text-sm text-teal-dark">{notice}</p>}
      {editing && (
        <ClassForm
          t={t}
          lang={lang}
          initial={cls}
          courses={courses}
          labs={labs}
          certs={certs}
          onCancel={() => setEditing(false)}
          onSave={async (input) => {
            // Members already in the class get a certification added later at once.
            const opened =
              input.certification_ids.some((id) => !cls.certification_ids.includes(id)) ||
              (input.certification_ids.length > 0 && input.access_until !== null && input.access_until !== cls.access_until);
            await act(async () => {
              await updateClass(cls.id, input);
              if (opened) await refreshClassAccess(cls.id);
              setEditing(false);
            }, t.updated);
          }}
        />
      )}

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-display text-lg font-semibold text-ink">{t.resources}</h3>
        {!editing && (
          <button type="button" onClick={() => setEditing(true)} className="rounded-full border border-teal/40 px-4 py-2 text-sm font-semibold text-teal-dark transition hover:bg-teal/10">
            {t.addResource}
          </button>
        )}
      </div>
      {resources.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-black/15 px-5 py-6 text-sm text-muted">{t.noResources}</p>
      ) : (
        <ul className="mt-3 divide-y divide-black/[0.06] overflow-hidden rounded-2xl border border-black/8 bg-white shadow-sm">
          {resources.map((r) => (
            <li key={r.key} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5">
              <span className="min-w-0 flex-1 sm:flex sm:items-center sm:gap-4">
                <span className="block text-xs text-muted sm:w-24 sm:shrink-0">{r.kind}</span>
                <span className="block font-medium text-ink">{r.title}</span>
              </span>
              <Link to={r.to} target="_blank" className={btn}>{r.action}</Link>
            </li>
          ))}
        </ul>
      )}

      <h3 className="mt-8 font-display text-lg font-semibold text-ink">{t.members(members?.length ?? 0)}</h3>
      {!members ? (
        <p className="mt-3 text-sm text-muted">{t.loading}</p>
      ) : members.length === 0 ? (
        <p className="mt-3 rounded-2xl border border-dashed border-black/15 px-5 py-6 text-sm text-muted">{t.noMembers}</p>
      ) : (
        <div className="mt-3 overflow-x-auto rounded-2xl border border-black/8 bg-white shadow-sm">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-black/8 text-xs text-muted">
                <th className="px-4 py-3 font-semibold">{t.student}</th>
                <th className="px-4 py-3 font-semibold">{t.joined}</th>
                {classCourses.map((c) => (
                  <th key={c.slug} className="px-4 py-3 font-semibold">{c.title}</th>
                ))}
                {classLabs.map((l) => (
                  <th key={l.slug} className="px-4 py-3 font-semibold">{l.title.replace("Pratico-pratique", "TP")}</th>
                ))}
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-black/[0.06]">
              {members.map((m) => {
                const who = m.firstName || m.email || m.userId.slice(0, 8);
                return (
                  <tr key={m.userId}>
                    <td className="px-4 py-3">
                      <p className="font-medium text-ink">{m.firstName ?? "-"}</p>
                      <p className="text-xs text-muted">{m.email}</p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-muted">
                      {new Date(m.joinedAt).toLocaleDateString(adminLocale(lang))}
                    </td>
                    {classCourses.map((c) => {
                      const p = m.courses[c.slug];
                      if (!p) return <td key={c.slug} className="px-4 py-3 text-xs text-muted">{t.notStarted}</td>;
                      const steps = flattenSteps(c);
                      const pct = Math.round((steps.filter((s) => p.seen.includes(s.step.id)).length / steps.length) * 100);
                      const quizzes = steps.filter((s) => s.step.kind === "quiz");
                      const score = quizzes.reduce((n, s) => n + (p.quiz[s.step.id]?.score ?? 0), 0);
                      const total = quizzes.reduce((n, s) => n + (s.step.kind === "quiz" ? s.step.questions.length : 0), 0);
                      const passed = quizzes.every((s) => quizPassed(p.quiz[s.step.id])) && total > 0 && score / total >= COURSE_PASS_RATIO;
                      return (
                        <td key={c.slug} className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-20 overflow-hidden rounded-full bg-black/[0.06]">
                              <div className="brand-gradient h-full rounded-full" style={{ width: `${pct}%` }} />
                            </div>
                            <span className="text-xs tabular-nums text-ink">{percent(pct, lang)}</span>
                            {passed && <span className="rounded-full bg-green/12 px-2 py-0.5 text-[11px] font-semibold text-green-ink">{t.passed}</span>}
                          </div>
                          <p className="mt-1 text-[11px] text-muted tabular-nums">
                            Quiz {score} / {total}
                          </p>
                        </td>
                      );
                    })}
                    {classLabs.map((l) => {
                      const tasks = labTasks(l);
                      const n = tasks.filter((x) => m.courses[l.slug]?.seen.includes(x.id)).length;
                      return (
                        <td key={l.slug} className="px-4 py-3 text-xs whitespace-nowrap text-ink tabular-nums">
                          {n ? `${n} / ${tasks.length}` : <span className="text-muted">{t.notStarted}</span>}
                        </td>
                      );
                    })}
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => window.confirm(t.confirmRemove(who)) && act(() => removeMember(cls.id, m.userId)).then(load)}
                        className="text-xs font-medium text-muted hover:text-danger-ink"
                      >
                        {t.remove}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      </div>
      <ClassExams classId={cls.id} className={cls.name} members={members ?? []} lang={lang} onGrading={setGrading} />
      {projecting && <ProjectOverlay cls={cls} t={t} onClose={() => setProjecting(false)} />}
    </div>
  );
}

export default function AdminClasses() {
  const { lang } = useLanguage();
  const t = T[lang];
  const [classes, setClasses] = useCached<ClassRow[] | null>("classes", null);
  const [courses, setCourses] = useCached<Course[]>(`classes:courses:${lang}`, []);
  const [labs, setLabs] = useCached<Lab[]>(`classes:labs:${lang}`, []);
  const [certs, setCerts] = useCached<CertificationSummary[]>("classes:certs", []);
  const [creating, setCreating] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const reload = useCallback(() => {
    listClasses().then(setClasses).catch(() => setError(t.error));
  }, [t.error, setClasses]);

  useEffect(() => {
    reload();
    Promise.all(COURSE_SLUGS.map((s) => courseOutline(s, lang))).then((list) => setCourses(list.filter((c): c is Course => c !== null)));
    Promise.all(LAB_SLUGS.map((s) => labOutline(s, lang))).then((list) => setLabs(list.filter((l): l is Lab => l !== null)));
    listCertifications().then(setCerts);
  }, [reload, lang, setCourses, setLabs, setCerts]);

  const current = classes?.find((c) => c.id === selected) ?? null;

  return (
    <section className="w-full max-w-[1600px] px-6 pt-8 pb-16 lg:px-8">
      {current ? (
        <ClassDetail cls={current} t={t} lang={lang} courses={courses} labs={labs} certs={certs} onBack={() => setSelected(null)} onChanged={reload} />
      ) : (
        <>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-semibold text-ink">{t.title}</h1>
              <p className="mt-1 text-sm text-muted">{t.lead}</p>
            </div>
            {!creating && (
              <button type="button" onClick={() => setCreating(true)} className="brand-gradient rounded-full px-5 py-2.5 text-sm font-semibold text-white transition hover:opacity-90">
                {t.newClass}
              </button>
            )}
          </div>
          {error && <p className="mt-4 text-sm text-danger-ink">{error}</p>}
          {creating && (
            <ClassForm
              t={t}
              lang={lang}
              courses={courses}
              labs={labs}
              certs={certs}
              onCancel={() => setCreating(false)}
              onSave={async (input) => {
                try {
                  const created = await createClass(input);
                  setCreating(false);
                  reload();
                  setSelected(created.id);
                } catch {
                  setError(t.error);
                }
              }}
            />
          )}
          {!classes ? (
            <p className="mt-6 text-sm text-muted">{t.loading}</p>
          ) : classes.length === 0 && !creating ? (
            <p className="mt-6 rounded-2xl border border-dashed border-black/15 px-5 py-8 text-center text-sm text-muted">{t.empty}</p>
          ) : (
            <ul className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {classes.map((c) => (
                <li key={c.id}>
                  <button
                    type="button"
                    onClick={() => setSelected(c.id)}
                    className={`flex h-full w-full flex-col rounded-2xl border bg-white p-5 text-left shadow-sm transition hover:border-teal/40 ${
                      c.archived ? "border-black/8 opacity-60" : "border-black/8"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-display text-base font-semibold text-ink">{c.name}</span>
                      {c.archived && <span className="rounded-full bg-black/[0.06] px-2.5 py-0.5 text-xs text-muted">{t.archived}</span>}
                    </div>
                    <span className="mt-1 font-mono text-sm tracking-[0.15em] text-teal-dark">{c.join_code}</span>
                    <span className="mt-3 text-sm text-muted">
                      {t.members(c.members ?? 0)}
                      {c.course_slugs.length > 0 && ` · ${courses.filter((x) => c.course_slugs.includes(x.slug)).map((x) => x.title).join(", ")}`}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </section>
  );
}
