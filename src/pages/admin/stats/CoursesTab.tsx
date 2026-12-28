import { useEffect, useState } from "react";
import { useLanguage } from "../../../i18n";
import {
  ACTIVE_DAYS,
  COURSE_STATUSES,
  FOLLOWERS_PER_PAGE,
  loadCatalogue,
  loadCourseStats,
  loadFollowers,
  type CourseStats,
  type CourseStatus,
  type Follower,
  type FollowerQuery,
  type FollowerSort,
  type Scope,
} from "../../../lib/adminCourses";
import { listClasses, type ClassRow } from "../../../lib/classes";
import type { Course } from "../../../lib/courses";
import { addDays, bucketTitle, endOfDay, startOfDay, timeBuckets } from "../../../lib/dateRange";
import { ADMIN_T, adminLocale, labelled, percent } from "../../../i18n/admin";
import { IconSearch, IconSort } from "../../../components/admin/AdminIcons";
import FilterSelect from "../../../components/admin/FilterSelect";
import Badge, { type BadgeTone } from "../../../components/admin/Badge";
import gitLogo from "../../../assets/icons8-git-96.png";
import linuxLogo from "../../../assets/icons8-linux-96.png";
import powerBiLogo from "../../../assets/icons8-puissance-bi-2021-96.png";
import { Card, HBars, Kpi, KpiGrid, TimeLine } from "../../../components/admin/charts";

// Do the courses draw people in, and how far do they get? The situation right
// now, so no period to pick. People sent by a class and people who came on
// their own are told apart by the filter at the top, which drives everything.

const T = {
  fr: {
    // Cards: one short line under the number, the detail on hover.
    people: "Participants",
    peopleHint: "Ont ouvert une formation",
    now: "En cours",
    nowHint: `Vus ces ${ACTIVE_DAYS} derniers jours`,
    paused: "En pause",
    pausedHint: `Pas vus depuis ${ACTIVE_DAYS} jours`,
    done: "Réussies",
    doneHint: (pct: number) => `${pct} % des commencées`,
    own: "Hors classe",
    ownHint: (n: number) => `${n} par une classe`,
    labs: "TP commencés",
    starts: "Nouvelles ouvertures",
    startsCount: (n: number) => `${n} ouverture${n > 1 ? "s" : ""}`,
    path: "parcours",
    opened: "Ouverte",
    started: "Commencée",
    passed: "Réussie",
    chapter: (n: number, title: string) => `${n}. ${title}`,
    pathHelp: "Chaque ligne numérotée compte les quiz validés. Une forte baisse d'une ligne à l'autre montre où les gens s'arrêtent.",
    show: "Afficher",
    scopeAll: "Tout le monde",
    scopeSelf: "Hors classe",
    scopeClass: "Toutes les classes",
    classGroup: "Une classe",
    allCourses: "Toutes les formations",
    allStatuses: "Tous les statuts",
    search: "Prénom ou e-mail…",
    noMatch: "Aucun résultat.",
    followers: "Qui suit quoi",
    name: "Prénom",
    email: "E-mail",
    course: "Formation",
    state: "Statut",
    progress: "Avancement",
    quizzes: "Quiz validés",
    origin: "Origine",
    fromClass: "Classe",
    fromSelf: "Sans classe",
    first: "Première ouverture",
    last: "Dernière visite",
    note: "Le compte administrateur n'est pas compté. Les visiteurs sans compte ne voient que la page de présentation : ils n'apparaissent pas ici.",
    loading: "Chargement…",
    error: "Impossible de charger le suivi des formations. Merci de réessayer.",
    status: { opened: "Ouverte", active: "En cours", paused: "En pause", done: "Réussie" } as Record<CourseStatus, string>,
  },
  en: {
    // Cards: one short line under the number, the detail on hover.
    people: "Participants",
    peopleHint: "Opened a course",
    now: "In progress",
    nowHint: `Seen in the last ${ACTIVE_DAYS} days`,
    paused: "Paused",
    pausedHint: `Not seen for ${ACTIVE_DAYS} days`,
    done: "Passed",
    doneHint: (pct: number) => `${pct}% of those started`,
    own: "No class",
    ownHint: (n: number) => `${n} through a class`,
    labs: "Labs started",
    starts: "New openings",
    startsCount: (n: number) => `${n} opening${n > 1 ? "s" : ""}`,
    path: "journey",
    opened: "Opened",
    started: "Started",
    passed: "Passed",
    chapter: (n: number, title: string) => `${n}. ${title}`,
    pathHelp: "Each numbered line counts the quizzes passed. A sharp drop between two lines shows where people stop.",
    show: "Show",
    scopeAll: "Everyone",
    scopeSelf: "Not in a class",
    scopeClass: "All classes",
    classGroup: "One class",
    allCourses: "All courses",
    allStatuses: "All statuses",
    search: "First name or e-mail…",
    noMatch: "No results.",
    followers: "Who follows what",
    name: "First name",
    email: "E-mail",
    course: "Course",
    state: "Status",
    progress: "Progress",
    quizzes: "Quizzes passed",
    origin: "Origin",
    fromClass: "Class",
    fromSelf: "No class",
    first: "First opened",
    last: "Last visit",
    note: "The admin account is not counted. Visitors without an account only see the presentation page: they do not appear here.",
    loading: "Loading…",
    error: "The course figures could not be loaded. Please try again.",
    status: { opened: "Opened", active: "In progress", paused: "Paused", done: "Passed" } as Record<CourseStatus, string>,
  },
};

