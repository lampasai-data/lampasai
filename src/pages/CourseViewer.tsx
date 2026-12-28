import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useLanguage } from "../i18n";
import { localePath } from "../lib/localePath";
import {
  flattenSteps,
  courseOutline,
  loadCourse,
  quizPassed,
  readProgress,
  readQuizResults,
  resumeInPart,
  resumeStep,
  saveProgress,
  saveQuizResult,
  type Course, type CoursePart,
  type QuizResults,
} from "../lib/courses";
import { Chevron } from "../components/course/Arrows";
import { Rich, SlideBlock } from "../components/course/SlideBlocks";
import QuizBlock from "../components/course/QuizBlock";
import CoverIcon from "../components/course/CoverIcon";
import PresentButton, { type PresentMode } from "../components/course/PresentButton";
import StepBlocks from "../components/course/StepBlocks";
import { COURSE_LOGOS } from "../components/course/logos";
import LabBlock from "../components/course/LabBlock";
import { drawingWords } from "../lib/words/words";
import { LAB_STEP, labForCourse, labOutline, loadLab, reloadLab, type Lab } from "../lib/labs";
import { myClasses, type JoinedClass } from "../lib/classes";
import CourseResult from "../components/course/CourseResult";
import lampasLogo from "../assets/lampas-badge.webp";
import BackLink from "../components/BackLink";
import ThemeSwitch from "../components/ThemeSwitch";
import LangSwitch from "../components/LangSwitch";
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
    start: "Commencer la formation",
    resume: "Reprendre la formation",
    allCourses: "Toutes les formations",
    learn: "Au programme",
    part: "Partie",
    colon: " : ",
    partsTitle: "Au programme",
    labLocked: "S'active quand la partie 2 est validée",
    partDone: "Validée",
    partLocked: "S'active quand la partie 1 est validée",
    startPart: (n: number) => `Commencer la partie ${n}`,
    resumePart: (n: number) => `Reprendre la partie ${n}`,
    partPassed: (n: number) => `Partie ${n} validée`,
    lab: "Pratico-pratique",
    exitPresent: "Quitter la présentation",
    loading: "Chargement de la formation…",
    notFound: "Cette formation n'existe pas.",
    failed: "La formation n'a pas pu se charger. Connexion à contrôler, puis nouvel essai.",
    retry: "Réessayer",
    level: "Niveau",
    duration: "Durée",
    chapters: "notions",
    locked: "Valide d’abord ce quiz pour continuer.",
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
    resume: "Resume the course",
    allCourses: "All courses",
    learn: "What you'll learn",
    part: "Part",
    colon: ": ",
    partsTitle: "What you'll learn",
    labLocked: "Unlocks once part 2 is passed",
    partDone: "Passed",
    partLocked: "Unlocks once part 1 is passed",
    startPart: (n: number) => `Start part ${n}`,
    resumePart: (n: number) => `Resume part ${n}`,
    partPassed: (n: number) => `Part ${n} passed`,
    lab: "Hands-on lab",
    exitPresent: "Leave the presentation",
    loading: "Loading the course…",
    notFound: "This course doesn't exist.",
    failed: "The course could not be loaded. Check the connection, then try again.",
    retry: "Try again",
    level: "Level",
    duration: "Duration",
    chapters: "topics",
    locked: "Pass this quiz first to move on.",
  },
};

const CURSOR_HIDE_MS = 2500;
const SIDEBAR_MIN = 200;
const SIDEBAR_MAX = 440;
const SIDEBAR_DEFAULT = 272;

// Lucide "square-pen".
const LabIcon = () => (
  <svg viewBox="0 0 24 24" className="h-[1.15rem] w-[1.15rem]" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M12 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.375 2.625a1 1 0 0 1 3 3l-9.013 9.014a2 2 0 0 1-.853.505l-2.873.84a.5.5 0 0 1-.62-.62l.84-2.873a2 2 0 0 1 .506-.852z" />
  </svg>
);

