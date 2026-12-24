import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useLanguage } from "../i18n";
import { localePath } from "../lib/localePath";
import {
  flattenSteps,
  loadCourse,
  quizPassed,
  readProgress,
  readQuizResults,
  resumeStep,
  saveProgress,
  saveQuizResult,
  type Course,
  type QuizResults,
} from "../lib/courses";
import { Rich, SlideBlock } from "../components/course/SlideBlocks";
import QuizBlock from "../components/course/QuizBlock";
import LabBlock from "../components/course/LabBlock";
import { LAB_STEP, labForCourse, loadLab, type Lab } from "../lib/labs";
import { myClasses } from "../lib/classes";
import CourseResult from "../components/course/CourseResult";
import lampasLogo from "../assets/lampas-badge.webp";
import ThemeSwitch from "../components/ThemeSwitch";
import AuthPanel from "../components/AuthPanel";
import { useAuth } from "../context/AuthContext";
import { schedulePush, syncCourseProgress } from "../lib/courseSync";

// The course reader: one step at a time, with previous/next (buttons, arrow
// keys, space), a chapter outline, a progress bar, resume where the reader
// stopped, and a fullscreen presentation mode for teaching in class. The
// current step is in the URL (?etape=<id>) so a link can open a given slide.

const T = {
  fr: {
    back: "Formations",
    outline: "Sommaire",
    prev: "Précédent",
    showOutline: "Afficher le sommaire",
    resize: "Faire glisser pour élargir ou réduire le sommaire",
    hideOutline: "Masquer le sommaire",
    next: "Suivant",
    start: "Commencer le cours",
    learn: "Ce que tu vas apprendre",
    part: "Partie",
    partsTitle: "Le cours en deux temps",
    partDone: "Validée",
    partLocked: "S'ouvre quand la partie 1 est validée",
    startPart: (n: number) => `Commencer la partie ${n}`,
    partPassed: (n: number) => `Partie ${n} validée`,
    freeWithAccount: "Gratuit, avec un compte",
    accountTitle: "Crée ton compte pour suivre le cours",
    accountText: "Le cours est gratuit. Ton compte garde ta progression et tes résultats aux quiz, sur tous tes appareils.",
    accountPanel: "C'est gratuit et ça prend moins d'une minute.",
    present: "Présenter",
    lab: "Pratico-pratique",
    exitPresent: "Quitter la présentation",
    loading: "Chargement du cours…",
    notFound: "Ce cours n'existe pas.",
    level: "Niveau",
    duration: "Durée",
    chapters: "notions",
    locked: (quiz: string) => `Valide d'abord « ${quiz} » pour passer à la suite.`,
  },
  en: {
    back: "Courses",
    outline: "Outline",
    prev: "Previous",
    showOutline: "Show the outline",
    resize: "Drag to widen or narrow the outline",
    hideOutline: "Hide the outline",
    next: "Next",
    start: "Start the course",
    learn: "What you'll learn",
    part: "Part",
    partsTitle: "The course in two parts",
    partDone: "Passed",
    partLocked: "Opens once part 1 is passed",
    startPart: (n: number) => `Start part ${n}`,
    partPassed: (n: number) => `Part ${n} passed`,
    freeWithAccount: "Free, with an account",
    accountTitle: "Create your account to follow the course",
    accountText: "The course is free. Your account keeps your progress and quiz results, on all your devices.",
    accountPanel: "It's free and takes less than a minute.",
    present: "Present",
    lab: "Hands-on lab",
    exitPresent: "Leave the presentation",
    loading: "Loading the course…",
    notFound: "This course doesn't exist.",
    level: "Level",
    duration: "Duration",
    chapters: "topics",
    locked: (quiz: string) => `Pass “${quiz}” first to move on.`,
  },
};

const CURSOR_HIDE_MS = 2500;
const SIDEBAR_MIN = 200;
const SIDEBAR_MAX = 440;
const SIDEBAR_DEFAULT = 272;