const TONES: Record<CourseStatus, BadgeTone> = { opened: "muted", active: "teal", paused: "amber", done: "green" };

const DOTS: Record<CourseStatus, string> = { opened: "bg-muted", active: "bg-teal", paused: "bg-amber", done: "bg-green" };

const LOGOS: Record<string, string> = { "power-bi": powerBiLogo, git: gitLogo, linux: linuxLogo };

const FIELD = "h-10 rounded-lg border border-black/12 bg-white px-3 text-sm text-ink shadow-sm";

export default function CoursesTab() {
  const { lang } = useLanguage();
  const t = T[lang];
  const st = ADMIN_T[lang].st;
  const locale = adminLocale(lang);
  const [courses, setCourses] = useState<Course[] | null>(null);
  const [classes, setClasses] = useState<ClassRow[]>([]);
  const [scope, setScope] = useState<Scope>("all");
  const [stats, setStats] = useState<CourseStats | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    loadCatalogue(lang).then(setCourses, () => setFailed(true));
  }, [lang]);

  useEffect(() => {
    // Without the list, the filter still offers everyone / no class / all classes.
    listClasses().then(setClasses, () => {});
  }, []);

  useEffect(() => {
    if (!courses) return;
    let live = true;
    loadCourseStats(courses, scope).then(
      (s) => {
        if (!live) return;
        setStats(s);
        setFailed(false);
      },
      () => live && setFailed(true)
    );
    return () => {
      live = false;
    };
  }, [courses, scope]);

  const filter = (
    <div className="mt-6 flex flex-wrap items-center gap-2.5 text-sm font-semibold text-ink">
      {t.show}
      <FilterSelect
        label={t.show}
        value={scope}
        onChange={setScope}
        className="w-60 max-w-full"
        options={[
          { value: "all", label: t.scopeAll },
          { value: "self", label: t.scopeSelf },
          { value: "class", label: t.scopeClass },
          ...classes.map((c, i) => ({ value: c.id, label: c.name, heading: i === 0 ? t.classGroup : undefined })),
        ]}
      />
    </div>
  );

  if (failed)
    return (
      <>
        {filter}
        <p className="mt-6 text-sm text-danger-ink">{t.error}</p>
      </>
    );
  if (!stats || !courses) return <p className="mt-8 text-sm text-muted">{t.loading}</p>;

  // From the first opening, and over two weeks at least so the curve has a shape.
  const noon = (day: string) => `${day}T12:00:00`;
  const today = new Date();
  const first = Math.min(...stats.days.map((d) => new Date(noon(d.day)).getTime()), addDays(today, -13).getTime());
  const buckets = timeBuckets(stats.days, (d) => noon(d.day), (d) => d.n, {
    preset: "custom",
    from: startOfDay(new Date(first)),
    to: endOfDay(today),
  });

  return (
    <>
      {filter}
      <KpiGrid>
        <Kpi label={t.people} value={stats.people} detail={t.peopleHint} />
        <Kpi label={t.now} value={stats.active} detail={t.nowHint} detailAlign="end" />
        <Kpi label={t.paused} value={stats.paused} detail={t.pausedHint} />
        <Kpi label={t.done} value={stats.done} detail={stats.started ? t.doneHint(Math.round((stats.done / stats.started) * 100)) : undefined} detailAlign="end" />
        <Kpi label={t.labs} value={stats.labs} />
        {scope === "all" && <Kpi label={t.own} value={stats.people - stats.in_class} detail={t.ownHint(stats.in_class)} detailAlign="end" />}
      </KpiGrid>
      <p className="mt-3 text-xs text-muted">{t.note}</p>

      <div className="mt-6">
        <Card title={t.starts}>
          <TimeLine buckets={buckets} locale={locale} format={String} tooltip={(b) => labelled(bucketTitle(b, locale, st.weekOf), t.startsCount(b.value), lang)} />
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {courses.map((c) => {
          const n = stats.courses[c.slug];
          const opened = n?.opened ?? 0;
          const line = (label: string, value: number) => ({ label, value, hint: opened ? percent(Math.round((value / opened) * 100), lang) : undefined });
          const quizChapters = c.chapters.filter((ch) => ch.steps.some((s) => s.kind === "quiz"));
          return (
            <Card key={c.slug} title={labelled(c.title, t.path, lang)}>
              <HBars
                total={Math.max(opened, 1)}
                rows={[
                  line(t.opened, opened),
                  line(t.started, n?.started ?? 0),
                  ...quizChapters.map((ch, i) => line(t.chapter(i + 1, ch.title), n?.quizzes[i] ?? 0)),
                  line(t.passed, n?.done ?? 0),
                ]}
              />
            </Card>
          );
        })}
      </div>
      <p className="mt-3 text-xs text-muted">{t.pathHelp}</p>

      {/* A new filter starts again from the first page. */}
      <Followers key={scope} courses={courses} scope={scope} />
    </>
  );
}

