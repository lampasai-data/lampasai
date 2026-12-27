import { useEffect } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "../i18n";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";
import { localePath } from "../lib/localePath";
import { COURSE_PASS_RATIO, flattenSteps, courseOutline, quizPassed, readProgress, readQuizResults, type Course, type QuizResults } from "../lib/courses";
import { useCached } from "../lib/pageCache";
import { claimLocalProgress } from "../lib/courseSync";
import { myClasses, type JoinedClass } from "../lib/classes";
import gitLogo from "../assets/icons8-git-96.png";
import linuxLogo from "../assets/icons8-linux-96.png";
import powerBiLogo from "../assets/icons8-puissance-bi-2021-96.png";
import CourseArt from "./CourseArt";

// The course catalogue (Formations page, "Formations" tab): the learner's class if
// they have one, then one card per course. The button says whether the course
// is new, started or passed, from this browser and, signed in, the account.

const CATALOGUE = [
  { slug: "power-bi", logo: powerBiLogo },
  { slug: "git", logo: gitLogo },
  { slug: "linux", logo: linuxLogo },
];

const T = {
  fr: {
    title: "Maîtriser les outils de la data",
    lead: "Se former pas à pas, avec des exercices, un quiz pour valider chaque notion et un TP pour finir.",
    start: "Commencer",
    resume: "Continuer",
    review: "Revoir",
    passed: "Formation réussie",
    ongoing: "Formation en cours",
    notStarted: "Pas encore commencée",
    loading: "Chargement des formations…",
    yourClass: "Ma classe",
    open: "Ouvrir",
  },
  en: {
    title: "Master the tools of data",
    lead: "Read, practise, pass a quiz on each topic, then finish with a lab.",
    start: "Start",
    resume: "Continue",
    review: "Review",
    passed: "Course passed",
    ongoing: "In progress",
    notStarted: "Not started yet",
    loading: "Loading courses…",
    yourClass: "Your class",
    open: "Open",
  },
};

type Remote = { course_slug: string; seen: string[]; quiz_results: QuizResults };

function status(course: Course, remote?: Remote) {
  const steps = flattenSteps(course);
  const quiz: QuizResults = { ...(remote?.quiz_results ?? {}) };
  for (const [id, r] of Object.entries(readQuizResults(course.slug))) if (!quiz[id] || r.score > quiz[id].score) quiz[id] = r;
  const quizzes = steps.filter((s) => s.step.kind === "quiz");
  const score = quizzes.reduce((n, s) => n + (quiz[s.step.id]?.score ?? 0), 0);
  const total = quizzes.reduce((n, s) => n + (s.step.kind === "quiz" ? s.step.questions.length : 0), 0);
  const passed = quizzes.every((s) => quizPassed(quiz[s.step.id])) && total > 0 && score / total >= COURSE_PASS_RATIO;
  // Opening the course's home page isn't starting it.
  const seen = [...(readProgress(course.slug)?.seen ?? []), ...(remote?.seen ?? [])];
  return { passed, started: seen.some((id) => id !== steps[0].step.id) };
}

export default function CourseCatalogue() {
  const { lang } = useLanguage();
  const t = T[lang];
  const { user } = useAuth();
  const [courses, setCourses] = useCached<{ course: Course; logo: string }[] | null>(`catalogue:${lang}`, null);
  const [remote, setRemote] = useCached<Record<string, Remote>>("catalogue:progress", {});
  const [classes, setClasses] = useCached<JoinedClass[]>("catalogue:classes", []);

  useEffect(() => {
    if (!user) {
      setClasses([]);
      return;
    }
    let cancelled = false;
    myClasses(user.id).then((list) => !cancelled && setClasses(list));
    return () => {
      cancelled = true;
    };
  }, [user, setClasses]);

  useEffect(() => {
    let cancelled = false;
    Promise.all(CATALOGUE.map(async (c) => ({ course: await courseOutline(c.slug, lang), logo: c.logo }))).then((list) => {
      if (!cancelled) setCourses(list.filter((c): c is { course: Course; logo: string } => c.course !== null));
    });
    return () => {
      cancelled = true;
    };
  }, [setCourses, lang]);

  useEffect(() => {
    if (!user || !supabase) {
      setRemote({});
      return;
    }
    claimLocalProgress(user.id);
    let cancelled = false;
    supabase
      .from("course_progress")
      .select("course_slug, seen, quiz_results")
      .eq("user_id", user.id)
      .then(({ data }) => {
        if (cancelled || !data) return;
        setRemote(Object.fromEntries((data as Remote[]).map((r) => [r.course_slug, r])));
      });
    return () => {
      cancelled = true;
    };
  }, [user, setRemote]);

  return (
    <section>
      {classes.map((cls) => (
        <Link
          key={cls.class_id}
          to={localePath(`/classe/${cls.class_id}`, lang)}
          className="mb-9 flex items-center justify-between gap-4 rounded-2xl border border-teal/25 bg-teal/[0.06] px-5 py-4 transition hover:border-teal/50"
        >
          <span className="min-w-0">
            <span className="block text-sm font-medium text-teal-dark">{t.yourClass}</span>
            <span className="block font-display text-lg font-semibold text-ink">{cls.name}</span>
          </span>
          <span className="shrink-0 rounded-full border border-teal/40 bg-white px-4 py-2 text-sm font-semibold text-teal-dark">{t.open}</span>
        </Link>
      ))}
      <h1 className="font-heading text-3xl text-ink md:text-4xl">{t.title}</h1>
      <p className="mt-2 leading-relaxed text-muted">
        {t.lead}
      </p>
      {!courses ? (
        <p className="mt-6 text-sm text-muted">{t.loading}</p>
      ) : (
        <ul className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-2">
          {courses.map(({ course, logo }) => {
            const s = status(course, remote[course.slug]);
            const cta = s.passed ? t.review : s.started ? t.resume : t.start;
            return (
              <li key={course.slug} className="min-w-0">
                <Link
                  to={localePath(`/cours/${course.slug}`, lang)}
                  className="group flex h-full flex-col overflow-hidden rounded-3xl border border-black/8 bg-white shadow-sm transition hover:border-teal/40 hover:shadow-md"
                >
                  <CourseArt slug={course.slug} />
                  <div className="flex flex-1 flex-col p-6 sm:p-7">
                    <div className="flex items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#ffffff] p-2 ring-1 ring-black/[0.08]">
                        <img src={logo} alt="" className="h-full w-full object-contain" />
                      </span>
                      <h2 className="font-display text-2xl font-semibold text-ink">{course.title}</h2>
                      {/* Where the account stands: only once signed in. */}
                      {user && (
                        <span
                          className={`ml-auto shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                            s.passed ? "bg-green/12 text-green-ink" : s.started ? "bg-teal/12 text-teal-dark" : "bg-black/[0.05] text-ink/70"
                          }`}
                        >
                          {s.passed ? t.passed : s.started ? t.ongoing : t.notStarted}
                        </span>
                      )}
                    </div>
                    <p className="mt-4 leading-relaxed text-ink/80">{course.subtitle}</p>
                    <span className="mt-auto pt-6">
                      <span className="brand-gradient inline-flex rounded-full px-6 py-2.5 text-sm font-semibold text-white transition group-hover:opacity-90">
                        {cta}
                      </span>
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