const PRESENT_KEY = "lampasai-present-mode";
const hours = (duration?: string) => parseInt(duration ?? "0", 10) || 0;
/** A part with its lab: "10 h" + "3 h" = "13 h". */
const withPractice = (p: CoursePart) => `${hours(p.duration) + hours(p.practice?.duration)} h`;
// "16 h" counts the lab: without it, its own hours come off.
const withoutPractice = (course: Course) => {
  const off = (course.parts ?? []).reduce((sum, p) => sum + hours(p.practice?.duration), 0);
  return course.duration.replace(/\d+/, (h) => String(Number(h) - off));
};

export default function CourseViewer() {
  const { slug = "" } = useParams();
  const { lang } = useLanguage();
  const t = T[lang];
  const [course, setCourse] = useState<Course | null | undefined>(undefined);
  /** The lessons couldn't be read; `attempt` counts the tries asked by the reader. */
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  // Courses need an account. Signed out, whatever step the link asks for, only
  // the presentation page shows; starting the course opens the sign-in window.
  // The step stays in the URL and opens once signed in. Progress then follows
  // the account.
  const { user, isAdmin, profileReady, ready: authReady, openAuthModal, closeAuthModal } = useAuth();
  const userId = user?.id;
  const guest = authReady && !user;
  const [params, setParams] = useSearchParams();
  const [outlineOpen, setOutlineOpen] = useState(false);
  const [presenting, setPresenting] = useState(false);
  // How a page too tall for the screen is presented; the last choice is kept.
  const [presentMode, setPresentMode] = useState<PresentMode>(() => {
    try {
      return localStorage.getItem(PRESENT_KEY) === "split" ? "split" : "scroll";
    } catch {
      return "scroll";
    }
  });
  /** Presenting without scrolling: the slide of the page on screen, and how many it has. */
  const [slideAt, setSlideAt] = useState<{ step: string; n: number }>({ step: "", n: 0 });
  const [slides, setSlides] = useState(1);
  /** Coming back from the next page: open on the last slide. */
  const fromTheEnd = useRef(false);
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
  /** The course on screen, whatever its language. */
  const loaded = useRef<string | null>(null);

  // Signed out, only the outline and the presentation page exist: the lessons
  // are read from the database once there is an account.
  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;
    setFailed(false);
    // Only the language or the sign-in changed: same steps, so the reader stays where they are.
    const swap = loaded.current === slug;
    if (!swap) {
      loaded.current = null;
      setCourse(undefined);
      setSettled(false);
      setScoresIn(false);
    }
    Promise.all([userId ? loadCourse(slug, lang) : courseOutline(slug, lang), drawingWords(lang)])
      .then(([c, applyWords]) => {
        if (cancelled) return;
        applyWords();
        if (swap) return setCourse(c);
        loaded.current = slug;
        // Scores in the same render as the course, so the progress gate never
        // sees a course without them (it would send the reader back to quiz 1).
        setQuizResults(c ? readQuizResults(c.slug) : {});
        setCourse(c);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [slug, lang, authReady, userId, attempt]);

  const steps = useMemo(() => (course ? flattenSteps(course) : []), [course]);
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
  // Progress gate: a chapter quiz not yet passed (2/3) locks everything after it,
  // up to the end of the course, presenting included: in class, a section is
  // presented, its quiz taken together, and that unlocks the next one. Once every
  // quiz is passed the whole course is open, so it can be presented end to end.
  // Signed out, scores left in this browser unlock and validate nothing.
  const blockAt = useMemo(() => {
    const i = steps.findIndex(({ step }) => step.kind === "quiz" && (guest || !quizPassed(quizResults[step.id])));
    return i === -1 ? steps.length : i;
  }, [steps, quizResults, guest]);
  const requested = params.get("etape");
  // The lab closes the course: open once every quiz is passed, or earlier when
  // the teacher gave it to one of the learner's classes.
  const [loadedLab, setLab] = useState<Lab | null>(null);
  const [classes, setClasses] = useState<JoinedClass[] | null>(null);
  useEffect(() => {
    if (!authReady) return;
    let cancelled = false;
    setLab(null);
    const labSlug = labForCourse(slug);
    if (labSlug)
      (userId ? loadLab(labSlug, lang) : labOutline(labSlug, lang))
        .then((l) => !cancelled && setLab(l))
        .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [slug, lang, authReady, userId, attempt]);
  useEffect(() => {
    if (!userId) return;
    let cancelled = false;
    myClasses(userId)
      .then((list) => !cancelled && setClasses(list))
      .catch(() => !cancelled && setClasses([]));
    return () => {
      cancelled = true;
    };
  }, [userId]);
  // Taken in a class that was not given the lab: nothing says that it exists,
  // so a class short of time misses nothing. Held too until the classes are known.
  const classesKnown = classes !== null;
  const labSlug = labForCourse(slug);
  const labHeld =
    Boolean(userId) && !isAdmin && (classes === null || (labSlug !== null && classes.some((c) => c.course_slugs.includes(slug)) && !classes.some((c) => c.lab_slugs.includes(labSlug))));
  const lab = labHeld ? null : loadedLab;
  // Always open for the admin, who runs the session and shows or hides its solutions.
  const labOpen = lab !== null && (isAdmin || (steps.length > 0 && blockAt >= steps.length) || Boolean(classes?.some((c) => c.lab_slugs.includes(lab.slug))));
  const wantsLab = requested === LAB_STEP;
  const inLab = wantsLab && !finished && !guest;
  const index = guest ? 0 : Math.max(0, steps.findIndex((s) => s.step.id === requested));
  const current = steps[index];

  // No step in the URL (or the presentation page): resume where the reader stopped,
  // or start at the top. `landed` is the step this opened on.
  const landed = useRef<string | null>(null);
  const opened = useRef<string | null>(null);
  const currentId = useRef<string | undefined>(undefined);
  currentId.current = current?.step.id;
  useEffect(() => {
    if (!course || steps.length === 0 || opened.current === course.slug) return;
    opened.current = course.slug;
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
    if (index > 0 || guest) {
      setSettled(true);
      return;
    }
    if (resumeStep(steps, readProgress(course.slug))) return;
    const timer = window.setTimeout(() => setSettled(true), 8000);
    return () => window.clearTimeout(timer);
  }, [course, steps, index, settled, guest]);

  // Leaving the course closes the sign-in window opened from it.
  useEffect(() => {
    if (!course || !guest) return;
    return closeAuthModal;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [course, guest]);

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
    // Nor is the page of a part already begun.
    const begun = parts.find((p) => p.first === index && current.step.kind !== "quiz" && current.step.layout === "cover");
    if (index > 0 && !(begun && resumeInPart(steps, begun, readProgress(course.slug)))) {
      saveProgress(course.slug, current.step.id, steps[0].step.id);
      if (userId) schedulePush(userId, course.slug);
    }
    setSeen((prev) => (prev.has(current.step.id) ? prev : new Set(prev).add(current.step.id)));
    document.title = `${current.step.title} - ${course.title} | Lampas .ai`;
    stageRef.current?.scrollTo({ top: 0 });
    window.scrollTo({ top: 0 });
  }, [course, current, index, steps, parts, userId, wantsLab]);

  const go = useCallback(
    (i: number) => {
      if (i < 0) return;
      if (guest) {
        if (i <= 0) return;
        // Signed in, the course starts right there (or where the account left off).
        if (requested !== LAB_STEP && steps.findIndex((s) => s.step.id === requested) <= 0) {
          landed.current = steps[i].step.id;
          setParams({ etape: steps[i].step.id }, { replace: true });
        }
        openAuthModal();
        return;
      }
      if (i > blockAt) {
        const quiz = steps[blockAt];
        setNotice(t.locked);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [steps, setParams, blockAt, params, requested, t, guest]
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
  const split = presenting && presentMode === "split";
  const slide = slideAt.step === current?.step.id ? slideAt.n : 0;
  const stepId = current?.step.id ?? "";
  const onSlides = useCallback(
    (count: number) => {
      setSlides(count);
      if (fromTheEnd.current) setSlideAt({ step: stepId, n: count - 1 });
      fromTheEnd.current = false;
    },
    [stepId]
  );
  // A page without slides (quiz, presentation page) forgets where the reader came from.
  useEffect(() => {
    fromTheEnd.current = false;
    const plain = current?.step.kind !== "quiz" && current?.step.layout !== "cover";
    if (!plain) setSlides(1);
  }, [current]);
  const inSlides = split && !inLab && !finished;
  const goNext = useCallback(() => {
    if (inLab) return;
    if (inSlides && slide < slides - 1) {
      setSlideAt({ step: stepId, n: slide + 1 });
      window.scrollTo({ top: 0 });
      return;
    }
    if (finished) openLab();
    else go(index + 1);
  }, [inLab, finished, openLab, go, index, inSlides, slide, slides, stepId]);
  const goPrev = useCallback(() => {
    if (inSlides && slide > 0) {
      setSlideAt({ step: stepId, n: slide - 1 });
      window.scrollTo({ top: 0 });
      return;
    }
    if (index > 0) fromTheEnd.current = inSlides;
    if (finished) go(steps.length - 1);
    else if (inLab) go(Math.min(blockAt, steps.length));
    else go(index - 1);
  }, [finished, inLab, go, steps.length, blockAt, index, inSlides, slide, stepId]);

  useEffect(() => {
    if (!inLab || !lab || !course) return;
    document.title = `${lab.title} | Lampas .ai`;
    window.scrollTo({ top: 0 });
  }, [inLab, lab, course]);
  const refreshLab = useCallback(() => {
    const labSlug = labForCourse(slug);
    if (labSlug) reloadLab(labSlug, lang).then((l) => l && setLab(l)).catch(() => undefined);
  }, [slug, lang]);
  // A link to a lab still locked lands on the quiz to pass.
  useEffect(() => {
    if (!course || !inLab || !loadedLab || labOpen || !userId || !profileReady || !classesKnown || synced.current === null) return;
    go(steps.length);
  }, [course, inLab, loadedLab, labOpen, userId, profileReady, classesKnown, go, steps.length]);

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

  const startPresent = useCallback(
    (mode: PresentMode) => {
      setPresentMode(mode);
      try {
        localStorage.setItem(PRESENT_KEY, mode);
      } catch {
        /* private mode: chosen again next time */
      }
      togglePresent();
    },
    [togglePresent]
  );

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

  const part = parts.length ? (finished || inLab ? parts[parts.length - 1] : parts.find((p) => index >= p.first && index <= p.last)) : undefined;
  const partId = part?.id;
  const [openParts, setOpenParts] = useState<string[]>([]);
  useEffect(() => setOpenParts(partId ? [partId] : []), [partId]);

  // The outline follows the reader: the current page is brought into view, once
  // per page (or when the outline opens), and stays put if it already shows well.
  const followed = useRef("");
  useEffect(() => {
    const here = document.querySelectorAll<HTMLElement>(".course-scroll [aria-current=step]");
    const key = [current?.step.id, inLab, sidebar, outlineOpen, presenting].join("|");
    if (here.length === 0 || followed.current === key) return;
    followed.current = key;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    here.forEach((el) => {
      const box = el.closest<HTMLElement>(".course-scroll")!;
      const top = el.getBoundingClientRect().top - box.getBoundingClientRect().top;
      if (box.clientHeight === 0 || (top > box.clientHeight * 0.12 && top < box.clientHeight * 0.8)) return;
      box.scrollTo({ top: box.scrollTop + top - box.clientHeight * 0.4, behavior: calm ? "auto" : "smooth" });
    });
  });

  if (failed)
    return (
      <div className="px-6 py-24 text-center">
        <p className="text-muted">{t.failed}</p>
        <button type="button" onClick={() => setAttempt((n) => n + 1)} className="brand-gradient mt-5 rounded-full px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90">
          {t.retry}
        </button>
      </div>
    );
  // `outline`: just signed in, the lessons are on their way.
  if (course === undefined || !authReady || (userId && course?.outline) || (course && current && index === 0 && !inLab && !settled)) return <p className="px-6 py-24 text-center text-muted">{t.loading}</p>;
  if (course === null || !current)
    return (
      <div className="px-6 py-24 text-center">
        <p className="text-muted">{t.notFound}</p>
        <Link to={`${localePath("/academy", lang)}?onglet=formations`} className="mt-4 inline-block text-teal-dark underline">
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
  // Three columns side by side, or a long row of choices, need more room than a text.
  const wide = !inLab && step.kind !== "quiz" && step.blocks.some((block) => ("compare" in block && !("diagram" in block) && block.compare.length > 2) || ("diagram" in block && ["chart-chooser", "eye-signals", "gestalt", "pbi-window", "pq-window"].includes(block.diagram)) || ("timeline" in block && block.timeline.some((x) => x.art)));
  // The points of a chapter on one line, a row of five commands: a little more room than a text, no more.
  const roomy = !inLab && step.kind !== "quiz" && step.blocks.some((block) => "goals" in block || ("diagram" in block && ["branch-story", "show-or-tell"].includes(block.diagram)));
  const partCover = isCover && index > 0 ? part : undefined;
  const resumeId = !isCover || finished || guest ? null : partCover ? resumeInPart(steps, partCover, readProgress(course.slug)) : resumeStep(steps, readProgress(course.slug));
  // The presentation page of a course, or of a part, not begun yet: only its card
  // is in focus, the page waits behind it, blurred. Once begun, the same card is
  // an ordinary page of the course, with its outline and its controls.
  const welcome = isCover && !finished && !resumeId;
  const behind = steps[index + 1];
  const practice: { text: string; duration?: string } | undefined = partCover ? partCover.practice : course.practice;
  const partDone = (p: { last: number }) => Boolean(user) && blockAt > p.last;
  const totalChapters = partCover?.chapters.length ?? course.chapters.length;

  const chapterList = (chapters: Course["chapters"]) =>
      chapters.map((chapter) => (
        <div key={chapter.id}>
          <p className={`truncate font-display text-sm font-semibold ${!finished && !inLab && chapter.id === current.chapter.id ? "text-teal-dark" : "text-ink"}`}>{chapter.title}</p>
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
                    aria-disabled={locked}
                    aria-current={active ? "step" : undefined}
                    className={`flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-[0.83rem] leading-snug transition ${
                      active
                        ? "bg-teal/[0.16] font-semibold text-teal-dark"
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
                          user && s.kind === "quiz" && quizPassed(quizResults[s.id])
                            ? "border-green bg-green text-white"
                            : user && seen.has(s.id)
                              ? "border-teal bg-teal text-white"
                              : "border-black/20"
                        }`}
                        aria-hidden="true"
                      >
                        {user && (seen.has(s.id) || quizPassed(quizResults[s.id])) ? "✓" : ""}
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
                    <span className="flex items-center gap-2 text-xs font-semibold text-teal-dark">
                      {t.part} {p.n}
                      {partDone(p) && (
                        <span role="img" aria-label={t.partDone} className="flex h-4 w-4 items-center justify-center rounded-full bg-green text-[0.55rem] text-white">
                          ✓
                        </span>
                      )}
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
          aria-current={inLab ? "step" : undefined}
          className={`rounded-xl border px-3.5 py-3 text-left font-display text-sm font-semibold transition ${
            inLab ? "border-teal bg-teal/[0.16] text-teal-dark" : labOpen ? "border-teal/40 text-teal-dark hover:bg-teal/10" : "cursor-default border-black/10 text-ink/40"
          }`}
        >
          {t.lab}
        </button>
      )}
    </nav>
  );

  // Floating control, bottom right: previous, position, next. Not shown while
  // presenting, where the arrow keys and the sides of the screen do it.
  const control = (
    <div className="fixed right-2 bottom-4 z-30 flex items-center gap-0.5 rounded-full border border-black/[0.08] bg-white/90 p-0.5 shadow-lg backdrop-blur-md sm:right-3 sm:bottom-6">
      <button
        type="button"
        onClick={goPrev}
        disabled={index === 0 && !finished && !inLab}
        aria-label={t.prev}
        className="flex h-7 w-7 items-center justify-center rounded-full text-ink transition hover:bg-black/[0.06] disabled:opacity-30"
      >
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
          <path d="M15 18l-6-6 6-6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      <span className="min-w-[3.4rem] text-center font-mono text-[0.7rem] text-muted tabular-nums">
        {position + (inLab ? 1 : 0)} / {count + withLab}
      </span>
      <button
        type="button"
        onClick={goNext}
        disabled={inLab || (finished && !lab)}
        aria-label={t.next}
        className="brand-gradient flex h-7 w-7 items-center justify-center rounded-full text-white transition hover:opacity-90 disabled:opacity-30"
      >
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
          <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
    </div>
  );
  const warning = notice && (
    <div role="status" className={`fixed right-2 z-30 max-w-xs rounded-2xl border border-amber-500/30 bg-white px-4 py-3 text-sm text-ink shadow-lg sm:right-3 ${presenting ? "bottom-6" : "bottom-20 sm:bottom-24"}`}>
      <span className="block font-semibold text-amber-ink">{lang === "fr" ? "Pas si vite." : "Not so fast."}</span>
      {notice}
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
          <Link to={`${localePath("/academy", lang)}?onglet=formations`} className="flex shrink-0 items-center gap-2 text-sm text-muted transition hover:text-ink">
            {/* Round white badge, as in the admin header, so the mark reads on both themes. */}
            {/* The drawing only fills part of the image: the image is drawn larger than the
                badge (overflow hidden) so the mark itself reads at this size. */}
            <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#ffffff] shadow-sm ring-1 ring-black/[0.06]">
              <img src={lampasLogo} alt="" className="h-[2.35rem] w-[2.35rem] max-w-none object-contain" />
            </span>
            <span className="hidden text-sm font-medium text-ink sm:inline">
              Lampas <span className="brand-gradient-text">.ai</span>
            </span>
          </Link>
          <span className="hidden h-5 w-px bg-black/10 sm:block" />
          <p className="min-w-0 flex-1 truncate text-xs">
            <span className="font-medium text-ink">{course.title}</span>
            {!welcome && (
              <span className="hidden text-muted md:inline">
                <Chevron />
                {part && <>{t.part} {part.n}<Chevron /></>}
                {inLab ? t.lab : current.chapter.title}
              </span>
            )}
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
          <LangSwitch />
          <ThemeSwitch lang={lang} />
          {!welcome && (
            <PresentButton lang={lang} mode={presentMode} onStart={startPresent} />
          )}
        </div>
        <div className="h-0.5 bg-black/[0.05]">
          <div className="brand-gradient h-full transition-[width] duration-300" style={{ width: welcome ? 0 : `${progress}%` }} />
        </div>
      </header>

      {presenting && (
        // The theme is the one chosen on the course page: no switch here.
        <div className="fixed top-4 right-4 z-40 sm:top-5 sm:right-6">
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
            {behind && (
              <>
                <p className="text-sm font-medium text-teal-dark">{behind.chapter.title}</p>
                <p className="mt-2 font-display text-2xl font-semibold leading-tight text-ink sm:text-[2rem]">{behind.step.title}</p>
                <div className="mt-7 flex flex-col gap-6">
                  {behind.step.kind !== "quiz" && behind.step.blocks.map((block, i) => <SlideBlock key={i} block={block} />)}
                </div>
              </>
            )}
          </div>
          {!partCover && control}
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
          {/* A quiz starts from the top: it grows with the explanations, and must not move while it is read. */}
          <div
            data-stage
            className={`mx-auto flex min-h-[calc(100dvh-59px)] w-full flex-col px-4 pt-8 sm:px-8 ${!inLab && !finished && step.kind === "quiz" ? (presenting ? "sm:pt-10" : "sm:pt-[max(2.5rem,12vh)]") : "justify-center sm:pt-10"} ${presenting ? "pb-16" : isCover && !finished ? "pb-24" : "pb-28"} ${
              presenting ? "max-w-6xl" : (isCover && !finished) || wide ? "max-w-5xl" : roomy ? "max-w-[60rem]" : "max-w-4xl"
            }`}
          >
            <div className={presenting && !(split && step.kind === "quiz") ? "[zoom:1.15]" : undefined}>
            {welcome && !presenting && (
              <div className="mb-4">
                <BackLink to={localePath("/academy", lang)} label={t.allCourses} />
              </div>
            )}
            {finished ? (
              <CourseResult
                course={course}
                results={quizResults}
                lang={lang}
                backHref={`${localePath("/academy", lang)}?onglet=formations`}
                onRestart={() => go(0)}
                onLab={lab ? openLab : undefined}
                onChapter={(c) => go(steps.findIndex((x) => x.chapterIndex === c))}
                onQuiz={(id) => go(steps.findIndex((x) => x.step.id === id))}
              />
            ) : isCover ? (
              // Course home: who/what on the left with the start button, what you'll learn on the
              // right, compact enough to fit a laptop screen without scrolling.
              <section className={`grid gap-8 rounded-3xl border border-black/[0.06] bg-white px-6 py-8 sm:px-12 sm:py-9 lg:items-center lg:gap-10 ${parts.length > 0 && !partCover ? "lg:grid-cols-[1.1fr_1fr]" : "lg:grid-cols-[1.25fr_1fr]"} ${welcome ? "shadow-2xl" : "shadow-sm"}`}>
                <div>
                  {partCover && partCover.n > 1 && (
                    <p className="mb-3 w-fit rounded-full bg-green/12 px-3 py-1 text-xs font-semibold text-green-ink">{t.partPassed(partCover.n - 1)}</p>
                  )}
                  <p className="flex items-center gap-3 text-sm font-medium text-teal-dark">
                    {COURSE_LOGOS[course.slug] && (
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ffffff] p-2 ring-1 ring-black/[0.08]">
                        <img src={COURSE_LOGOS[course.slug]} alt="" className="h-full w-full object-contain" />
                      </span>
                    )}
                    <span>{course.title}{partCover && <><Chevron />{t.part} {partCover.n}</>}</span>
                  </p>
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
                      {t.level}{t.colon}{course.level}
                    </span>
                    <span className="rounded-full bg-teal/10 px-3 py-1 font-medium text-teal-dark">
                      {t.duration}{t.colon}{partCover ? (labHeld ? partCover.duration : withPractice(partCover)) : labHeld ? withoutPractice(course) : course.duration}
                    </span>
                    <span className="rounded-full bg-teal/10 px-3 py-1 font-medium text-teal-dark">
                      {totalChapters} {t.chapters}
                    </span>
                  </div>
                  <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
                    <button
                      type="button"
                      onClick={() => go(resumeId ? steps.findIndex((s) => s.step.id === resumeId) : index + 1)}
                      className="brand-gradient rounded-full px-6 py-3 text-sm font-semibold text-white transition hover:opacity-90"
                    >
                      {resumeId ? (partCover ? t.resumePart(partCover.n) : t.resume) : partCover ? t.startPart(partCover.n) : t.start}
                    </button>
                  </div>
                </div>
                {parts.length > 0 && !partCover ? (
                  <div>
                    <p className="font-display text-base font-semibold text-ink">{t.partsTitle}</p>
                    <ol className="mt-3 flex flex-col gap-2.5">
                      {parts.map((p) => {
                        const locked = p.first > blockAt;
                        return (
                          <li key={p.id}>
                            <button
                              type="button"
                              disabled={locked}
                              onClick={() => go(p.n === 1 ? index + 1 : p.first)}
                              className={`flex w-full gap-3.5 rounded-2xl border border-black/[0.07] bg-white/80 px-4 py-3.5 text-left shadow-sm transition ${locked ? "cursor-default" : "hover:border-teal/50"}`}
                            >
                              <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-display text-base font-semibold ${partDone(p) ? "bg-green text-white" : "bg-black/[0.06] text-ink/70"}`}>
                                {p.n}
                                {partDone(p) && <span className="sr-only"> {t.partDone}</span>}
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="flex items-start justify-between gap-3">
                                  <span className="font-display text-[1.05rem] font-semibold leading-snug text-ink">{p.title}</span>
                                  {p.duration && <span className="shrink-0 rounded-full bg-teal/10 px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-teal-dark">{p.duration}</span>}
                                </span>
                                <span className="mt-1 block text-[0.93rem] leading-snug text-ink/80">{p.text}</span>
                                {locked && <span className="mt-1 block text-xs font-medium text-muted">{t.partLocked}</span>}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                      {parts.map((p) => p.practice && !labHeld && (
                        <li key={`${p.id}-lab`}>
                          <button
                            type="button"
                            disabled={!labOpen}
                            onClick={openLab}
                            className={`flex w-full gap-3.5 rounded-2xl border border-black/[0.07] bg-white/80 px-4 py-3.5 text-left shadow-sm transition ${labOpen ? "hover:border-teal/50" : "cursor-default"}`}
                          >
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-black/[0.06] text-ink/70">
                              <LabIcon />
                            </span>
                            <span className="min-w-0 flex-1">
                              <span className="flex items-start justify-between gap-3">
                                <span className="font-display text-[1.05rem] font-semibold leading-snug text-ink">{t.lab}</span>
                                <span className="shrink-0 rounded-full bg-teal/10 px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-teal-dark">{p.practice.duration}</span>
                              </span>
                              <span className="mt-1 block text-[0.93rem] leading-snug text-ink/80">{p.practice.text}</span>
                              {!labOpen && <span className="mt-1 block text-xs font-medium text-muted">{t.labLocked}</span>}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ol>
                  </div>
                ) : step.blocks.some((block) => "ul" in block) && (
                  <div className="rounded-2xl border border-black/[0.07] bg-white/80 p-5 shadow-sm sm:p-6">
                    <p className="font-display text-base font-semibold text-ink">{t.learn}</p>
                    <ul className="mt-3.5 flex flex-col gap-3">
                      {step.blocks.flatMap((block) => ("ul" in block ? block.ul.map((item, n) => ({ item, art: block.arts?.[n] })) : [])).map(({ item, art }, i) => (
                        <li key={i} className={`flex gap-3 text-[0.95rem] leading-snug text-ink/85 ${art ? "items-center" : ""}`}>
                          {art ? <CoverIcon name={art} /> : <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-teal/12 text-teal-dark">
                            <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true">
                              <path d="m5 12.5 4.5 4.5L19 7.5" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                          </span>}
                          <span><Rich text={item} /></span>
                        </li>
                      ))}
                    </ul>
                    {/* The lab closing the part, or the course. */}
                    {practice && !labHeld && (
                      <button
                        type="button"
                        disabled={!labOpen}
                        onClick={openLab}
                        className={`mt-4 flex w-full gap-3 rounded-xl border border-teal/20 bg-teal/[0.05] px-3.5 py-3 text-left transition ${labOpen ? "hover:border-teal/50" : "cursor-default"}`}
                      >
                        <span className="mt-0.5 shrink-0 text-teal-dark"><LabIcon /></span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-3">
                            <span className="font-display text-base font-semibold text-ink">{t.lab}</span>
                            {practice.duration && <span className="shrink-0 rounded-full bg-teal/10 px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-teal-dark">{practice.duration}</span>}
                          </span>
                          <span className="mt-0.5 block text-sm leading-snug text-ink/80">{practice.text}</span>
                        </span>
                      </button>
                    )}
                  </div>
                )}
              </section>
            ) : inLab ? (
              lab && <LabBlock lab={lab} userId={userId} lang={lang} isAdmin={isAdmin} onHintsBack={refreshLab} />
            ) : (
              step.kind === "quiz" ? (
                <section key={step.id} className="course-step-in mt-2 animate-[course-step-in_.25s_ease-out]">
                  <QuizBlock
                    key={step.id}
                    title={step.title}
                    course={course.slug}
                    quiz={step.id}
                    questions={step.questions}
                    lang={lang}
                    onComplete={(score, total) => onQuizComplete(step.id, score, total)}
                    last={index === steps.length - 1}
                    onContinue={() => go(index + 1)}
                  />
                </section>
              ) : (
                <StepBlocks
                  key={step.id}
                  title={
                    <>
                      <p className="text-sm font-medium text-teal-dark">{current.chapter.title}</p>
                      <h1 className={`mt-2 font-display text-2xl font-semibold leading-tight text-ink sm:text-[2rem] ${roomy ? "xl:-mr-8" : ""}`}>{step.title}</h1>
                    </>
                  }
                  blocks={step.blocks}
                  split={split}
                  slide={slide}
                  onSlides={onSlides}
                />
              )
            )}
            </div>
          </div>

          {warning}
          {inSlides && slides > 1 && (
            <div role="img" aria-label={`${slide + 1} / ${slides}`} className="pointer-events-none fixed inset-x-0 bottom-5 z-30 flex justify-center gap-2">
              {Array.from({ length: slides }, (_, i) => <span key={i} className={`h-1.5 rounded-full transition-all ${i === slide ? "w-6 bg-teal" : "w-1.5 bg-ink/20"}`} />)}
            </div>
          )}
          {(!welcome || partCover) && !presenting && control}
        </main>
      </div>
    </div>
  );
}