/** Who follows what: searched, filtered, sorted and paged by the database. */
function Followers({ courses, scope }: { courses: Course[]; scope: Scope }) {
  const { lang } = useLanguage();
  const t = T[lang];
  const a = ADMIN_T[lang];
  const locale = adminLocale(lang);
  const [typed, setTyped] = useState("");
  const [query, setQuery] = useState<FollowerQuery>({ search: "", course: "", status: "", sort: "last", desc: true, page: 0 });
  const [result, setResult] = useState<{ total: number; rows: Follower[] } | null>(null);
  const [failed, setFailed] = useState(false);

  // One request once the typing pauses, not one per letter.
  useEffect(() => {
    const id = window.setTimeout(() => setQuery((q) => (q.search === typed ? q : { ...q, search: typed, page: 0 })), 300);
    return () => window.clearTimeout(id);
  }, [typed]);

  useEffect(() => {
    let live = true;
    loadFollowers(courses, scope, query).then(
      (r) => {
        if (!live) return;
        setResult(r);
        setFailed(false);
      },
      () => live && setFailed(true)
    );
    return () => {
      live = false;
    };
  }, [courses, scope, query]);

  const titleOf = (slug: string) => courses.find((c) => c.slug === slug)?.title ?? slug;
  const date = (iso: string) => new Date(iso).toLocaleDateString(locale);
  const columns: { key: string; label: string; sort?: FollowerSort; cell: (f: Follower) => React.ReactNode }[] = [
    { key: "name", label: t.name, sort: "name", cell: (f) => <span className="font-medium">{f.firstName ?? "-"}</span> },
    { key: "email", label: t.email, cell: (f) => f.email ?? "-" },
    { key: "course", label: t.course, cell: (f) => titleOf(f.course) },
    { key: "status", label: t.state, cell: (f) => <Badge tone={TONES[f.status]}>{t.status[f.status]}</Badge> },
    { key: "progress", label: t.progress, sort: "progress", cell: (f) => percent(f.progress, lang) },
    { key: "quizzes", label: t.quizzes, cell: (f) => `${f.passed} / ${f.quizzes}` },
    { key: "origin", label: t.origin, cell: (f) => (f.inClass ? t.fromClass : t.fromSelf) },
    { key: "first", label: t.first, sort: "first", cell: (f) => date(f.startedAt) },
    { key: "last", label: t.last, sort: "last", cell: (f) => date(f.lastAt) },
  ];
  const sortBy = (sort: FollowerSort) =>
    setQuery((q) => ({ ...q, page: 0, sort, desc: q.sort === sort ? !q.desc : sort !== "name" }));

  const total = result?.total ?? 0;
  const from = query.page * FOLLOWERS_PER_PAGE;
  const pager = "rounded-lg border border-black/10 px-3 py-1.5 font-semibold text-ink transition hover:bg-black/[0.04] disabled:pointer-events-none disabled:opacity-40";

  return (
    // Not clipped: an open filter list may be taller than a short table.
    <div className="mt-6 rounded-2xl border border-black/8 bg-white shadow-sm">
      <div className="flex flex-wrap items-center gap-3 border-b border-black/8 px-4 py-3">
        <h3 className="mr-auto font-display text-base font-semibold text-ink">{t.followers}</h3>
        <FilterSelect
          label={t.course}
          value={query.course}
          onChange={(course) => setQuery((q) => ({ ...q, course, page: 0 }))}
          className="w-full sm:w-56"
          options={[
            { value: "", label: t.allCourses },
            ...courses.map((c) => ({
              value: c.slug,
              label: c.title,
              // Always on white: the Linux penguin is black and vanishes in the dark theme.
              mark: LOGOS[c.slug] && (
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#ffffff] p-0.5 ring-1 ring-black/[0.08]">
                  <img src={LOGOS[c.slug]} alt="" className="h-full w-full object-contain" />
                </span>
              ),
            })),
          ]}
        />
        <FilterSelect
          label={t.state}
          value={query.status}
          onChange={(status) => setQuery((q) => ({ ...q, status, page: 0 }))}
          align="right"
          className="w-full sm:w-48"
          options={[
            { value: "", label: t.allStatuses },
            ...COURSE_STATUSES.map((s) => ({ value: s, label: t.status[s], mark: <span className={`h-2 w-2 shrink-0 rounded-full ${DOTS[s]}`} /> })),
          ]}
        />
        <div className="relative w-full sm:w-64">
          <span className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted">
            <IconSearch />
          </span>
          <input type="search" value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={t.search} aria-label={t.search} className={`${FIELD} w-full pl-9`} />
        </div>
      </div>

      {failed ? (
        <p className="px-4 py-8 text-center text-sm text-danger-ink">{t.error}</p>
      ) : !result ? (
        <p className="px-4 py-8 text-center text-xs text-muted">{t.loading}</p>
      ) : result.rows.length === 0 ? (
        <p className="px-4 py-8 text-center text-xs text-muted">{t.noMatch}</p>
      ) : (
        <>
          {/* Phone: cards, as in the other admin tables. */}
          <ul className="divide-y divide-black/5 md:hidden">
            {result.rows.map((f) => (
              <li key={`${f.userId}:${f.course}`} className="px-4 py-3.5 text-xs">
                <dl className="grid grid-cols-[minmax(0,6.5rem)_minmax(0,1fr)] items-baseline gap-x-3 gap-y-1.5">
                  {columns.map((c) => (
                    <div key={c.key} className="contents">
                      <dt className="text-[11px] font-semibold text-muted">{c.label}</dt>
                      <dd className="min-w-0 text-ink [overflow-wrap:anywhere]">{c.cell(f)}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ul>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-black/[0.025]">
                  {columns.map((c) => {
                    const dir = c.sort === query.sort ? (query.desc ? "desc" : "asc") : null;
                    return (
                      <th
                        key={c.key}
                        aria-sort={dir ? (dir === "asc" ? "ascending" : "descending") : undefined}
                        className={`border-b border-black/8 px-4 py-3 font-bold whitespace-nowrap ${dir ? "text-teal-dark" : "text-muted"}`}
                      >
                        {c.sort ? (
                          <button type="button" onClick={() => sortBy(c.sort!)} className="inline-flex items-center gap-1.5 font-bold hover:text-ink">
                            {c.label}
                            {dir && <IconSort dir={dir} />}
                          </button>
                        ) : (
                          c.label
                        )}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                {result.rows.map((f) => (
                  <tr key={`${f.userId}:${f.course}`} className="border-b border-black/5 hover:bg-black/[0.02]">
                    {columns.map((c) => (
                      <td key={c.key} className="px-4 py-3 align-middle text-ink">
                        {c.cell(f)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {total > FOLLOWERS_PER_PAGE && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-black/8 px-4 py-3 text-xs text-muted">
          <span>{a.dt.range(from + 1, Math.min(from + FOLLOWERS_PER_PAGE, total), total)}</span>
          <div className="flex gap-1.5">
            <button type="button" disabled={query.page === 0} onClick={() => setQuery((q) => ({ ...q, page: q.page - 1 }))} className={pager}>
              ‹ {a.previous}
            </button>
            <button type="button" disabled={from + FOLLOWERS_PER_PAGE >= total} onClick={() => setQuery((q) => ({ ...q, page: q.page + 1 }))} className={pager}>
              {a.next} ›
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