export default function CourseViewer() {
  const { slug = "" } = useParams();
  const { lang } = useLanguage();
  const t = T[lang];
  const [course, setCourse] = useState<Course | null | undefined>(undefined);
  // Courses are free with an account: the presentation page is open to all,
  // the rest asks to sign in. Progress then follows the account.
  const { user, ready: authReady, openAuthModal } = useAuth();
  const userId = user?.id;
  const [params, setParams] = useSearchParams();
  const [outlineOpen, setOutlineOpen] = useState(false);
  const [presenting, setPresenting] = useState(false);
  // Outline panel on large screens: open by default, folded on demand, remembered.
  const [sidebar, setSidebar] = useState(() => {
    try {
      return localStorage.getItem("lampasai-course-outline") !== "closed";
    } catch {
      return true;
    }
  });
  // Its width can be dragged from its right edge (double-click resets), and is remembered.
  const [sidebarWidth, setSidebarWidth] = useState(() => {
    try {
      const w = Number(localStorage.getItem("lampasai-course-outline-width"));
      return w >= SIDEBAR_MIN && w <= SIDEBAR_MAX ? w : SIDEBAR_DEFAULT;
    } catch {
      return SIDEBAR_DEFAULT;
    }
  });
  function startResize(e: React.PointerEvent<HTMLDivElement>) {
    e.preventDefault();
    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);
    const left = handle.parentElement!.getBoundingClientRect().left;
    let width = sidebarWidth;
    const move = (ev: PointerEvent) => {
      width = Math.min(SIDEBAR_MAX, Math.max(SIDEBAR_MIN, ev.clientX - left));
      setSidebarWidth(width);
    };
    const up = () => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", up);
      document.body.style.removeProperty("cursor");
      document.body.style.removeProperty("user-select");
      try {
        localStorage.setItem("lampasai-course-outline-width", String(Math.round(width)));
      } catch {
        // not remembered, still works
      }
    };
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", up);
  }
  function resetWidth() {
    setSidebarWidth(SIDEBAR_DEFAULT);
    try {
      localStorage.removeItem("lampasai-course-outline-width");
    } catch {
      // ignore
    }
  }
  function toggleSidebar() {
    setSidebar((open) => {
      try {
        localStorage.setItem("lampasai-course-outline", open ? "closed" : "open");
      } catch {
        // not remembered, still works
      }
      return !open;
    });
  }
  const [finished, setFinished] = useState(false);
  const [seen, setSeen] = useState<Set<string>>(new Set());
  const [quizResults, setQuizResults] = useState<QuizResults>({});
  // Whether we know where to open the course. The presentation page is only for a
  // first visit: until the account has answered, it isn't shown.
  const [settled, setSettled] = useState(false);
  // The account's quiz scores are in (or there is no account): only then is a step known to be locked.
  const [scoresIn, setScoresIn] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    setCourse(undefined);
    setSettled(false);
    setScoresIn(false);
    loadCourse(slug)
      .then((c) => {
        if (cancelled) return;
        // Scores in the same render as the course, so the progress gate never
        // sees a course without them (it would send the reader back to quiz 1).
        setQuizResults(c ? readQuizResults(c.slug) : {});
        setCourse(c);
      })
      .catch(() => !cancelled && setCourse(null));
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const steps = useMemo(() => (course ? flattenSteps(course) : []), [course]);
  // Progress gate: a chapter quiz not yet passed (2/3) locks everything after it,
  // up to the end of the course, presenting included: in class, a section is
  // presented, its quiz taken together, and that unlocks the next one. Once every
  // quiz is passed the whole course is open, so it can be presented end to end.
  const blockAt = useMemo(() => {
    const i = steps.findIndex(({ step }) => step.kind === "quiz" && !quizPassed(quizResults[step.id]));
    return i === -1 ? steps.length : i;
  }, [steps, quizResults]);
  const requested = params.get("etape");
  // The lab closes the course: open once every quiz is passed, or earlier when
  // the teacher gave it to one of the learner's classes.
  const [lab, setLab] = useState<Lab | null>(null);
  const [givenLabs, setGivenLabs] = useState<string[] | null>(null);
  useEffect(() => {
    let cancelled = false;
    setLab(null);
    const labSlug = labForCourse(slug);
    if (labSlug) void loadLab(labSlug).then((l) => !cancelled && setLab(l));
    return () => {
      cancelled = true;
    };
  }, [slug]);
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    myClasses(userId)
      .then((list) => !cancelled && setGivenLabs(list.flatMap((c) => c.lab_slugs)))
      .catch(() => !cancelled && setGivenLabs([]));
    return () => {
      cancelled = true;
    };
  }, [userId]);
  const labOpen = lab !== null && ((steps.length > 0 && blockAt >= steps.length) || Boolean(givenLabs?.includes(lab.slug)));
  const wantsLab = requested === LAB_STEP;
  const inLab = wantsLab && !finished;
  const index = Math.max(0, steps.findIndex((s) => s.step.id === requested));
  const current = steps[index];

  // No step in the URL (or the presentation page): resume where the reader stopped,
  // or start at the top. `landed` is the step this opened on.
  const landed = useRef<string | null>(null);
  const currentId = useRef<string | undefined>(undefined);
  currentId.current = current?.step.id;
  useEffect(() => {
    if (!course || steps.length === 0) return;
    setSeen(new Set(readProgress(course.slug)?.seen ?? []));
    if (requested === LAB_STEP || steps.findIndex((s) => s.step.id === requested) > 0) return;
    const target = resumeStep(steps, readProgress(course.slug)) ?? steps[0].step.id;
    landed.current = target;
    setParams({ etape: target }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course]);

  // Past the presentation page, signed out, or an account slow to answer: open with what this browser knows.
  useEffect(() => {
    if (!course || settled) return;
    if (index > 0) {
      setSettled(true);
      return;
    }
    if (resumeStep(steps, readProgress(course.slug))) return;
    if (authReady && !userId) {
      setSettled(true);
      return;
    }
    const timer = window.setTimeout(() => setSettled(true), 8000);
    return () => window.clearTimeout(timer);
  }, [course, steps, index, settled, authReady, userId]);

  // Signed in: merge the account's progress with this browser's, once per course.
  const synced = useRef<string | null>(null);
  useEffect(() => {
    if (!course || !user) return;
    const key = `${user.id}:${course.slug}`;
    if (synced.current === key) return;
    synced.current = key;
    void syncCourseProgress(user.id, course.slug)
      .then((merged) => {
        if (!merged) return;
        setSeen(new Set(merged.seen));
        setQuizResults(merged.quiz);
        // Go where the account left off, unless the reader asked for a step or has already moved.
        if (landed.current === null || currentId.current !== landed.current) return;
        const target =
          resumeStep(steps, { last: merged.remoteLast, seen: [] }) ?? resumeStep(steps, merged) ?? steps[0].step.id;
        if (target === landed.current) return;
        setParams({ etape: target }, { replace: true });
        return true;
      })
      .catch(() => {})
      // On the move: the step it goes to settles it, not this render (the page would show for a moment).
      .then((moving) => {
        setScoresIn(true);
        if (!moving) setSettled(true);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course, user]);

  useEffect(() => {
    if (!course || !current || wantsLab) return;
    // Looking at the presentation page isn't progress: it never becomes the place to resume.
    if (index > 0) {
      saveProgress(course.slug, current.step.id, steps[0].step.id);
      if (userId) schedulePush(userId, course.slug);
    }
    setSeen((prev) => (prev.has(current.step.id) ? prev : new Set(prev).add(current.step.id)));
    document.title = `${current.step.title} · ${course.title} | Lampas .ai`;
    stageRef.current?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  }, [course, current, index, steps, userId, wantsLab]);

  const go = useCallback(
    (i: number) => {
      if (i < 0) return;
      if (i > blockAt) {
        const quiz = steps[blockAt];
        setNotice(t.locked(quiz.step.nav && quiz.step.nav !== "Quiz" ? quiz.step.nav : quiz.step.title));
        setFinished(false);
        if (steps[blockAt].step.id !== params.get("etape")) setParams({ etape: quiz.step.id });
        return;
      }
      if (i >= steps.length) {
        setFinished(true);
        return;
      }
      setFinished(false);
      setOutlineOpen(false);
      setParams({ etape: steps[i].step.id });
    },
    [steps, setParams, blockAt, params, t]
  );

  const openLab = useCallback(() => {
    if (!labOpen) {
      go(steps.length);
      return;
    }
    setFinished(false);
    setOutlineOpen(false);
    setParams({ etape: LAB_STEP });
  }, [labOpen, go, steps.length, setParams]);
  const goNext = useCallback(() => {
    if (inLab) return;
    if (finished) openLab();
    else go(index + 1);
  }, [inLab, finished, openLab, go, index]);
  const goPrev = useCallback(() => {
    if (finished) go(steps.length - 1);
    else if (inLab) go(Math.min(blockAt, steps.length));
    else go(index - 1);
  }, [finished, inLab, go, steps.length, blockAt, index]);

  useEffect(() => {
    if (!inLab || !lab || !course) return;
    document.title = `${lab.title} | Lampas .ai`;
    window.scrollTo({ top: 0 });
  }, [inLab, lab, course]);
  // A link to a lab still locked lands on the quiz to pass.
  useEffect(() => {
    if (!course || !inLab || !lab || labOpen || !userId || givenLabs === null || synced.current === null) return;
    go(steps.length);
  }, [course, inLab, lab, labOpen, userId, givenLabs, go, steps.length]);

  // A notice about a locked step fades after a few seconds.
  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(null), 4500);
    return () => window.clearTimeout(timer);
  }, [notice]);

  // A link (or the resume) straight to a locked step lands on the quiz to pass.
  useEffect(() => {
    if (!course || steps.length === 0 || index <= blockAt || blockAt >= steps.length) return;
    if (!scoresIn && !(authReady && !userId)) return;
    setParams({ etape: steps[blockAt].step.id }, { replace: true });
  }, [course, steps, index, blockAt, setParams, scoresIn, authReady, userId]);

  const onQuizComplete = useCallback(
    (quizId: string, score: number, total: number) => {
      if (!course) return;
      setQuizResults(saveQuizResult(course.slug, quizId, score, total));
      if (user) schedulePush(user.id, course.slug);
    },
    [course, user]
  );

  // Presentation mode: outline hidden, content enlarged, and the whole page in
  // fullscreen when the browser allows it (it still works without, e.g. on iOS).
  // Fullscreen goes on the page itself, not on a block of it, so the window keeps
  // scrolling normally and the sticky header and floating control stay in place.
  const togglePresent = useCallback(() => {
    setPresenting((on) => {
      if (on) {
        if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
        return false;
      }
      document.documentElement.requestFullscreen?.().catch(() => {});
      return true;
    });
  }, []);

  // While presenting, the top bar stays folded (only the progress bar shows):
  // a round close button in the top-right corner ends the presentation. The
  // cursor fades after a few seconds still, and comes back when the mouse moves.
  const barHidden = presenting;
  const [cursorHidden, setCursorHidden] = useState(false);
  useEffect(() => {
    if (!presenting) {
      setCursorHidden(false);
      return;
    }
    let timer = 0;
    const onMove = () => {
      setCursorHidden(false);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => setCursorHidden(true), CURSOR_HIDE_MS);
    };
    onMove();
    window.addEventListener("mousemove", onMove);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener("mousemove", onMove);
    };
  }, [presenting]);

  // Presenting: a click on the right third of the slide goes forward, on the
  // left third back, as in a slideshow. Clicks on anything interactive (buttons,
  // links, inputs, exercises, quiz answers) or a text selection are left alone.
  function onStageClick(e: React.MouseEvent<HTMLElement>) {
    if (!presenting) return;
    const target = e.target as HTMLElement;
    if (target.closest("button, a, input, textarea, select, label, summary, [role='button'], [data-no-zone]")) return;
    if (window.getSelection()?.toString()) return;
    const x = e.clientX / window.innerWidth;
    if (x > 2 / 3) goNext();
    else if (x < 1 / 3) goPrev();
  }

  useEffect(() => {
    // Leaving fullscreen with Esc ends the presentation too.
    const onFs = () => {
      if (!document.fullscreenElement) setPresenting(false);
    };
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const target = e.target as HTMLElement | null;
      if (target && (target.closest("input, textarea, select") || target.isContentEditable)) return;
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowRight" || e.key === "PageDown" || (e.key === " " && !inLab && !target?.closest("button"))) {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowLeft" || e.key === "PageUp") {
        e.preventDefault();
        goPrev();
      } else if (e.key === "f" || e.key === "F") {
        togglePresent();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goNext, goPrev, inLab, togglePresent]);

  // Parts of a long course: the outline unfolds the one being read, and the
  // position and progress bar count within it.
  const parts = useMemo(
    () =>
      (course?.parts ?? []).map((part, n) => {
        const own = steps.flatMap((s, i) => (s.chapter.part === part.id ? [i] : []));
        return { ...part, n: n + 1, first: own[0], last: own[own.length - 1], chapters: (course?.chapters ?? []).filter((c) => c.part === part.id) };
      }),
    [course, steps]
  );
  const part = parts.length ? (finished || inLab ? parts[parts.length - 1] : parts.find((p) => index >= p.first && index <= p.last)) : undefined;
  const partId = part?.id;
  const [openParts, setOpenParts] = useState<string[]>([]);
  useEffect(() => setOpenParts(partId ? [partId] : []), [partId]);

  if (course === undefined || (course && current && index === 0 && !inLab && !settled)) return <p className="px-6 py-24 text-center text-muted">{t.loading}</p>;
  if (course === null || !current)
    return (
      <div className="px-6 py-24 text-center">
        <p className="text-muted">{t.notFound}</p>
        <Link to={`${localePath("/formations", lang)}?onglet=cours`} className="mt-4 inline-block text-teal-dark underline">
          {t.back}
        </Link>
      </div>
    );

  const from = part?.first ?? 0;
  const count = (part ? part.last + 1 : steps.length) - from;
  const position = finished || inLab ? count : index - from + 1;
  const withLab = lab && (!part || part.n === parts.length) ? 1 : 0;
  const progress = Math.round((position / count) * 100);
  const step = current.step;
  const isCover = !inLab && step.kind !== "quiz" && step.layout === "cover";
  const needsAccount = authReady && !user && !isCover && !finished;
  // The course's home page: only its card is in focus. The outline, the first
  // slide and the controls wait behind it, blurred, until the course starts.
  const welcome = isCover && index === 0 && !finished;
  const partCover = isCover && index > 0 ? part : undefined;
  const partDone = (p: { last: number }) => blockAt > p.last;
  const totalChapters = partCover?.chapters.length ?? course.chapters.length;

  const chapterList = (chapters: Course["chapters"]) =>
      chapters.map((chapter) => (
        <div key={chapter.id}>
          <p className="truncate font-display text-sm font-semibold text-ink" title={chapter.title}>{chapter.title}</p>
          <ul className="mt-2 flex flex-col">
            {chapter.steps.map((s) => {
              const i = steps.findIndex((x) => x.step.id === s.id);
              const active = i === index && !finished && !inLab;
              const locked = i > blockAt;
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    onClick={() => go(i)}
                    title={s.title}
                    aria-disabled={locked}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[0.83rem] leading-snug transition ${
                      active
                        ? "bg-teal/10 font-medium text-teal-dark"
                        : locked
                          ? "cursor-default text-ink/40"
                          : "text-ink/75 hover:bg-black/[0.04] hover:text-ink"
                    }`}
                  >
                    {locked ? (
                      <span className="flex h-4 w-4 shrink-0 items-center justify-center text-ink/35" aria-hidden="true">
                        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2">
                          <rect x="5" y="11" width="14" height="9" rx="2" />
                          <path d="M8 11V8a4 4 0 0 1 8 0v3" />
                        </svg>
                      </span>
                    ) : (
                      <span
                        className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border text-[9px] ${
                          s.kind === "quiz" && quizPassed(quizResults[s.id])
                            ? "border-green bg-green text-white"
                            : seen.has(s.id)
                              ? "border-teal bg-teal text-white"
                              : "border-black/20"
                        }`}
                        aria-hidden="true"
                      >
                        {seen.has(s.id) || quizPassed(quizResults[s.id]) ? "✓" : ""}
                      </span>
                    )}
                    <span className="min-w-0 flex-1 truncate">{s.nav ?? s.title}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ));

  const outline = (
    <nav aria-label={t.outline} className="flex flex-col gap-5 p-5">
      {parts.length === 0
        ? chapterList(course.chapters)
        : parts.map((p) => {
            const open = openParts.includes(p.id);
            return (
              <div key={p.id} className="border-b border-black/[0.07] pb-5">
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenParts(open ? openParts.filter((x) => x !== p.id) : [...openParts, p.id])}
                  className="group flex w-full items-start gap-2 text-left"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block text-xs font-semibold text-teal-dark">
                      {t.part} {p.n}
                      {partDone(p) && <span className="ml-2 font-medium text-green-ink">{t.partDone}</span>}
                    </span>
                    <span className="mt-0.5 block font-display text-[0.95rem] font-semibold leading-snug text-ink">{p.title}</span>
                  </span>
                  <svg viewBox="0 0 24 24" className={`mt-1 h-4 w-4 shrink-0 text-muted transition group-hover:text-ink ${open ? "rotate-180" : ""}`} fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="m6 9.5 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </button>
                {open && <div className="mt-4 flex flex-col gap-5">{chapterList(p.chapters)}</div>}
              </div>
            );
          })}
      {lab && (
        <button
          type="button"
          onClick={openLab}
          aria-disabled={!labOpen}
          className={`rounded-xl border px-3.5 py-3 text-left font-display text-sm font-semibold transition ${
            inLab ? "border-teal bg-teal/10 text-teal-dark" : labOpen ? "border-teal/40 text-teal-dark hover:bg-teal/10" : "cursor-default border-black/10 text-ink/40"
          }`}
        >
          {t.lab}
        </button>
      )}
    </nav>
  );

  // Floating control, bottom right: previous, position, next.
  const control = (
    <div className="fixed right-4 bottom-4 z-30 flex items-center gap-1 rounded-full border border-black/[0.08] bg-white/90 p-1 shadow-lg backdrop-blur-md sm:right-6 sm:bottom-6">
      <button
        type="button"
        onClick={goPrev}
        disabled={index === 0 && !finished && !inLab}
        aria-label={t.prev}
        className="flex h-9 w-9 items-center justify-center rounded-full text-ink transition hover:bg-black/[0.06] disabled:opacity-30"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
          <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <span className="min-w-[4.2rem] text-center font-mono text-xs text-muted tabular-nums">
        {position + (inLab ? 1 : 0)} / {count + withLab}
      </span>
      <button
        type="button"
        onClick={goNext}
        disabled={inLab || (finished && !lab)}
        aria-label={t.next}
        className="brand-gradient flex h-9 w-9 items-center justify-center rounded-full text-white transition hover:opacity-90 disabled:opacity-30"
      >
        <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
          <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  );

  return (
    <div className={`course-page flex min-h-screen flex-col ${cursorHidden ? "cursor-none" : ""}`}>
      {/* Top bar */}
      <header
        className={`sticky top-0 z-30 backdrop-blur-md transition-colors duration-300 ${
          barHidden ? "bg-transparent" : "border-b border-black/[0.06] bg-white/85"
        }`}
      >
        <div
          aria-hidden={barHidden}
          className={`flex items-center gap-3 overflow-hidden px-4 transition-[height,opacity] duration-300 sm:px-6 ${
            barHidden ? "pointer-events-none h-0 opacity-0" : "h-14 opacity-100"
          }`}
        >
          {!presenting && !welcome && (
            <button
              type="button"
              onClick={toggleSidebar}
              aria-label={sidebar ? t.hideOutline : t.showOutline}
              title={sidebar ? t.hideOutline : t.showOutline}
              aria-pressed={sidebar}
              className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg text-muted transition hover:bg-black/[0.05] hover:text-ink lg:flex"
            >
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <rect x="3.5" y="4.5" width="17" height="15" rx="2.5" />
                <path d="M9.5 4.5v15" />
              </svg>
            </button>
          )}
          <Link to={`${localePath("/formations", lang)}?onglet=cours`} className="flex shrink-0 items-center gap-2 text-sm text-muted transition hover:text-ink">
            {/* Round white badge, as in the admin header, so the mark reads on both themes. */}
            {/* The drawing only fills part of the image: the image is drawn larger than the
                badge (overflow hidden) so the mark itself reads at this size. */}
            <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#ffffff] shadow-sm ring-1 ring-black/[0.06]">
              <img src={lampasLogo} alt="" className="h-[2.35rem] w-[2.35rem] max-w-none object-contain" />
            </span>
            <span className="hidden font-display text-[0.95rem] font-semibold text-ink sm:inline">
              Lampas <span className="brand-gradient-text">.ai</span>
            </span>
          </Link>
          <span className="hidden h-5 w-px bg-black/10 sm:block" />
          <p className="min-w-0 flex-1 truncate text-sm">
            <span className="font-display font-semibold text-ink">{course.title}</span>
            {!welcome && <span className="hidden text-muted md:inline"> · {part && `${t.part} ${part.n} · `}{inLab ? t.lab : current.chapter.title}</span>}
          </p>
          {!welcome && (
            <button
              type="button"
              onClick={() => setOutlineOpen((o) => !o)}
              className="rounded-full border border-black/10 px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-black/[0.04] lg:hidden"
            >
              {t.outline}
            </button>
          )}
          <ThemeSwitch lang={lang} />
          {!welcome && (
            <button
              type="button"
              onClick={togglePresent}
              className="hidden rounded-full border border-black/10 px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-black/[0.04] sm:block"
            >
              {presenting ? t.exitPresent : t.present}
            </button>
          )}
        </div>
        <div className="h-0.5 bg-black/[0.05]">
          <div className="brand-gradient h-full transition-[width] duration-300" style={{ width: welcome ? 0 : `${progress}%` }} />
        </div>
      </header>

      {presenting && (
        <div className="fixed top-4 right-4 z-40 flex items-center gap-2 sm:top-5 sm:right-6">
          <span className="rounded-full bg-white/90 p-1 shadow-lg backdrop-blur-md">
            <ThemeSwitch lang={lang} />
          </span>
          <button
            type="button"
            onClick={togglePresent}
            aria-label={t.exitPresent}
            title={t.exitPresent}
            className="flex h-10 w-10 items-center justify-center rounded-full border border-black/[0.08] bg-white/90 text-ink shadow-lg backdrop-blur-md transition hover:bg-white hover:text-teal-dark"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.4" aria-hidden="true">
              <path d="M6 6l12 12M18 6 6 18" strokeLinecap="round" />
            </svg>
          </button>
        </div>
      )}

      {welcome && !presenting && (
        <div aria-hidden="true" inert className="pointer-events-none fixed inset-x-0 top-[59px] bottom-0 flex overflow-hidden opacity-70 blur-[7px] select-none">
          <div style={{ width: sidebarWidth }} className="hidden shrink-0 border-r border-black/[0.06] lg:block">{outline}</div>
          <div className="mx-auto w-full max-w-4xl px-4 pt-10 sm:px-8">
            {steps[1] && (
              <>
                <p className="text-sm font-medium text-teal-dark">{steps[1].chapter.title}</p>
                <p className="mt-2 font-display text-2xl font-semibold leading-tight text-ink sm:text-[2rem]">{steps[1].step.title}</p>
                <div className="mt-7 flex flex-col gap-6">
                  {steps[1].step.kind !== "quiz" && steps[1].step.blocks.map((block, i) => <SlideBlock key={i} block={block} />)}
                </div>
              </>
            )}
          </div>
          {control}
        </div>
      )}

      <div className="relative flex flex-1">
        {/* Outline: sidebar on large screens (hidden while presenting), drawer elsewhere */}
        {!presenting && !welcome && sidebar && (
          <aside
            style={{ width: sidebarWidth }}
            className="sticky top-[59px] hidden h-[calc(100vh-59px)] shrink-0 border-r border-black/[0.06] lg:block"
          >
            <div className="course-scroll h-full overflow-y-auto">{outline}</div>
            <div
              role="separator"
              aria-orientation="vertical"
              aria-label={t.resize}
              title={t.resize}
              onPointerDown={startResize}
              onDoubleClick={resetWidth}
              className="group absolute top-0 -right-1.5 z-10 h-full w-3 cursor-col-resize"
            >
              <span className="mx-auto block h-full w-0.5 rounded-full bg-transparent transition group-hover:bg-teal/50 group-active:bg-teal" />
            </div>
          </aside>
        )}
        {outlineOpen && (
          <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true">
            <button type="button" aria-label="Fermer" className="absolute inset-0 bg-black/30" onClick={() => setOutlineOpen(false)} />
            <div className="course-scroll absolute inset-y-0 right-0 w-[85%] max-w-sm overflow-y-auto bg-white shadow-xl">{outline}</div>
          </div>
        )}

        <main ref={stageRef} onClick={onStageClick} className="flex min-w-0 flex-1 flex-col">
          {/* Header = 56px bar + 1px border + 2px progress = 59px. Centred in the space left by the header: short steps sit in the middle of the
              screen, long ones scroll. Bottom padding keeps clear of the floating control. */}
          <div
            className={`mx-auto flex min-h-[calc(100dvh-59px)] w-full flex-col justify-center px-4 pt-8 sm:px-8 sm:pt-10 ${isCover && !finished ? "pb-24" : "pb-28"} ${
              presenting ? "max-w-6xl" : isCover && !finished ? "max-w-5xl" : "max-w-4xl"
            }`}
          >
            <div className={presenting ? "[zoom:1.15]" : undefined}>
            {finished ? (
              <CourseResult
                course={course}
                results={quizResults}
                lang={lang}
                backHref={`${localePath("/formations", lang)}?onglet=cours`}
                onRestart={() => go(0)}
                onLab={lab ? openLab : undefined}
                onChapter={(c) => go(steps.findIndex((x) => x.chapterIndex === c))}
                onQuiz={(id) => go(steps.findIndex((x) => x.step.id === id))}
              />
            ) : isCover ? (
              // Course home: who/what on the left with the start button, what you'll learn on the
              // right, compact enough to fit a laptop screen without scrolling.
              <section className={`grid gap-8 rounded-3xl border border-black/[0.06] bg-white px-6 py-12 sm:px-14 sm:py-16 lg:grid-cols-[1.25fr_1fr] lg:items-center lg:gap-12 ${welcome ? "shadow-2xl" : "shadow-sm"}`}>
                <div>
                  <p className="text-sm font-medium text-teal-dark">{partCover ? `${course.title} · ${t.part} ${partCover.n}` : course.title}</p>
                  {partCover && partCover.n > 1 && (
                    <p className="mt-3 w-fit rounded-full bg-green/12 px-3 py-1 text-xs font-semibold text-green-ink">{t.partPassed(partCover.n - 1)}</p>
                  )}
                  <h1 className="mt-3 font-display text-3xl font-semibold leading-tight text-ink sm:text-[2.3rem]">{step.title}</h1>
                  <div className="mt-4 flex flex-col gap-4">
                    {step.blocks
                      .filter((block) => !("ul" in block))
                      .map((block, i) => (
                        <SlideBlock key={i} block={block} />
                      ))}
                  </div>
                  <div className="mt-5 flex flex-wrap gap-2 text-xs">
                    <span className="rounded-full bg-teal/10 px-3 py-1 font-medium text-teal-dark">
                      {t.level} : {course.level}
                    </span>
                    <span className="rounded-full bg-teal/10 px-3 py-1 font-medium text-teal-dark">
                      {t.duration} : {partCover?.duration ?? course.duration}
                    </span>
                    <span className="rounded-full bg-teal/10 px-3 py-1 font-medium text-teal-dark">
                      {totalChapters} {t.chapters}
                    </span>
                  </div>
                  <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
                    <button
                      type="button"
                      onClick={() => (user ? go(index + 1) : openAuthModal())}
                      className="brand-gradient rounded-full px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90"
                    >
                      {partCover ? t.startPart(partCover.n) : t.start}
                    </button>
                    {authReady && !user && <p className="text-sm text-muted">{t.freeWithAccount}</p>}
                  </div>
                </div>
                {parts.length > 0 && !partCover ? (
                  <div>
                    <p className="font-display text-base font-semibold text-ink">{t.partsTitle}</p>
                    <ol className="mt-3.5 flex flex-col gap-3">
                      {parts.map((p) => {
                        const locked = p.first > blockAt;
                        return (
                          <li key={p.id}>
                            <button
                              type="button"
                              disabled={locked}
                              onClick={() => (user ? go(p.n === 1 ? index + 1 : p.first) : openAuthModal())}
                              className={`flex w-full gap-4 rounded-2xl border border-black/[0.07] bg-white/80 p-5 text-left shadow-sm transition ${locked ? "cursor-default" : "hover:border-teal/50"}`}
                            >
                              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-base font-semibold ${locked ? "bg-black/[0.06] text-ink/70" : "brand-gradient text-white"}`}>{p.n}</span>
                              <span className="min-w-0">
                                <span className="block font-display text-[1.05rem] font-semibold leading-snug text-ink">{p.title}</span>
                                <span className="mt-1.5 block text-[0.93rem] leading-relaxed text-ink/80">{p.text}</span>
                                {(locked || partDone(p)) && (
                                  <span className={`mt-2 block text-xs font-medium ${locked ? "text-muted" : "text-green-ink"}`}>{locked ? t.partLocked : t.partDone}</span>
                                )}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                ) : step.blocks.some((block) => "ul" in block) && (
                  <div className="rounded-2xl border border-black/[0.07] bg-white/80 p-5 shadow-sm sm:p-6">
                    <p className="font-display text-base font-semibold text-ink">{t.learn}</p>
                    <ul className="mt-3.5 flex flex-col gap-3">
                      {step.blocks.flatMap((block) => ("ul" in block ? block.ul : [])).map((item, i) => (
                        <li key={i} className="flex gap-3 text-[0.95rem] leading-snug text-ink/85">
                          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal/12 text-teal-dark">
                            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true">
                              <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </span>
                          <span><Rich text={item} /></span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </section>
            ) : needsAccount ? (
              <section className="mx-auto grid max-w-3xl gap-8 rounded-3xl border border-black/[0.06] bg-white px-6 py-10 shadow-sm sm:px-10 md:grid-cols-[1fr_1.1fr] md:items-center">
                <div>
                  <p className="text-sm font-medium text-teal-dark">{course.title}</p>
                  <h1 className="mt-2 font-display text-2xl font-semibold leading-tight text-ink">{t.accountTitle}</h1>
                  <p className="mt-3 leading-relaxed text-ink/80">{t.accountText}</p>
                </div>
                <AuthPanel subtitle={t.accountPanel} />
              </section>
            ) : inLab ? (
              lab && <LabBlock lab={lab} userId={userId} lang={lang} />
            ) : (
              <section key={step.id} className="course-step-in animate-[course-step-in_.25s_ease-out]">
                {step.kind !== "quiz" && <p className="text-sm font-medium text-teal-dark">{current.chapter.title}</p>}
                <h1 className="mt-2 font-display text-2xl font-semibold leading-tight text-ink sm:text-[2rem]">{step.title}</h1>
                <div className="mt-7 flex flex-col gap-6">
                  {step.kind === "quiz" ? (
                    <QuizBlock
                      key={step.id}
                      questions={step.questions}
                      lang={lang}
                      previous={quizResults[step.id]}
                      onComplete={(score, total) => onQuizComplete(step.id, score, total)}
                      onContinue={() => go(index + 1)}
                    />
                  ) : (
                    step.blocks.map((block, i) => <SlideBlock key={i} block={block} />)
                  )}
                </div>
              </section>
            )}
            </div>
          </div>

          {notice && (
            <div role="status" className="fixed right-4 bottom-20 z-30 max-w-xs rounded-2xl border border-amber-500/30 bg-white px-4 py-3 text-sm text-ink shadow-lg sm:right-6 sm:bottom-24">
              <span className="font-semibold text-amber-ink">{lang === "fr" ? "Pas si vite." : "Not so fast."} </span>
              {notice}
            </div>
          )}
          {!welcome && control}
        </main>
      </div>
    </div>
  );
}

