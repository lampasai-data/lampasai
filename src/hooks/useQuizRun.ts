import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { findDomain } from "../data/certificationDomains";
import type { LocalizedText, Question } from "../data/types";
import { useLanguage } from "../i18n";
import { loadQuestions, recordAttempt } from "../lib/quizData";
import {
  EMPTY_DRAFT,
  answerOf,
  buildRunQueue,
  canValidate,
  clearPersistedRun,
  draftFor,
  gradeAnswer,
  loadPersistedRun,
  needsValidateButton,
  nextPosition,
  savePersistedRun,
  shuffledIndexes,
  skipInQueue,
  togglePick,
  type AnswerDraft,
  type AnswerLog,
  type QuizMode,
} from "../lib/quizRun";
import { useCertificationAccess } from "./useCertificationAccess";
import { useExamClock } from "./useExamClock";
import { useExamResult } from "./useExamResult";
import { useExamSetup } from "./useExamSetup";

type Certification = { id: string; name: LocalizedText; questions: Question[] };

const NO_QUESTIONS: Question[] = [];

/**
 * Everything about a quiz run on a certification: the questions drawn, the
 * answers, the score and the actions of the screens (components/quiz). The
 * rules themselves are in lib/quizRun.ts.
 */
export function useQuizRun(slug: string) {
  const { user, profile, openAuthModalForUpgrade, openUpgradeModal } = useAuth();
  const { t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const [cert, setCert] = useState<Certification | null>(null);
  const access = useCertificationAccess(cert?.id);
  const isPro = access.hasAccess;
  const setup = useExamSetup(slug, cert?.questions ?? NO_QUESTIONS);

  const [mode, setMode] = useState<QuizMode | null>(null);
  const [setupOpen, setSetupOpen] = useState(false);
  // An in-progress run recovered from sessionStorage, held back rather than
  // re-entered automatically. Dropping straight into it hid the mode-choice
  // screen, so someone who had wandered off mid free run came back, landed in
  // it again, and never saw that an exam mode existed at all. The safety net
  // is worth keeping - an accidental refresh shouldn't cost 100 answers - so
  // the run is restored and offered as a "resume" button instead.
  const [pendingResume, setPendingResume] = useState<{ mode: QuizMode; quickExamSetup: boolean } | null>(null);

  const [queue, setQueue] = useState<number[]>([]);
  const [pos, setPos] = useState(0);
  // Question indexes visited before the current one, in order - lets
  // "Previous" step back reliably even though "Skip" doesn't advance `pos`
  // (it reorders `queue` in place instead).
  const [history, setHistory] = useState<number[]>([]);
  const [flagged, setFlagged] = useState<Set<number>>(new Set());
  const [results, setResults] = useState<Record<number, boolean>>({});
  const [resultPoints, setResultPoints] = useState<Record<number, number>>({});
  const [answerLog, setAnswerLog] = useState<Record<number, AnswerLog>>({});
  const [draft, setDraft] = useState<AnswerDraft>(EMPTY_DRAFT);
  const draftQuestion = useRef<number | undefined>(undefined);

  const answeredCount = Object.keys(results).length;
  const score = Object.values(results).filter(Boolean).length;
  const points = Object.values(resultPoints).reduce((sum, p) => sum + p, 0);
  const runSize = queue.length;
  const clock = useExamClock({ mode, allAnswered: runSize > 0 && answeredCount >= runSize, runSize });
  const { finished } = clock;
  const examResult = useExamResult({ certId: cert?.id, userId: user?.id, mode, finished, score, points, runSize });

  // Keyed on the signed-in user, not just the slug: on a hard page load this
  // effect can fire before Supabase has restored the session, so the query
  // goes out unauthenticated and RLS withholds every exam_only row. For a
  // certification whose whole bank is exam_only that returns zero rows, and
  // loadQuestions then falls back to the bundled offline bank - leaving a Pro
  // user stuck on a smaller, frozen question set for the rest of the visit.
  // Re-running once the identity is known re-fetches what that user may
  // actually see.
  useEffect(() => {
    let cancelled = false;
    loadQuestions(slug).then((data) => {
      if (cancelled || !data) return;
      setCert({ id: data.id, name: data.name, questions: data.questions });

      // An explicit ?mode=exam link (e.g. the Dashboard's quick-start button)
      // always wins over a stale in-progress run for this slug - otherwise a
      // forgotten training session would silently resume instead of opening
      // the exam quick-start screen the user just clicked into.
      const wantsFreshExam = searchParams.get("mode") === "exam";
      const saved = wantsFreshExam ? null : loadPersistedRun(slug, data.questions.length);
      // ?domain=<key> (the dashboard's "Revise" link) opens the start screen
      // already restricted to that rubric.
      const wantedDomain = searchParams.get("domain");
      if (!saved && wantedDomain && data.questions.some((q) => q.domain === wantedDomain)) {
        setup.setDomains([wantedDomain]);
      }
      if (saved) {
        setQueue(saved.queue);
        setPos(saved.pos);
        setFlagged(new Set(saved.flagged));
        setResults(saved.results);
        setResultPoints(saved.resultPoints ?? {});
        setDraft({
          picked: saved.picked,
          order: saved.orderArrangement,
          match: saved.matchAssign,
          hotspot: saved.hotspotPicks,
        });
        draftQuestion.current = saved.queue[saved.pos];
        setAnswerLog(saved.answerLog);
        setup.setCount(saved.customCount);
        // ?? []: a run saved before this field existed can still be there.
        setup.setDomains(saved.selectedDomains ?? []);
        clock.restore(saved);
        // loadPersistedRun already rejects a run with no mode, but that
        // narrowing doesn't cross the function boundary.
        if (saved.mode) setPendingResume({ mode: saved.mode, quickExamSetup: saved.quickExamSetup });
        return;
      }

      setQueue(shuffledIndexes(data.questions.length));
      setPos(0);
      setFlagged(new Set());
      setResults({});
      setResultPoints({});
      setMode(null);
      setSetupOpen(false);
      clock.reset(data.questions.length);
    });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, user?.id]);

  // Persist the in-progress run so a page refresh (or accidental tab close)
  // resumes exactly where the user left off instead of dropping back to the
  // training/exam choice screen. A run that's already finished is never
  // persisted - there's nothing left to "resume" once it's done.
  useEffect(() => {
    if (!cert) return;
    if (mode === null) {
      // Don't wipe a run that's only waiting to be resumed - clearing here
      // would delete it the instant the resume button is rendered.
      if (!pendingResume) clearPersistedRun(slug);
      return;
    }
    if (finished) {
      clearPersistedRun(slug);
      return;
    }
    savePersistedRun({
      slug,
      totalQuestions: cert.questions.length,
      mode,
      quickExamSetup: setupOpen,
      customCount: setup.count,
      selectedDomains: setup.domains,
      queue,
      pos,
      flagged: Array.from(flagged),
      results,
      picked: draft.picked,
      orderArrangement: draft.order,
      matchAssign: draft.match,
      hotspotPicks: draft.hotspot,
      answerLog,
      examEndsAt: clock.endsAt,
      examRemaining: clock.remaining,
      examEnded: clock.ended,
      examPaused: clock.paused,
      elapsed: clock.elapsed,
      resultPoints,
    });
  }, [
    cert,
    slug,
    mode,
    pendingResume,
    setupOpen,
    setup.count,
    setup.domains,
    queue,
    pos,
    flagged,
    results,
    draft,
    answerLog,
    clock.endsAt,
    clock.remaining,
    clock.ended,
    clock.paused,
    clock.elapsed,
    finished,
    resultPoints,
  ]);

  // For a user who already has access, the mode-choice screen has nothing to
  // choose: go straight to the exam settings. Not applied while a run is
  // waiting to be resumed - that offer has to stay reachable. No re-open guard
  // needed: closing the settings leaves the page.
  useEffect(() => {
    if (!cert || mode !== null || setupOpen || pendingResume || !isPro) return;
    setSetupOpen(true);
  }, [cert, mode, setupOpen, pendingResume, isPro]);

  // Direct-to-exam entry point (?mode=exam, from the Dashboard's "Démarrer
  // l'examen"): skip the mode choice but still let the user pick the settings.
  // It also overrides a run in progress: clicking that link again while already
  // on this page must open a fresh exam, not go back to the old session. The
  // "Revise" link of a result adds the rubric to work on (&domain=).
  useEffect(() => {
    if (!cert || searchParams.get("mode") !== "exam" || !isPro) return;
    setPendingResume(null);
    setMode(null);
    const domain = searchParams.get("domain");
    if (domain && cert.questions.some((q) => q.domain === domain)) setup.restrictTo(domain);
    setSetupOpen(true);
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete("mode");
        return next;
      },
      { replace: true },
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cert, mode, isPro, searchParams, setSearchParams]);

  function startRun(nextMode: QuizMode) {
    const nextQueue = buildRunQueue(cert?.questions ?? [], {
      mode: nextMode,
      domains: setup.domains,
      hasAccess: isPro,
      count: setup.count,
    });
    setPendingResume(null);
    setQueue(nextQueue);
    setPos(0);
    setHistory([]);
    setFlagged(new Set());
    setResults({});
    setResultPoints({});
    // The first question may be the one just left: its draft starts blank too.
    draftQuestion.current = undefined;
    setAnswerLog({});
    // An exam starts untimed: the person answers at their own pace until they
    // choose to start the countdown, sized on the questions actually drawn.
    clock.reset(nextQueue.length);
    if (nextMode === "exam") examResult.expectNewResult();
    setSetupOpen(false);
    setMode(nextMode);
  }

  // ---- Current question ----

  const loading = !cert || !access.known;
  const qIndex = queue[pos];
  const question = !loading && mode !== null && !finished ? cert.questions[qIndex] : undefined;
  // A question that already has a recorded result is permanently locked in -
  // derived from `results` rather than tracked as separate state, so
  // navigating back to it (Previous) can never leave it in a re-answerable
  // state.
  const submitted = qIndex in results;

  // Set the draft the instant the current question changes, synchronously
  // during render rather than in a useEffect: an effect only runs *after* this
  // render already used the *previous* question's draft, which crashes as soon
  // as it indexes past the new question's (shorter) options/targets/blanks.
  // Landing back on an answered question restores what was submitted.
  let currentDraft = draft;
  if (question && draftQuestion.current !== qIndex) {
    draftQuestion.current = qIndex;
    currentDraft = draftFor(question, answerLog[qIndex], draft);
    setDraft(currentDraft);
  }

  function submit(answer: AnswerLog) {
    if (!question) return;
    const { correct, points: earned } = gradeAnswer(question, answer);
    setAnswerLog((prev) => ({ ...prev, [qIndex]: answer }));
    setResults((prev) => ({ ...prev, [qIndex]: correct }));
    setResultPoints((prev) => ({ ...prev, [qIndex]: earned }));
    if (user) void recordAttempt(user.id, question.id, correct);
  }

  const replaceAt = (values: (number | null)[], index: number, value: number | null) =>
    values.map((v, i) => (i === index ? value : v));

  return {
    slug,
    user,
    profile,
    cert: cert ?? { id: "", name: { fr: "", en: "" }, questions: NO_QUESTIONS },
    loading,
    isPro,
    // Logged-in users land back on their Dashboard, not the public page.
    backLabel: user ? t.quiz.backDashboard : t.quiz.back,
    mode,
    setupOpen,
    setup,
    pendingResume,
    clock,
    podiumRank: examResult.podiumRank,
    closePodium: examResult.closePodium,

    queue,
    pos,
    runSize,
    results,
    answeredCount,
    score,
    points,
    finished,
    flagged,
    answerLog,

    question,
    qIndex,
    questionDomain: findDomain(slug, question?.domain),
    submitted,
    draft: currentDraft,
    canValidate: question ? canValidate(question, currentDraft) : false,
    canGoBack: history.length > 0,
    isFlagged: flagged.has(qIndex),
    // A flagged question already answered is done: the counter means
    // "questions still to answer", not "questions ever flagged".
    remainingFlagged: [...flagged].filter((qi) => !(qi in results)).length,

    startTraining: () => startRun("training"),
    startExam: () => startRun("exam"),
    /** Same mode again: the choice was already made for this session. */
    restart: () => startRun(mode ?? "training"),
    resume() {
      if (!pendingResume) return;
      setSetupOpen(pendingResume.quickExamSetup);
      setMode(pendingResume.mode);
      setPendingResume(null);
    },
    unlock: () => (user ? openUpgradeModal(slug) : openAuthModalForUpgrade(slug)),

    toggleOption(option: number) {
      if (!question || submitted) return;
      if (needsValidateButton(question)) {
        setDraft((prev) => ({ ...prev, picked: togglePick(question, prev.picked, option) }));
      } else {
        setDraft((prev) => ({ ...prev, picked: [option] }));
        submit({ picked: [option] });
      }
    },
    reorder: (order: number[]) => setDraft((prev) => ({ ...prev, order })),
    assignTarget: (target: number, item: number | null) =>
      setDraft((prev) => ({ ...prev, match: replaceAt(prev.match, target, item) })),
    pickBlank: (blank: number, option: number) =>
      setDraft((prev) => ({ ...prev, hotspot: replaceAt(prev.hotspot, blank, option) })),
    validate() {
      if (question) submit(answerOf(question, currentDraft));
    },

    next() {
      setHistory((h) => [...h, qIndex]);
      setPos((p) => nextPosition(queue, p, results));
    },
    previous() {
      // `pos` alone can't be trusted to "step back" (see `history`): the last
      // question visited is looked up wherever it now sits in the queue.
      if (history.length === 0) return;
      const index = queue.indexOf(history[history.length - 1]);
      if (index !== -1) setPos(index);
      setHistory((h) => h.slice(0, -1));
    },
    skip() {
      setHistory((h) => [...h, qIndex]);
      setFlagged((prev) => new Set(prev).add(qIndex));
      setQueue((prev) => skipInQueue(prev, pos));
      // Skipping the *last* question leaves it in the same spot: go back to
      // the front, so Skip always moves to a different question.
      setPos((p) => (p >= queue.length - 1 ? 0 : p));
    },
    toggleFlag() {
      setFlagged((prev) => {
        const next = new Set(prev);
        if (next.has(qIndex)) next.delete(qIndex);
        else next.add(qIndex);
        return next;
      });
    },
    /** Jumps to the first flagged question still to answer. */
    goToFirstFlagged() {
      const index = queue.findIndex((qi) => flagged.has(qi) && !(qi in results));
      if (index === -1 || index === pos) return;
      setHistory((h) => [...h, qIndex]);
      setPos(index);
    },
  };
}

export type QuizRun = ReturnType<typeof useQuizRun>;
/** A run with a question on screen. */
export type ActiveQuizRun = QuizRun & { question: Question };
