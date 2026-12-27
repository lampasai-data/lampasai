import { Fragment, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import ShareResultModal from "../components/ShareResultModal";
import PodiumBanner from "../components/PodiumBanner";
import { claimPodium } from "../lib/podium";
import { accentOf } from "../lib/certAccent";
import { USER_T } from "../userAreaI18n";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { motion, AnimatePresence, Reorder } from "motion/react";
import {
  loadQuestions,
  getPurchasedCertificationIds,
  recordExamResult,
  getMyCertificationRank,
  type PurchasedCertificationAccess,
} from "../lib/quizData";
import { useScrollLock } from "../lib/useScrollLock";
import { useCheckoutSuccessPoll } from "../lib/useCheckoutSuccessPoll";
import type { LocalizedText, Question } from "../data/types";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../i18n";
import { certificationsPath } from "../lib/localePath";
import { formatNumber, localize } from "../lib/i18nText";
import { FREE_QUESTION_LIMIT } from "../lib/freeQuota";
import { GOAL_RATIO, getOfficialPass } from "../lib/goals";
import { splitInlineCode } from "../lib/inlineCode";
import { supabase } from "../lib/supabase";
import AuthPanel from "../components/AuthPanel";
import ProUpsell from "../components/ProUpsell";
import LockedReview from "../components/LockedReview";
import BackLink from "../components/BackLink";
import lampasLogo from "../assets/lampas-badge.webp";
import { CERT_LOGOS } from "../data/certLogos";
import { CERTIFICATION_DOMAINS, findDomain } from "../data/certificationDomains";
import CustomSelect from "../components/CustomSelect";

function ClockIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="currentColor" fillOpacity="0.12" />
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.6" />
      <path d="M12 7v5l3.5 2" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function TrophyIcon({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path d="M7 4h10v4a5 5 0 01-10 0V4z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      <path
        d="M7 5H4v1a4 4 0 004 4M17 5h3v1a4 4 0 01-4 4"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M12 13v4M9 20h6M10 17h4v3h-4z" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
    </svg>
  );
}

// Points are awarded per correct sub-answer, not per question: a 2-answer
// pick question is worth 10 (5 x 2), a 4-item ordering question 20 (5 x 4),
// and each is credited proportionally to how many sub-answers were correct
// (e.g. 1 correct out of 2 picks = 5).
const POINTS_PER_CORRECT_ANSWER = 5;
const EXAM_SECONDS_PER_QUESTION = 60;

function sameAnswers(a: number[], b: number[]) {
  if (a.length !== b.length) return false;
  const sortedA = [...a].sort();
  const sortedB = [...b].sort();
  return sortedA.every((v, i) => v === sortedB[i]);
}

function arraysEqualInOrder(a: number[], b: number[]) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

function shuffledIndexes(length: number) {
  const arr = Array.from({ length }, (_, i) => i);
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

type AnswerLog = {
  picked?: number[];
  order?: number[];
  match?: (number | null)[];
  hotspot?: (number | null)[];
};

interface PersistedRun {
  slug: string;
  totalQuestions: number;
  mode: "training" | "exam" | null;
  quickExamSetup: boolean;
  customCount: number | null;
  selectedDomains: string[];
  queue: number[];
  pos: number;
  flagged: number[];
  results: Record<number, boolean>;
  picked: number[];
  orderArrangement: number[];
  matchAssign: (number | null)[];
  hotspotPicks: (number | null)[];
  answerLog: Record<number, AnswerLog>;
  examEndsAt: number | null;
  examEnded: boolean;
  examPaused: boolean;
  elapsed: number;
  resultPoints: Record<number, number>;
  savedAt: number;
}

const SHOW_DOMAIN_KEY = "lampasai_show_domain";

function runStorageKey(slug: string) {
  return `lampasai_quiz_run:${slug}`;
}

// A run left untouched for this long is treated as abandoned rather than
// "in progress" - without this, a tab left open for days/weeks (sessionStorage
// survives as long as the tab does) silently skips straight back into a
// long-forgotten run instead of showing the training/exam choice screen the
// user actually expects when they click "S'entraîner" again.
const RUN_MAX_AGE_MS = 60 * 60 * 1000;

function loadPersistedRun(slug: string, totalQuestions: number): PersistedRun | null {
  try {
    const raw = sessionStorage.getItem(runStorageKey(slug));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedRun;
    if (
      parsed.slug !== slug ||
      parsed.totalQuestions !== totalQuestions ||
      parsed.mode === null ||
      !parsed.savedAt ||
      Date.now() - parsed.savedAt > RUN_MAX_AGE_MS
    ) {
      sessionStorage.removeItem(runStorageKey(slug));
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function savePersistedRun(run: Omit<PersistedRun, "savedAt">) {
  try {
    sessionStorage.setItem(
      runStorageKey(run.slug),
      JSON.stringify({ ...run, savedAt: Date.now() })
    );
  } catch {
    // ignore storage errors (private browsing, quota, etc.)
  }
}

function clearPersistedRun(slug: string) {
  try {
    sessionStorage.removeItem(runStorageKey(slug));
  } catch {
    // ignore
  }
}

// Options that look like code/formula snippets (DAX, SQL, ...) read much
// better in a monospace font than the default prose font.
// French/English connector words that never appear inside a bare DAX/SQL
// formula - their presence is a reliable signal that a line is prose with
// an embedded reference ([Status], 'Sales'[Amount]) rather than a standalone
// formula. Deliberately excludes words that double as DAX/SQL keywords
// (if, as, on, at, by, from, when, then, else, in, is) to avoid misreading
// a real formula line as prose.
const PROSE_STOPWORDS = new Set([
  "la",
  "les",
  "une",
  "des",
  "et",
  "du",
  "où",
  "qui",
  "que",
  "qu",
  "dans",
  "pour",
  "avec",
  "sont",
  "être",
  "cette",
  "cet",
  "ces",
  "ses",
  "leur",
  "leurs",
  "ne",
  "pas",
  "plus",
  "moins",
  "très",
  "aussi",
  "ainsi",
  "donc",
  "car",
  "si",
  "aux",
  "tout",
  "tous",
  "toute",
  "toutes",
  "chaque",
  "chacun",
  "sinon",
  "alors",
  "comme",
  "quand",
  "dont",
  "celui",
  "celle",
  "ceux",
  "celles",
  "nous",
  "vous",
  "il",
  "elle",
  "ils",
  "elles",
  "je",
  "tu",
  "the",
  "and",
  "or",
  "of",
  "to",
  "for",
  "with",
  "this",
  "that",
  "be",
  "which",
  "who",
  "whose",
  "using",
  "use",
  "uses",
  "here",
  "there",
  "its",
  "it's",
  "each",
  "every",
  "other",
  "either",
  "given",
  "into",
]);

function looksLikeCode(text: string) {
  const trimmed = text.trim();
  // A bare type/length token like "VARCHAR(25)" or "CHARACTER(25)" isn't a
  // real code snippet - it reads better in the normal font than monospace.
  if (/^[A-Z_]+\(\d+\)$/.test(trimmed)) return false;
  // Square/curly brackets ([Column], {values}) or an UPPERCASE function call
  // (USERNAME(), CALCULATE(...)) are strong DAX/SQL signals. Plain
  // parenthesised words like "(ribbon)" or "(scatter)" are not.
  const hasCodeSignal = /[[\]{}]/.test(text) || /\b[A-Z][A-Z0-9_]*\(/.test(text);
  if (!hasCodeSignal) return false;
  // A French/English explanation sentence often references a column or table
  // ([Status], 'Sales'[Amount]) without itself being a standalone formula.
  // Strip every code-like fragment (refs, quoted strings, function calls,
  // circled numbers) and check the leftover words for a prose connector -
  // a real formula line never contains one, a sentence always does.
  const stripped = trimmed
    .replace(/[①②③④⑤⑥⑦⑧⑨]/g, "")
    .replace(/\[[^\]]*\]/g, "")
    .replace(/"[^"]*"/g, "")
    .replace(/'[^']*'/g, "")
    .replace(/\b[A-Z][A-Z0-9_]*\([^)]*\)/g, "")
    .replace(/[-+&(),.:;=<>/*«»%!]/g, " ");
  const words = stripped.split(/\s+/).map((w) => w.toLowerCase().replace(/['’]/g, ""));
  return !words.some((w) => PROSE_STOPWORDS.has(w));
}

// Renders question/blank text line by line, switching to monospace only for
// lines that look like an actual DAX/SQL snippet (e.g. a formula on its own
// line), so a prose question with an embedded formula doesn't render as one
// uniform font.
// Circled-digit glyphs (①②③...) render illegibly small/inconsistent across
// fonts (especially monospace). Replace each with a proper styled badge
// instead of relying on the glyph.
const CIRCLED_DIGIT_RE = /([①-⑳])/;

function withCircledNumbers(text: string) {
  return text.split(CIRCLED_DIGIT_RE).map((part, i) => {
    const cp = part.codePointAt(0);
    if (part.length === 1 && cp !== undefined && cp >= 0x2460 && cp <= 0x2473) {
      return (
        <span
          key={i}
          className="mx-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-teal/15 align-middle text-[10px] font-semibold text-teal-dark"
        >
          {cp - 0x2460 + 1}
        </span>
      );
    }
    return part;
  });
}

// Renders question/explanation text, switching to monospace for embedded
// formula-like fragments (see splitInlineCode) without flipping the whole
// sentence, plus the coarser whole-line check for a formula sitting alone on
// its own line (e.g. a full DAX expression).
function renderQuestionText(text: string) {
  const lines = text.split("\n");
  return lines.map((line, i) => {
    // A whole line of DAX/SQL/etc. reads as an actual formula, not just
    // monospaced prose - give it a real code-block look (its own row,
    // background, horizontal scroll for long lines) rather than just
    // switching the font, so it visually reads as "this is code" the way a
    // code editor would show it.
    if (looksLikeCode(line)) {
      return (
        <code
          key={i}
          className="my-1.5 block overflow-x-auto rounded-lg bg-black/[0.045] px-3 py-2 font-mono text-[13px] leading-relaxed tracking-tight text-ink/90"
        >
          {withCircledNumbers(line)}
        </code>
      );
    }
    return (
      <span key={i}>
        {withCircledNumbers(line).flatMap((part, pi) =>
          typeof part === "string" ? renderInlineCode(part, `${i}-${pi}`) : [part]
        )}
        {i < lines.length - 1 ? "\n" : ""}
      </span>
    );
  });
}

function renderInlineCode(text: string, keyPrefix: string) {
  return splitInlineCode(text).map((seg, i) =>
    seg.code ? (
      <code key={`${keyPrefix}-${i}`} className="rounded bg-black/5 px-1 py-0.5 font-mono text-[0.92em] tracking-tight">
        {seg.text}
      </code>
    ) : (
      seg.text
    )
  );
}

function formatTime(totalSeconds: number) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60)
    .toString()
    .padStart(h > 0 ? 2 : 1, "0");
  const s = (totalSeconds % 60).toString().padStart(2, "0");
  return h > 0 ? `${h}:${m}:${s}` : `${m}:${s}`;
}

/**
 * Score as a ring rather than a bare fraction: the percentage is what the
 * verdict is actually based on, and "51/60" forced the reader to work it out.
 * The tick on the ring is the goal, the same marker language as the per-rubric
 * bars below, and the colour uses the same three bands.
 */
function ScoreRing({ pct, goal, className = "h-32 w-32" }: { pct: number; goal: number; className?: string }) {
  const R = 52;
  const C = 2 * Math.PI * R;
  const colour = pct >= goal ? "var(--color-green)" : pct >= 40 ? "var(--color-amber)" : "#ef4444";
  const a = ((goal / 100) * 360 - 90) * (Math.PI / 180);
  return (
    <svg viewBox="0 0 120 120" className={className} role="img" aria-label={`${pct}%`}>
      <circle cx="60" cy="60" r={R} fill="none" stroke="rgba(0,0,0,0.07)" strokeWidth="9" />
      <motion.circle
        cx="60"
        cy="60"
        r={R}
        fill="none"
        stroke={colour}
        strokeWidth="9"
        strokeLinecap="round"
        transform="rotate(-90 60 60)"
        strokeDasharray={C}
        initial={{ strokeDashoffset: C }}
        animate={{ strokeDashoffset: C - (pct / 100) * C }}
        transition={{ duration: 0.9, ease: "easeOut" }}
      />
      <line
        x1={60 + (R - 9) * Math.cos(a)}
        y1={60 + (R - 9) * Math.sin(a)}
        x2={60 + (R + 9) * Math.cos(a)}
        y2={60 + (R + 9) * Math.sin(a)}
        stroke="var(--color-ink)"
        strokeWidth="1.5"
      />
      <text
        x="60"
        y="60"
        textAnchor="middle"
        dominantBaseline="central"
        className="font-display"
        style={{ fontSize: 26, fontWeight: 700, fill: "var(--color-ink)" }}
      >
        {pct}%
      </text>
    </svg>
  );
}

// Floating list of rubrics. It is the only part of the exam window that
// scrolls: it takes the room left on its best side, below or above.
function DomainList({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLUListElement>(null);
  useLayoutEffect(() => {
    const place = () => {
      const list = ref.current;
      const anchor = list?.parentElement?.getBoundingClientRect();
      if (!list || !anchor) return;
      const below = window.innerHeight - anchor.bottom - 20;
      const above = anchor.top - 20;
      const up = below < 220 && above > below;
      list.style.maxHeight = `${Math.max(140, Math.min(320, up ? above : below))}px`;
      list.style.top = up ? "auto" : "calc(100% + 8px)";
      list.style.bottom = up ? "calc(100% + 8px)" : "auto";
    };
    place();
    window.addEventListener("resize", place);
    return () => window.removeEventListener("resize", place);
  });
  return (
    <ul
      ref={ref}
      role="listbox"
      aria-multiselectable="true"
      className="course-scroll absolute inset-x-0 z-30 overflow-y-auto overscroll-contain rounded-2xl border border-black/10 bg-white p-1.5 shadow-xl"
    >
      {children}
    </ul>
  );
}

export default function CertificationQuiz() {
  const { slug = "" } = useParams();
  const navigate = useNavigate();
  const { ready: authReady, profileReady, user, profile, openAuthModalForUpgrade, openUpgradeModal, purchasesVersion } = useAuth();
  const { lang, t } = useLanguage();
  const [searchParams, setSearchParams] = useSearchParams();

  const [cert, setCert] = useState<{ id: string; name: LocalizedText; questions: Question[] } | null>(
    null
  );
  const [purchasedIds, setPurchasedIds] = useState<Map<string, PurchasedCertificationAccess>>(
    new Map()
  );
  // Pro users can cap how many questions a run draws from; null = use them all.
  const [customCount, setCustomCount] = useState<number | null>(null);
  // Rubrics (SkillDomain.key) a run is restricted to. Empty = no restriction,
  // i.e. the whole bank - the behaviour that predates per-rubric revision.
  const [selectedDomains, setSelectedDomains] = useState<string[]>([]);
  // Whether the rubric badge is shown on each question during an exam run. A
  // preference rather than run state, so it lives in localStorage and outlives
  // the session. On by default - knowing which block a question comes from is
  // what makes the tagging useful - and opting out is for whoever wants the
  // stricter simulation, since the real exam never names the domain. Training
  // runs always show it regardless of this flag.
  const [showDomain, setShowDomain] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SHOW_DOMAIN_KEY) !== "0";
    } catch {
      return true;
    }
  });
  const [shareOpen, setShareOpen] = useState(false);
  const [domainPickerOpen, setDomainPickerOpen] = useState(false);
  // Podium place just reached by the exam that ended (1-3), to congratulate.
  const [podiumRank, setPodiumRank] = useState<number | null>(null);
  // An in-progress run recovered from sessionStorage, held back rather than
  // re-entered automatically. Dropping straight into it hid the mode-choice
  // screen, so someone who had wandered off mid free run came back, landed in
  // it again, and never saw that an exam mode existed at all. The safety net
  // is worth keeping - an accidental refresh shouldn't cost 100 answers - so
  // the run is restored and offered as a "resume" button instead.
  const [pendingResume, setPendingResume] = useState<{
    mode: "training" | "exam";
    quickExamSetup: boolean;
  } | null>(null);

  function toggleShowDomain() {
    setShowDomain((prev) => {
      try {
        localStorage.setItem(SHOW_DOMAIN_KEY, prev ? "0" : "1");
      } catch {
        // ignore storage errors (private browsing, quota, ...)
      }
      return !prev;
    });
  }

  // Quiz session state
  const [queue, setQueue] = useState<number[]>([]);
  const [pos, setPos] = useState(0);
  // Question indexes visited before the current one, in order - lets
  // "Previous" step back reliably even though "Skip" doesn't advance `pos`
  // (it reorders `queue` in place instead), by re-locating the last visited
  // question wherever it now sits in the (possibly reordered) queue.
  const [history, setHistory] = useState<number[]>([]);
  const [flagged, setFlagged] = useState<Set<number>>(new Set());
  const [results, setResults] = useState<Record<number, boolean>>({});
  const [resultPoints, setResultPoints] = useState<Record<number, number>>({});
  const [picked, setPicked] = useState<number[]>([]);
  const [orderArrangement, setOrderArrangement] = useState<number[]>([]);
  // "match" (drag-drop): matchAssign[targetIndex] = pool index dropped there (or null).
  const [matchAssign, setMatchAssign] = useState<(number | null)[]>([]);
  const [dragPool, setDragPool] = useState<number | null>(null);
  // "hotspot": hotspotPicks[blankIndex] = chosen option index for that dropdown (or null).
  const [hotspotPicks, setHotspotPicks] = useState<(number | null)[]>([]);
  const [answerLog, setAnswerLog] = useState<Record<number, AnswerLog>>({});
  const [expandedReview, setExpandedReview] = useState<Set<number>>(new Set());
  const [reviewErrorsOnly, setReviewErrorsOnly] = useState(false);
  const [reviewPage, setReviewPage] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const startedAt = useRef<number>(Date.now());
  const qIndexRef = useRef<number | undefined>(undefined);

  const [mode, setMode] = useState<"training" | "exam" | null>(null);
  const [quickExamSetup, setQuickExamSetup] = useState(false);
  useScrollLock(cert !== null && mode === null && quickExamSetup);
  const [purchasesLoaded, setPurchasesLoaded] = useState(false);
  const [examEndsAt, setExamEndsAt] = useState<number | null>(null);
  const [examRemaining, setExamRemaining] = useState(0);
  const [examEnded, setExamEnded] = useState(false);
  const [examPaused, setExamPaused] = useState(false);
  const examResultRecorded = useRef(false);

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
        setSelectedDomains([wantedDomain]);
      }
      if (saved) {
        setQueue(saved.queue);
        setPos(saved.pos);
        setFlagged(new Set(saved.flagged));
        setResults(saved.results);
        setResultPoints(saved.resultPoints ?? {});
        setPicked(saved.picked);
        setOrderArrangement(saved.orderArrangement);
        setMatchAssign(saved.matchAssign);
        setHotspotPicks(saved.hotspotPicks);
        setAnswerLog(saved.answerLog);
        setCustomCount(saved.customCount);
        // ?? [] rather than a bare read: sessionStorage can still hold a run
        // persisted before this field existed, and restoring `undefined` here
        // would crash buildRunQueue on the next "Recommencer".
        setSelectedDomains(saved.selectedDomains ?? []);
        qIndexRef.current = saved.queue[saved.pos];
        startedAt.current = Date.now() - saved.elapsed * 1000;
        setElapsed(saved.elapsed);
        setExamEndsAt(saved.examEndsAt);
        setExamEnded(saved.examEnded);
        setExamPaused(saved.examPaused);
        // loadPersistedRun already rejects a run with no mode, but that
        // narrowing doesn't cross the function boundary - guard so the
        // pending-resume state can keep its non-null mode.
        if (saved.mode) {
          setPendingResume({ mode: saved.mode, quickExamSetup: saved.quickExamSetup });
        }
        return;
      }

      setQueue(shuffledIndexes(data.questions.length));
      setPos(0);
      setFlagged(new Set());
      setResults({});
      setResultPoints({});
      startedAt.current = Date.now();
      setElapsed(0);
      setMode(null);
      setQuickExamSetup(false);
      setExamEndsAt(null);
      setExamEnded(false);
      setExamPaused(false);
    });
    return () => {
      cancelled = true;
    };
  }, [slug, user?.id]);

  // Persist the in-progress run so a page refresh (or accidental tab close)
  // resumes exactly where the user left off instead of dropping back to the
  // training/exam choice screen. A run that's already finished is never
  // persisted - there's nothing left to "resume" once it's done, and doing
  // so would otherwise silently reopen the results screen (asking for an
  // explicit "Recommencer" click) instead of the choice screen the user
  // expects when they navigate away and click "S'entraîner" again.
  useEffect(() => {
    if (!cert) return;
    const isFinished = (queue.length > 0 && Object.keys(results).length >= queue.length) || examEnded;
    if (mode === null) {
      // Don't wipe a run that's only waiting to be resumed - clearing here
      // would delete it the instant the resume button is rendered.
      if (!pendingResume) clearPersistedRun(slug);
      return;
    }
    if (isFinished) {
      clearPersistedRun(slug);
      return;
    }
    savePersistedRun({
      slug,
      totalQuestions: cert.questions.length,
      mode,
      quickExamSetup,
      customCount,
      selectedDomains,
      queue,
      pos,
      flagged: Array.from(flagged),
      results,
      picked,
      orderArrangement,
      matchAssign,
      hotspotPicks,
      answerLog,
      examEndsAt,
      examEnded,
      examPaused,
      elapsed,
      resultPoints,
    });
  }, [
    cert,
    slug,
    mode,
    pendingResume,
    quickExamSetup,
    customCount,
    selectedDomains,
    queue,
    pos,
    flagged,
    results,
    picked,
    orderArrangement,
    matchAssign,
    hotspotPicks,
    answerLog,
    examEndsAt,
    examEnded,
    examPaused,
    elapsed,
    resultPoints,
  ]);

  useEffect(() => {
    if (!user) {
      setPurchasesLoaded(true);
      return;
    }
    setPurchasesLoaded(false);
    getPurchasedCertificationIds(user.id)
      .then(setPurchasedIds)
      // Resolved either way: a failed lookup must not hold the screen
      // forever, it just means no purchase-based access is known.
      .finally(() => setPurchasesLoaded(true));
  }, [user, purchasesVersion]);

  // For a user who already has access, the mode-choice screen has nothing to
  // choose: the free card is only for people without access, so it
  // renders a "Choisis ton mode d'entraînement" heading above a single card,
  // and its "Démarrer l'examen" button starts a run with no chance to pick a
  // rubric. Go straight to the quick-exam modal instead, which is where the
  // question count and the rubric selector live. Not applied while a run is
  // waiting to be resumed - that offer has to stay reachable. No re-open
  // guard needed: closing the modal navigates back to /formations rather
  // than falling through to this screen.
  useEffect(() => {
    if (!cert || mode !== null || quickExamSetup || pendingResume) return;
    if (!hasProAccess()) return;
    setQuickExamSetup(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cert, mode, quickExamSetup, pendingResume, profile, purchasedIds]);

  // Direct-to-exam entry point (e.g. from the Dashboard's "Démarrer l'examen"
  // card button, which links here with ?mode=exam): skip the training/exam
  // choice screen, but still let the user pick the question count. No
  // `mode !== null` guard here - the initial-load effect above only checks
  // this same param on mount/slug-change, so revisiting the same slug with a
  // freshly-added ?mode=exam (e.g. clicking "Démarrer l'examen" again while
  // already on this page) wouldn't otherwise override a stale resumed
  // training session; this effect is what actually reacts to the param
  // changing, so it has to be able to override mode here instead.
  useEffect(() => {
    if (!cert || searchParams.get("mode") !== "exam") return;
    if (!hasProAccess()) return;
    // An explicit ?mode=exam supersedes a run left waiting to be resumed -
    // the user just asked for a fresh exam, so the offer to go back into the
    // old session shouldn't linger behind the quick-start modal.
    setPendingResume(null);
    setMode(null);
    setQuickExamSetup(true);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete("mode");
      return next;
    }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cert, mode, profile, purchasedIds, searchParams]);

  useCheckoutSuccessPoll(user, searchParams, setSearchParams, setPurchasedIds);

  const answeredCount = Object.keys(results).length;
  const total = cert?.questions.length ?? 0;
  // The number of questions in the current run: capped to the free quota for
  // non-Pro users, full bank for Pro. Free runs are repeatable and reshuffled.
  const runSize = queue.length;
  const finished = (runSize > 0 && answeredCount >= runSize) || examEnded;

  // Records the run's score once, the first time an exam-mode run finishes,
  // so it counts toward this certification's monthly points leaderboard
  // (see get_certification_monthly_leaderboard). Not tied to whether the
  // chrono was ever started: any completed exam-mode run counts.
  useEffect(() => {
    if (!cert || !user || mode !== "exam" || !finished || examResultRecorded.current) return;
    examResultRecorded.current = true;
    const correctCount = Object.values(results).filter(Boolean).length;
    const points = Object.values(resultPoints).reduce((sum, p) => sum + p, 0);
    recordExamResult(user.id, cert.id, correctCount, runSize, points).then(async (ok) => {
      if (!ok) return;
      // Once the run counts, is the person on this month's podium?
      const rank = await getMyCertificationRank(cert.id, "month");
      if (rank !== null && rank <= 3 && claimPodium(user.id, cert.id, rank)) setPodiumRank(rank);
    });
  }, [cert, user, mode, finished, results, resultPoints, runSize]);

  // The congratulation fades away by itself.
  useEffect(() => {
    if (podiumRank === null) return;
    const timer = setTimeout(() => setPodiumRank(null), 14000);
    return () => clearTimeout(timer);
  }, [podiumRank]);

  useEffect(() => {
    if (!cert || finished || mode === null || (mode === "exam" && examPaused)) return;
    const id = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAt.current) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, [cert, finished, mode, examPaused]);

  useEffect(() => {
    if (mode !== "exam" || examEnded || finished || !examEndsAt || examPaused) return;
    const id = setInterval(() => {
      const remaining = Math.max(0, Math.round((examEndsAt - Date.now()) / 1000));
      setExamRemaining(remaining);
      if (remaining <= 0) setExamEnded(true);
    }, 1000);
    return () => clearInterval(id);
  }, [mode, examEndsAt, examEnded, finished, examPaused]);

  // Pro access is granted either by the legacy account-wide admin override
  // (profile.plan) or by a per-certification Stripe purchase.
  function hasProAccess() {
    return profile?.plan === "pro" || (cert ? purchasedIds.has(cert.id) : false);
  }

  // Build a fresh, reshuffled run. Training/free runs never draw questions
  // flagged "exam only"; exam runs draw from the full bank. Non-Pro users get
  // a repeatable subset capped to the free quota; Pro users get the full
  // eligible pool, optionally capped to their chosen question count.
  function buildRunQueue(targetMode: "training" | "exam") {
    const eligible = (cert?.questions ?? [])
      .map((_, i) => i)
      .filter((i) => targetMode === "exam" || !cert?.questions[i].examOnly)
      .filter(
        (i) =>
          selectedDomains.length === 0 ||
          selectedDomains.includes(cert?.questions[i].domain ?? "")
      );
    const shuffled = eligible
      .map((i) => ({ i, r: Math.random() }))
      .sort((a, b) => a.r - b.r)
      .map(({ i }) => i);
    if (!hasProAccess()) return shuffled.slice(0, FREE_QUESTION_LIMIT);
    return customCount ? shuffled.slice(0, customCount) : shuffled;
  }

  // Returns the queue it just built. startExam needs the run's real length to
  // size the countdown, and reading `queue` back would give the pre-update
  // value - React hasn't re-rendered yet at that point.
  function resetRun(targetMode: "training" | "exam") {
    const nextQueue = buildRunQueue(targetMode);
    setQueue(nextQueue);
    setPos(0);
    setHistory([]);
    setFlagged(new Set());
    setResults({});
    setResultPoints({});
    setPicked([]);
    setAnswerLog({});
    setExpandedReview(new Set());
    setReviewErrorsOnly(false);
    setReviewPage(0);
    startedAt.current = Date.now();
    setElapsed(0);
    return nextQueue;
  }

  function logAnswer(qi: number, data: AnswerLog) {
    setAnswerLog((prev) => ({ ...prev, [qi]: data }));
  }

  function startTraining() {
    setPendingResume(null);
    resetRun("training");
    setQuickExamSetup(false);
    setMode("training");
  }

  // Exam mode starts untimed by default - the full countdown duration is
  // shown as a static preview, but the user answers at their own pace until
  // they choose to start the chrono (startExamTimer) to see if they'd
  // finish within the real exam's time limit.
  function startExam() {
    setPendingResume(null);
    // Sized from the queue actually built, not from `customCount ?? total`:
    // with a rubric filter on, the bank total over-states the run and the
    // countdown preview would promise more time than the exam is worth.
    const nextQueue = resetRun("exam");
    setExamEndsAt(null);
    setExamRemaining(nextQueue.length * EXAM_SECONDS_PER_QUESTION);
    setExamEnded(false);
    setExamPaused(false);
    setQuickExamSetup(false);
    setMode("exam");
    examResultRecorded.current = false;
  }

  function startExamTimer() {
    const duration = runSize * EXAM_SECONDS_PER_QUESTION;
    setExamEndsAt(Date.now() + duration * 1000);
    setExamRemaining(duration);
    setExamPaused(false);
  }

  // Pausing just stops the countdown interval (see the exam-timer effect);
  // resuming re-anchors examEndsAt on the frozen examRemaining so the clock
  // picks up exactly where it left off instead of jumping ahead by however
  // long the pause lasted.
  function toggleExamTimerPause() {
    if (examPaused) {
      setExamEndsAt(Date.now() + examRemaining * 1000);
      setExamPaused(false);
    } else {
      setExamPaused(true);
    }
  }

  function resetExamTimer() {
    const duration = runSize * EXAM_SECONDS_PER_QUESTION;
    setExamRemaining(duration);
    if (!examPaused) setExamEndsAt(Date.now() + duration * 1000);
  }

  // Waits on everything hasProAccess() reads, not just the question bank:
  // the session, the profile (plan === "pro") and the purchase lookup. Access
  // decides which screen renders, so answering before it is known flashed the
  // mode-choice screen - and for a Pro-plan user with no purchase row, it
  // flashed the *locked* card at someone who had paid.
  if (!cert || !authReady || !profileReady || !purchasesLoaded) {
    return (
      <section className="mx-auto max-w-3xl px-6 pt-10 pb-24 text-muted">
        Chargement…
      </section>
    );
  }

  const isPro = hasProAccess();
  const currentScore = Object.values(results).filter(Boolean).length;
  const currentPoints = Object.values(resultPoints).reduce((sum, p) => sum + p, 0);
  // Logged-in users land back on their Dashboard at /formations, not the
  // public marketing page, so the back link should say so.
  const backLabel = user ? t.quiz.backDashboard : t.quiz.back;

  function renderAnswerSummary(q: Question, log: AnswerLog | undefined) {
    const rowClass = (isRight: boolean) =>
      `rounded-lg border px-3 py-2 ${
        isRight ? "border-green/30 bg-green/5 text-ink/80" : "border-red-300 bg-red-50 text-red-600"
      }`;

    if (q.type === "order") {
      const order = log?.order ?? [];
      return (
        <div className="mt-3 space-y-1.5 text-sm">
          {(q.correctOrder ?? []).map((correctOptIdx, i) => {
            const userOptIdx = order[i];
            const isRight = userOptIdx === correctOptIdx;
            return (
              <div key={i} className={rowClass(isRight)}>
                <span className="font-medium text-ink/60">{i + 1}.</span>{" "}
                {userOptIdx !== undefined ? localize((q.options ?? [])[userOptIdx], lang) : "-"}
                {!isRight && (
                  <span className="mt-1 block text-xs font-medium text-green">
                    ✓ {localize((q.options ?? [])[correctOptIdx], lang)}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      );
    }

    if (q.type === "match") {
      return (
        <div className="mt-3 space-y-1.5 text-sm">
          {(q.targets ?? []).map((target, ti) => {
            const assigned = log?.match?.[ti] ?? null;
            const isRight = assigned === target.correctPoolIndex;
            return (
              <div key={ti} className={rowClass(isRight)}>
                <span className="font-medium text-ink/70">
                  {withCircledNumbers(localize(target.label, lang))}
                </span>
                {" -> "}
                {assigned !== null ? localize((q.pool ?? [])[assigned], lang) : t.quiz.dropHere}
                {!isRight && (
                  <span className="mt-1 block text-xs font-medium text-green">
                    ✓ {localize((q.pool ?? [])[target.correctPoolIndex], lang)}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      );
    }

    if (q.type === "hotspot") {
      return (
        <div className="mt-3 space-y-1.5 text-sm">
          {(q.blanks ?? []).map((blank, bi) => {
            const pick = log?.hotspot?.[bi] ?? null;
            const isRight = pick === blank.correctIndex;
            const labelText = blank.label ? localize(blank.label, lang) : "";
            const answerText = pick !== null ? localize(blank.options[pick], lang) : "…";
            const filled = labelText.includes("⬚")
              ? labelText.replace("⬚", answerText)
              : `${labelText} ${answerText}`.trim();
            return (
              <div key={bi} className={`${rowClass(isRight)} ${looksLikeCode(labelText) ? "font-mono text-[13px]" : ""}`}>
                {withCircledNumbers(filled)}
                {!isRight && (
                  <span className="mt-1 block text-xs font-medium text-green">
                    ✓ {localize(blank.options[blank.correctIndex], lang)}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      );
    }

    const picked = log?.picked ?? [];
    return (
      <div className="mt-3 space-y-1.5 text-sm">
        {(q.options ?? []).map((option, i) => {
          const isCorrect = (q.correctIndexes ?? []).includes(i);
          const isPicked = picked.includes(i);
          return (
            <div
              key={i}
              className={`rounded-lg border px-3 py-2 ${
                isCorrect
                  ? "border-green/30 bg-green/5 text-green"
                  : isPicked
                    ? "border-red-300 bg-red-50 text-red-600"
                    : "border-black/10 text-ink/70"
              }`}
            >
              {localize(option, lang)}
            </div>
          );
        })}
      </div>
    );
  }

  // How many questions each rubric actually holds in this bank. Drives both
  // the per-chip count and the exclusion of a rubric nothing is tagged with -
  // offering an empty one would silently produce a zero-question run.
  const domainCounts = new Map<string, number>();
  for (const q of cert.questions) {
    if (q.domain) domainCounts.set(q.domain, (domainCounts.get(q.domain) ?? 0) + 1);
  }
  const availableDomains = (CERTIFICATION_DOMAINS[slug] ?? []).filter(
    (d) => (domainCounts.get(d.key) ?? 0) > 0
  );

  // Changing the rubric selection changes the pool, so a count picked against
  // the previous one no longer means anything - reset it rather than show a
  // number the run won't honour.
  function toggleDomain(key: string) {
    setCustomCount(null);
    setSelectedDomains((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  }

  function clearDomains() {
    setCustomCount(null);
    setSelectedDomains([]);
  }

  // How many questions the current rubric selection actually offers. Empty
  // selection = the whole bank, which is the unfiltered behaviour.
  const domainPoolCount =
    selectedDomains.length === 0
      ? total
      : cert.questions.filter((q) => selectedDomains.includes(q.domain ?? "")).length;

  const questionCountSlider = isPro
    ? (() => {
        const stepValues = Array.from(
          { length: Math.ceil(domainPoolCount / 20) },
          (_, i) => Math.min((i + 1) * 20, domainPoolCount)
        );
        if (stepValues.length <= 1) return null;
        const sliderIndex =
          customCount === null
            ? stepValues.length - 1
            : Math.max(0, stepValues.findIndex((v) => v === customCount));
        return (
          <div className="mt-5">
            <div className="flex items-end justify-between gap-3">
              <span className="text-sm font-medium text-muted">{t.quiz.questionCountLabel}</span>
              <span className="font-display text-2xl leading-none font-semibold text-ink tabular-nums">
                {customCount === null ? domainPoolCount : customCount}
              </span>
            </div>
            <input
              type="range"
              min={0}
              max={stepValues.length - 1}
              step={1}
              value={sliderIndex}
              onChange={(e) => {
                const v = stepValues[Number(e.target.value)];
                setCustomCount(v >= domainPoolCount ? null : v);
              }}
              className="mt-3 h-2 w-full cursor-pointer accent-teal"
            />
            <div className="mt-1 flex justify-between text-[11px] text-muted tabular-nums">
              <span>{stepValues[0]}</span>
              <span>{domainPoolCount}</span>
            </div>
          </div>
        );
      })()
    : null;

  // Rubric choice: a selector that opens a floating list with a check box per
  // rubric. Rendered from this one definition. Hidden entirely while no
  // question carries a rubric, which is the state of the offline fallback
  // bank and of any certification not yet tagged.
  const pickBox = (on: boolean) => (
    <span
      className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-md border transition ${
        on ? "border-teal bg-teal text-white" : "border-black/25 bg-white"
      }`}
      aria-hidden="true"
    >
      {on && (
        <svg viewBox="0 0 24 24" fill="none" className="h-3 w-3">
          <path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </span>
  );
  const domainOptions =
    availableDomains.length > 0 ? (
      <div className="mt-6 text-left">
        <div className="relative">
          <button
            type="button"
            onClick={() => setDomainPickerOpen((v) => !v)}
            aria-expanded={domainPickerOpen}
            aria-haspopup="listbox"
            className={`flex w-full items-center justify-between gap-3 rounded-2xl border bg-white px-4 py-3 text-left shadow-sm transition ${
              domainPickerOpen ? "border-teal ring-2 ring-teal/20" : "border-black/12 hover:border-teal/50"
            }`}
          >
            <span className="min-w-0">
              <span className="block text-[11px] font-semibold tracking-wide text-teal-dark uppercase">
                {t.quiz.domainFilterLabel}
              </span>
              <span className="mt-0.5 block truncate text-sm font-semibold text-ink">
                {selectedDomains.length === 0
                  ? t.quiz.domainFilterAll
                  : availableDomains
                      .filter((d) => selectedDomains.includes(d.key))
                      .map((d) => localize(d.shortLabel, lang))
                      .join(", ")}
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-2">
              {selectedDomains.length > 0 && (
                <span className="rounded-full bg-teal/15 px-2 py-0.5 text-[11px] font-bold text-teal-dark">
                  {selectedDomains.length}
                </span>
              )}
              <svg
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
                className={`h-4 w-4 text-muted transition-transform ${domainPickerOpen ? "rotate-180" : ""}`}
              >
                <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </span>
          </button>

          {domainPickerOpen && (
            <>
              {/* Click anywhere else to close the list. */}
              <button
                type="button"
                aria-hidden="true"
                tabIndex={-1}
                onClick={() => setDomainPickerOpen(false)}
                className="fixed inset-0 z-20 cursor-default"
              />
              <DomainList>
                <li>
                  <button
                    type="button"
                    role="option"
                    aria-selected={selectedDomains.length === 0}
                    onClick={clearDomains}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-teal/[0.07] ${
                      selectedDomains.length === 0 ? "bg-teal/[0.08]" : ""
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-3">
                      {pickBox(selectedDomains.length === 0)}
                      <span className="truncate text-sm font-medium text-ink">{t.quiz.domainFilterAll}</span>
                    </span>
                    <span className="shrink-0 text-xs text-muted">{t.quiz.domainQuestionCount(total)}</span>
                  </button>
                </li>
                {availableDomains.map((d) => {
                  const on = selectedDomains.includes(d.key);
                  return (
                    <li key={d.key}>
                      <button
                        type="button"
                        role="option"
                        aria-selected={on}
                        onClick={() => toggleDomain(d.key)}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition hover:bg-teal/[0.07] ${
                          on ? "bg-teal/[0.08]" : ""
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          {pickBox(on)}
                          <span className="truncate text-sm font-medium text-ink">{localize(d.shortLabel, lang)}</span>
                        </span>
                        <span className="shrink-0 text-xs text-muted">
                          {t.quiz.domainQuestionCount(domainCounts.get(d.key) ?? 0)}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </DomainList>
            </>
          )}
        </div>

        <label className="mt-3 flex cursor-pointer items-center gap-2 text-xs text-muted">
          <input
            type="checkbox"
            checked={showDomain}
            onChange={toggleShowDomain}
            className="h-3.5 w-3.5 accent-teal"
          />
          {t.quiz.showDomainLabel}
        </label>
      </div>
    ) : null;

  if (mode === null && quickExamSetup) {
    const previewQuestion = cert.questions[queue[0] ?? 0];
    return (
      <>
        <section className="mx-auto max-w-3xl px-6 pt-10 pb-24">
          <BackLink to={certificationsPath(lang)} label={backLabel} />
          <div className="mt-6 flex items-center gap-3">
            <img src={CERT_LOGOS[slug] ?? lampasLogo} alt="" className="h-9 w-9 object-contain" />
            <h1 className="font-display text-2xl font-semibold text-ink">
              {localize(cert.name, lang)}
            </h1>
          </div>

          {previewQuestion && (
            <div className="mt-6 rounded-2xl border border-black/8 bg-white p-7 shadow-sm">
              <p className="whitespace-pre-line font-display text-base font-medium text-ink">
                {renderQuestionText(localize(previewQuestion.question, lang))}
              </p>
              {(previewQuestion.options ?? []).length > 0 && (
                <div className="mt-6 flex flex-col gap-3">
                  {(previewQuestion.options ?? []).map((option, i) => (
                    <div
                      key={i}
                      className="rounded-xl border border-black/10 px-4 py-3 text-left text-sm text-ink/80"
                    >
                      {localize(option, lang)}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>

        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4 backdrop-blur-sm"
          onClick={() => navigate(certificationsPath(lang))}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="course-scroll relative w-full max-w-md rounded-3xl border [@media(max-height:540px)]:max-h-[94vh] [@media(max-height:540px)]:overflow-y-auto border-black/8 bg-white shadow-2xl"
          >
            <div
              className="rounded-t-3xl px-6 pt-6 pb-5"
              style={{ background: `linear-gradient(120deg, ${accentOf(slug)}30 0%, ${accentOf(slug)}0d 60%, transparent 100%)` }}
            >
              <button
                type="button"
                onClick={() => navigate(certificationsPath(lang))}
                aria-label={backLabel}
                className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-black/10 bg-white text-ink shadow-sm transition hover:bg-black/[0.03]"
              >
                ✕
              </button>
              <div className="flex items-center gap-3 pr-10">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white shadow-sm">
                  <img src={CERT_LOGOS[slug] ?? lampasLogo} alt="" className="h-9 w-9 object-contain" />
                </span>
                <div className="min-w-0">
                  <h3 className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
                    {t.quiz.modeExamTitle}
                    {isPro && (
                      <span role="img" aria-label={lang === "fr" ? "Accès ouvert" : "Access open"} title={lang === "fr" ? "Accès ouvert" : "Access open"} className="flex h-5 w-5 items-center justify-center rounded-full bg-green" style={{ color: "#fff" }}>
                        <svg viewBox="0 0 24 24" fill="none" className="h-3 w-3" aria-hidden="true">
                          <path d="M5 12.5l4.5 4.5L19 7.5" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </span>
                    )}
                  </h3>
                  <p className="truncate text-sm font-medium text-ink/65">{localize(cert.name, lang)}</p>
                </div>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-muted">{t.quiz.modeExamDescShort}</p>
            </div>

            <div className="px-6 pb-2">
              {questionCountSlider}
              {domainOptions}
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-b-3xl border-t border-black/8 bg-black/[0.02] px-6 py-4">
              <p className="text-sm font-semibold text-ink">
                {USER_T[lang].examSetup.summary(
                  isPro ? (customCount ?? domainPoolCount) : queue.length,
                  selectedDomains.length
                )}
              </p>
              <button
                type="button"
                onClick={startExam}
                className="brand-gradient group inline-flex items-center gap-2 rounded-full py-2.5 pr-4 pl-6 text-sm font-semibold text-white transition hover:opacity-90"
              >
                {t.quiz.startExam}
                <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4 transition group-hover:translate-x-0.5" aria-hidden="true">
                  <path d="m6 17 5-5-5-5M13 17l5-5-5-5" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }

  if (mode === null) {
    return (
      <>
        <section className="mx-auto max-w-3xl px-6 pt-10 pb-24">
          <BackLink to={certificationsPath(lang)} label={backLabel} />
          <h1 className="mt-6 font-display text-2xl font-semibold text-ink">
            {t.quiz.modeSelectTitle}
          </h1>

          {pendingResume && (
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3 rounded-2xl border border-teal/25 bg-teal/5 px-5 py-4">
              {/* Names the mode and the progress: "resume" on its own left
                  the user guessing whether they were about to fall back into
                  the free run or the exam. */}
              <span className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-sm">
                <span className="text-muted">{t.quiz.resumeRunHint}</span>
                <span className="rounded-full border border-teal/30 bg-white px-3 py-1 text-xs font-semibold text-teal-dark">
                  {pendingResume.mode === "exam"
                    ? t.quiz.modeExamTitle
                    : t.quiz.modeTrainingTitle}
                </span>
                <span className="text-ink/80">
                  {Object.keys(results).length}/{queue.length} {t.quiz.answeredLabel}
                </span>
              </span>
              <button
                type="button"
                onClick={() => {
                  setQuickExamSetup(pendingResume.quickExamSetup);
                  setMode(pendingResume.mode);
                  setPendingResume(null);
                }}
                className="shrink-0 rounded-full border border-teal/40 bg-white px-5 py-2 text-sm font-medium text-teal-dark transition hover:bg-teal/5"
              >
                {t.quiz.resumeRun}
              </button>
            </div>
          )}

          <div
            className={`mt-6 grid grid-cols-1 gap-5 ${!isPro ? "sm:grid-cols-2" : "sm:max-w-sm"}`}
          >
            {/* Free (quota-limited) training, for anyone without access to this
                certification, signed in or not: the end of a course leads
                here to choose between the free questions and the paid exam. */}
            {!isPro && (
              <div className="flex h-full flex-col rounded-2xl border border-black/8 bg-white p-6 shadow-sm">
                <h3 className="font-display text-lg font-medium text-ink">
                  {t.quiz.modeTrainingTitle}
                  <span className="ml-2 text-sm font-normal text-muted">
                    {t.quiz.domainQuestionCount(Math.min(FREE_QUESTION_LIMIT, cert.questions.filter((q) => !q.examOnly).length))}
                  </span>
                </h3>
                <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                  {t.quiz.modeTrainingDesc}
                </p>
                <button
                  type="button"
                  onClick={startTraining}
                  className="brand-gradient mt-5 rounded-full px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90"
                >
                  {t.quiz.startTraining}
                </button>
              </div>
            )}

            <div className="flex h-full flex-col rounded-2xl border border-teal/25 bg-white p-6 shadow-sm">
              <h3 className="flex items-center gap-2 font-display text-lg font-medium text-ink">
                {t.quiz.modeExamTitle}
                <ClockIcon className="h-4 w-4 text-teal-dark" />
              </h3>
              <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                {t.quiz.modeExamDesc}
              </p>
              {isPro ? (
                <>
                  {questionCountSlider}
                  <div className="mt-5 flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={startExam}
                    className="shrink-0 rounded-full border border-teal/40 px-5 py-2.5 text-sm font-medium text-teal-dark transition hover:bg-teal/5"
                  >
                    {t.quiz.startExam}
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate(`/formations/${slug}/classement`)}
                    className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-green/40 bg-green/5 px-5 py-2.5 text-sm font-medium text-green transition hover:bg-green/10"
                  >
                    <TrophyIcon className="h-4 w-4" />
                    {t.quiz.viewLeaderboard}
                  </button>
                  </div>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => (user ? openUpgradeModal(slug) : openAuthModalForUpgrade(slug))}
                  className="brand-gradient mt-5 rounded-full px-5 py-2.5 text-sm font-medium text-white transition hover:opacity-90"
                >
                  {/* Logged out, we have no idea whether this visitor already
                      owns this certification - so don't assert they need to
                      unlock it. Once signed in, purchasedIds is known and
                      "unlock" is accurate. */}
                  {user ? t.quiz.modeExamLocked : t.quiz.modeExamSignIn}
                </button>
              )}
            </div>
          </div>
        </section>
      </>
    );
  }

  if (finished) {
    const points = currentPoints;
    // Score per rubric, weakest first - that is the actionable order: the top
    // row is what to revise. Built from the answers actually given, so a run
    // ended early only reports the rubrics it actually reached, and untagged
    // questions are simply left out rather than lumped into a bogus bucket.
    const domainTally = new Map<string, { correct: number; total: number }>();
    for (const [qi, correct] of Object.entries(results)) {
      const key = cert.questions[Number(qi)]?.domain;
      if (!key) continue;
      const row = domainTally.get(key) ?? { correct: 0, total: 0 };
      row.total += 1;
      if (correct) row.correct += 1;
      domainTally.set(key, row);
    }
    const domainBreakdown = [...domainTally.entries()]
      .flatMap(([key, row]) => {
        // A key the TypeScript taxonomy no longer knows about is dropped
        // rather than rendered raw - same degradation as the badge.
        const domain = findDomain(slug, key);
        return domain
          ? [
              {
                key,
                label: localize(domain.shortLabel, lang),
                ...row,
                pct: Math.round((row.correct / row.total) * 100),
              },
            ]
          : [];
      })
      .sort((a, b) => a.correct / a.total - b.correct / b.total);
    const ratio = runSize > 0 ? currentScore / runSize : 0;
    const officialPass = getOfficialPass(slug);
    const passed = mode === "exam" && ratio >= GOAL_RATIO;
    const doingWell = ratio >= GOAL_RATIO;

    const REVIEW_PAGE_SIZE = 5;
    const reviewIds = Object.keys(results)
      .map(Number)
      .sort((a, b) => a - b)
      .filter((qi) => !reviewErrorsOnly || !results[qi]);
    const reviewPageCount = Math.max(1, Math.ceil(reviewIds.length / REVIEW_PAGE_SIZE));
    const currentReviewPage = Math.min(reviewPage, reviewPageCount - 1);
    const pagedReviewIds = reviewIds.slice(
      currentReviewPage * REVIEW_PAGE_SIZE,
      (currentReviewPage + 1) * REVIEW_PAGE_SIZE
    );

    // Restarting jumps straight back into the same mode just finished
    // (a fresh, untimed exam run again, or a new training run) instead of
    // dropping back to the training/exam choice screen - the user already
    // made that choice for this session.
    function restartRun() {
      if (mode === "exam") {
        startExam();
      } else {
        startTraining();
      }
    }

    // Free run: the result and the blurred correction sit side by side, so the
    // person sees what they would unlock without scrolling.
    const showLockedReview = !isPro && mode !== "exam" && Object.keys(results).length > 0;

    return (
      <section className={`mx-auto px-6 py-10 text-center ${showLockedReview ? "max-w-5xl" : "max-w-2xl"}`}>
        {/* Back link lifted out of the card and flush with its left edge: sitting
            inside the p-10 padding it was inset twice over, and it cost the card
            a full row of height for a control that isn't part of the result. */}
        <div className="mb-4 text-left">
          <BackLink to={certificationsPath(lang)} label={backLabel} />
        </div>
        {podiumRank !== null && (
          <div className="mb-4">
            <PodiumBanner
              name={profile?.first_name ?? null}
              rank={podiumRank}
              certName={localize(cert.name, lang)}
              onClose={() => setPodiumRank(null)}
            />
          </div>
        )}
        <div className={showLockedReview ? "grid items-stretch gap-6 lg:grid-cols-2" : ""}>
        <div className="overflow-hidden rounded-3xl border border-black/8 bg-white text-left shadow-sm">
          {/* Verdict: the ring on the left (how much), the verdict and the
              score on the right (what it means). */}
          <div
            className={`flex flex-wrap items-center justify-center gap-x-5 gap-y-3 sm:justify-start ${showLockedReview ? "px-5 py-4 lg:flex-nowrap" : "px-7 py-7"}`}
            style={{
              background: `linear-gradient(120deg, ${
                (mode === "exam" ? passed : doingWell) ? "#1d9e7530" : accentOf(slug) + "30"
              } 0%, transparent 75%)`,
            }}
          >
            <ScoreRing
              pct={Math.round(ratio * 100)}
              goal={Math.round(GOAL_RATIO * 100)}
              className={showLockedReview ? "h-24 w-24 shrink-0" : "h-32 w-32"}
            />
            <div className="min-w-0 text-center sm:text-left">
              <span
                className={`inline-flex items-center rounded-full px-4 py-1.5 text-sm font-semibold ${
                  (mode === "exam" ? passed : doingWell)
                    ? "border border-green/30 bg-green/10 text-green"
                    : "border border-red-300 bg-red-50 text-red-600"
                }`}
              >
                {mode === "exam"
                  ? passed
                    ? t.quiz.trainingSuccess
                    : t.quiz.trainingFail
                  : doingWell
                    ? t.quiz.goalReached
                    : t.quiz.goalNotReached}
              </span>
              <p className={`font-display leading-none font-semibold text-ink tabular-nums ${showLockedReview ? "mt-2 text-3xl" : "mt-3 text-4xl"}`}>
                {currentScore}
                <span className={showLockedReview ? "text-xl text-muted" : "text-2xl text-muted"}> / {runSize}</span>
              </p>
              <p className="mt-1 text-sm text-muted">{t.quiz.finishedScore}</p>
              {mode === "exam" && (
                <p className="mt-2 text-xs font-medium text-muted">
                  {t.quiz.passThresholdNote(Math.round(GOAL_RATIO * 100))}
                </p>
              )}
            </div>
            {/* Points earned, on the right of the verdict (wraps under it on a
                narrow screen). */}
            <div className="flex flex-col items-stretch gap-3 sm:ml-auto">
              <div className="flex items-center gap-2.5 rounded-2xl border border-black/8 bg-white/70 px-3.5 py-2.5 shadow-sm">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl text-amber-ink">
                  <TrophyIcon className="h-6 w-6" />
                </span>
                <span>
                  <span className="block font-display text-2xl leading-tight font-semibold text-ink tabular-nums">
                    {formatNumber(points, lang)}
                  </span>
                  <span className="block text-[11px] text-muted">{t.quiz.finishedPoints}</span>
                </span>
              </div>
              {/* Side by side, the restart button joins the header so the
                  card does not need a row of its own for it. */}
              {showLockedReview && (
                <button
                  type="button"
                  onClick={restartRun}
                  className="brand-gradient rounded-full px-5 py-2 text-sm font-semibold text-white transition hover:opacity-90"
                >
                  {t.quiz.restart}
                </button>
              )}
            </div>
          </div>

          <div className={showLockedReview ? "px-4 pt-3 pb-4" : "px-7 pt-5 pb-7"}>
            {isPro && (
              <div className="grid grid-cols-2 gap-3 sm:max-w-[16rem] sm:grid-cols-1">
                <div className="flex items-center gap-3 rounded-2xl border border-black/8 bg-white px-3.5 py-3 shadow-sm">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-teal-dark">
                    <ClockIcon className="h-5 w-5" />
                  </span>
                  <span>
                    <span className="block font-display text-lg leading-tight font-semibold text-ink tabular-nums">
                      {formatTime(elapsed)}
                    </span>
                    <span className="block text-[11px] text-muted">{t.quiz.finishedTime}</span>
                  </span>
                </div>
              </div>
            )}

            {!isPro && (
              <p
                className={`mt-4 rounded-2xl border border-teal/25 bg-teal/5 px-4 py-3 text-sm leading-relaxed text-ink/80 ${
                  // Always one line from tablet width up; side by side the cards
                  // are half the page each, so the text shrinks to 10.5px to fit.
                  doingWell && !showLockedReview
                    ? ""
                    : "sm:text-center sm:text-[13px] sm:whitespace-nowrap lg:px-2 lg:text-[10.5px]"
                }`}
              >
                {doingWell ? t.quiz.quotaCongrats : t.quiz.quotaEncourage}
              </p>
            )}

            {mode === "exam" && officialPass !== null && (
              <p className="mt-4 text-[11px] leading-relaxed text-muted/80">
                ⓘ {t.quiz.officialPassNote(Math.round(officialPass * 100))}
              </p>
            )}

            {domainBreakdown.length > 0 && (
              <div className="mt-5">
                <p className="text-sm font-semibold text-muted">{t.quiz.domainBreakdownTitle}</p>
                {/* Weakest first (the order is the revision order); the two
                    lowest under the goal are flagged and, after an exam, link
                    to a run limited to that domain. The tick on each bar is
                    the goal. */}
                <ul className={`mt-3 ${showLockedReview ? "space-y-2.5" : "space-y-3"}`}>
                  {domainBreakdown.map((row, i) => {
                    const weak = i < 2 && row.pct < GOAL_RATIO * 100;
                    const tone =
                      row.pct >= GOAL_RATIO * 100 ? "bg-green" : row.pct >= 40 ? "bg-amber" : "bg-red-500";
                    return (
                      <li key={row.key}>
                        <div className="flex items-center justify-between gap-3 text-xs">
                          <span className="flex min-w-0 items-center gap-2">
                            <span className={`h-2 w-2 shrink-0 rounded-full ${tone}`} />
                            <span className="truncate font-medium text-ink">{row.label}</span>
                            {weak && (
                              <span className="shrink-0 rounded-full bg-amber/20 px-2 py-0.5 text-[10px] font-semibold text-amber-ink">
                                {USER_T[lang].insights.domainsWeakest}
                              </span>
                            )}
                          </span>
                          <span className="flex shrink-0 items-center gap-2.5">
                            {weak && mode === "exam" && (
                              <Link
                                to={`/formations/${slug}?mode=exam&domain=${encodeURIComponent(row.key)}`}
                                className="font-semibold text-teal-dark hover:underline"
                              >
                                {USER_T[lang].insights.revise}
                              </Link>
                            )}
                            <span className="text-muted">
                              {row.correct}/{row.total}
                            </span>
                            <span className="w-10 text-right font-semibold text-ink tabular-nums">{row.pct}%</span>
                          </span>
                        </div>
                        <div className="relative mt-1.5 h-1 rounded-full bg-black/[0.07]">
                          <div className={`h-full rounded-full ${tone}`} style={{ width: `${row.pct}%` }} />
                          <span
                            aria-hidden="true"
                            className="absolute -top-0.5 h-2 w-px bg-ink/50"
                            style={{ left: `${Math.round(GOAL_RATIO * 100)}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            <div className={`mt-8 flex flex-wrap items-center justify-center gap-3 border-t border-black/6 pt-6 ${showLockedReview ? "hidden" : ""}`}>
              <button
                type="button"
                onClick={restartRun}
                className="brand-gradient rounded-full px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
              >
                {t.quiz.restart}
              </button>
              {mode === "exam" && user && (
                <button
                  type="button"
                  onClick={() => setShareOpen(true)}
                  className="rounded-full border border-black/12 bg-white px-6 py-2.5 text-sm font-medium text-ink shadow-sm transition hover:bg-black/[0.04]"
                >
                  {USER_T[lang].share.button}
                </button>
              )}
              {mode === "exam" && (
                <button
                  type="button"
                  onClick={() => navigate(`/formations/${slug}/classement`)}
                  className="rounded-full border border-teal/40 bg-white px-6 py-2.5 text-sm font-medium text-teal-dark shadow-sm transition hover:bg-teal/5"
                >
                  {t.quiz.viewLeaderboard}
                </button>
              )}
            </div>
          </div>
        </div>

        {showLockedReview && (
          <LockedReview
            outcomes={Object.keys(results)
              .map(Number)
              .sort((x, y) => x - y)
              .map((qi) => results[qi])}
            onUnlock={() => (user ? openUpgradeModal(slug) : openAuthModalForUpgrade(slug))}
          />
        )}
        </div>

        {shareOpen && (
          <ShareResultModal
            certName={localize(cert.name, lang)}
            score={currentScore}
            total={runSize}
            goal={Math.round(GOAL_RATIO * 100)}
            firstName={profile?.first_name ?? null}
            avatarUrl={profile?.avatar_url ?? null}
            onClose={() => setShareOpen(false)}
          />
        )}

        {mode === "exam" && (
          <div className="mt-8 text-left">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-ink">{t.quiz.reviewTitle}</h2>
              {reviewPageCount > 1 && (
                <div className="flex items-center gap-3 text-sm">
                  <button
                    type="button"
                    onClick={() => setReviewPage((p) => Math.max(0, p - 1))}
                    disabled={currentReviewPage === 0}
                    className="rounded-full border border-black/10 px-4 py-1.5 text-xs font-medium text-ink transition hover:border-black/20 disabled:opacity-40"
                  >
                    {t.quiz.leaderboardPrev}
                  </button>
                  <span className="text-xs text-muted">
                    {t.quiz.leaderboardPageOf(currentReviewPage + 1, reviewPageCount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => setReviewPage((p) => Math.min(reviewPageCount - 1, p + 1))}
                    disabled={currentReviewPage >= reviewPageCount - 1}
                    className="rounded-full border border-black/10 px-4 py-1.5 text-xs font-medium text-ink transition hover:border-black/20 disabled:opacity-40"
                  >
                    {t.quiz.leaderboardNext}
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  setReviewErrorsOnly((v) => !v);
                  setReviewPage(0);
                }}
                className="rounded-full border border-black/10 px-4 py-1.5 text-xs font-medium text-ink transition hover:border-black/20"
              >
                {reviewErrorsOnly ? t.quiz.reviewAll : t.quiz.reviewErrorsOnly}
              </button>
            </div>
            <div className="space-y-2">
              {pagedReviewIds
                .map((qi) => {
                  const q = cert.questions[qi];
                  const correct = results[qi];
                  const isExpanded = expandedReview.has(qi);
                  return (
                    <div
                      key={qi}
                      className={`overflow-hidden rounded-2xl border border-l-4 border-black/8 bg-white shadow-sm transition hover:shadow-md ${
                        correct ? "border-l-green" : "border-l-red-400"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedReview((prev) => {
                            const next = new Set(prev);
                            if (next.has(qi)) next.delete(qi);
                            else next.add(qi);
                            return next;
                          })
                        }
                        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left text-sm"
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                              correct ? "bg-green/15 text-green" : "bg-red-100 text-red-600"
                            }`}
                          >
                            <svg viewBox="0 0 24 24" fill="none" className="h-3.5 w-3.5" aria-hidden="true">
                              <path
                                d={correct ? "M5 12.5l4.5 4.5L19 7.5" : "M6 6l12 12M18 6L6 18"}
                                stroke="currentColor"
                                strokeWidth="3"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                          </span>
                          {flagged.has(qi) && <span className="shrink-0">🚩</span>}
                          <span className="truncate font-medium text-ink">
                            {localize(q.question, lang)}
                          </span>
                        </span>
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          className={`h-4 w-4 shrink-0 text-muted transition-transform ${isExpanded ? "rotate-180" : ""}`}
                          aria-hidden="true"
                        >
                          <path d="M6 9l6 6 6-6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                      {isExpanded && (
                        <div className="border-t border-black/8 px-4 py-4">
                          {renderAnswerSummary(q, answerLog[qi])}
                          {q.explanation && (
                            <div className="mt-4 rounded-xl border border-teal/25 bg-teal/[0.06] p-4">
                              <p className="text-xs font-semibold uppercase tracking-wide text-teal-dark">
                                {t.quiz.explanationLabel}
                              </p>
                              <p className="mt-2 text-sm leading-relaxed text-ink/80">
                                {renderQuestionText(localize(q.explanation, lang))}
                              </p>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {!isPro && (
          <div className="mt-6 text-left">
            <p className="mb-4 text-center text-sm font-medium text-teal-dark">
              {t.quiz.quotaUnlockHint}
            </p>
            {user ? (
              <ProUpsell certName={localize(cert.name, lang)} certSlug={slug} />
            ) : (
              <AuthPanel afterFreeQuota />
            )}
          </div>
        )}
      </section>
    );
  }

  const qIndex = queue[pos];
  const question = cert.questions[qIndex];
  // A question that already has a recorded result is permanently locked in -
  // derived from `results` rather than tracked as separate state, so
  // navigating back to it (Previous) can never leave it in a re-answerable
  // state. Answering, then going back and picking a different answer to
  // "fix" a wrong one - after it already earned/lost its points - was
  // possible when `submitted` was its own mutable flag that Previous/Next/
  // Skip simply reset to false regardless of the destination question.
  const submitted = qIndex in results;

  // Reset the per-type interaction state (picked/order/match/hotspot) the
  // instant the current question changes, synchronously during render
  // rather than in a useEffect. An effect-based reset only takes effect
  // *after* this render already ran with the *previous* question's leftover
  // state, which crashes as soon as it indexes past the new question's
  // (shorter) options/targets/blanks - e.g. two "order" questions back-to-
  // back with different lengths. Local `current*` variables (not the bare
  // state) are what the JSX below reads, so this render is correct
  // immediately; the setters additionally persist it so later interactions/
  // re-renders stay in sync. Landing back on an already-submitted question
  // restores its logged answer instead of blanking it, so Previous shows
  // what was actually submitted rather than an empty/reshuffled question.
  let currentPicked = picked;
  let currentOrderArrangement = orderArrangement;
  let currentMatchAssign = matchAssign;
  let currentHotspotPicks = hotspotPicks;
  if (qIndexRef.current !== qIndex) {
    qIndexRef.current = qIndex;
    const log = answerLog[qIndex];
    currentPicked = log?.picked ?? [];
    if (question.type === "order") {
      currentOrderArrangement = log?.order ?? shuffledIndexes(question.options?.length ?? 0);
    }
    if (question.type === "match") {
      currentMatchAssign = log?.match ?? new Array(question.targets?.length ?? 0).fill(null);
    }
    if (question.type === "hotspot") {
      currentHotspotPicks = log?.hotspot ?? new Array(question.blanks?.length ?? 0).fill(null);
    }
    setPicked(currentPicked);
    setOrderArrangement(currentOrderArrangement);
    setMatchAssign(currentMatchAssign);
    setHotspotPicks(currentHotspotPicks);
    setDragPool(null);
  }

  const isMulti = (question.correctIndexes?.length ?? 0) > 1;
  const questionDomain = findDomain(slug, question.domain);
  const isFlagged = flagged.has(qIndex);
  // Once a flagged question has been answered, it's done - it stays
  // flagged (the user may still want to revisit it, e.g. to reread the
  // correction), but it no longer counts as something still "to treat":
  // the answer is locked in either way, so nothing is actually pending on
  // it anymore. Keeps the counter/priority-jump meaning "questions I still
  // need to answer" rather than "questions I ever flagged".
  const remainingFlagged = [...flagged].filter((qi) => !(qi in results)).length;

  function toggleOption(i: number) {
    if (submitted) return;
    if (isMulti) {
      // Cap selection at exactly the number of correct answers the question
      // calls for (the "Sélectionne N" hint) - picking more than that no
      // longer silently accumulates extra, unusable picks; deselect one
      // first to swap it for another.
      const maxPicks = question.correctIndexes?.length ?? 1;
      setPicked((prev) => {
        if (prev.includes(i)) return prev.filter((v) => v !== i);
        if (prev.length >= maxPicks) return prev;
        return [...prev, i];
      });
    } else {
      setPicked([i]);
      logAnswer(qIndex, { picked: [i] });
      commitAnswer([i]);
    }
  }

  async function commitResult(correct: boolean, earnedPoints: number) {
    setResults((prev) => ({ ...prev, [qIndex]: correct }));
    setResultPoints((prev) => ({ ...prev, [qIndex]: earnedPoints }));

    // Record the attempt for signed-in users (analytics only). Free questions are
    // repeatable per session and independent per certification, so nothing gates.
    if (user && supabase) {
      const { error } = await supabase.from("attempts").insert({
        user_id: user.id,
        question_id: question.id,
        is_correct: correct,
      });
      // Silent until now, which is how the offline-fallback bank could reject
      // every attempt (its ids are "sf-qN" strings, not uuids) while the
      // dashboard kept reporting "not started yet" with no clue why.
      if (error) {
        console.error("Failed to record attempt", {
          questionId: question.id,
          error,
        });
      }
    }
  }

  // Each correct sub-answer (a matched pick, a rightly-placed item, a
  // correctly-filled blank...) is worth POINTS_PER_CORRECT_ANSWER, credited
  // proportionally even when the question as a whole isn't fully correct.
  function commitAnswer(answer: number[]) {
    const correctIndexes = question.correctIndexes ?? [];
    const correctCount = answer.filter((a) => correctIndexes.includes(a)).length;
    commitResult(sameAnswers(answer, correctIndexes), correctCount * POINTS_PER_CORRECT_ANSWER);
  }

  // Validate the current question according to its type.
  function handleValidate() {
    if (question.type === "order") {
      const correctOrder = question.correctOrder ?? [];
      const correctCount = orderArrangement.filter((v, i) => v === correctOrder[i]).length;
      logAnswer(qIndex, { order: orderArrangement });
      commitResult(
        arraysEqualInOrder(orderArrangement, correctOrder),
        correctCount * POINTS_PER_CORRECT_ANSWER
      );
    } else if (question.type === "match") {
      const targets = question.targets ?? [];
      const correctCount = targets.filter((tg, i) => matchAssign[i] === tg.correctPoolIndex).length;
      logAnswer(qIndex, { match: matchAssign });
      commitResult(correctCount === targets.length, correctCount * POINTS_PER_CORRECT_ANSWER);
    } else if (question.type === "hotspot") {
      const blanks = question.blanks ?? [];
      const correctCount = blanks.filter((bl, i) => hotspotPicks[i] === bl.correctIndex).length;
      logAnswer(qIndex, { hotspot: hotspotPicks });
      commitResult(correctCount === blanks.length, correctCount * POINTS_PER_CORRECT_ANSWER);
    } else {
      logAnswer(qIndex, { picked: currentPicked });
      commitAnswer(currentPicked);
    }
  }

  function assignTarget(targetIndex: number, poolIndex: number | null) {
    setMatchAssign((prev) => prev.map((v, i) => (i === targetIndex ? poolIndex : v)));
  }

  const canValidate =
    question.type === "order"
      ? true
      : question.type === "match"
        ? matchAssign.length > 0 && matchAssign.every((v) => v !== null)
        : question.type === "hotspot"
          ? hotspotPicks.length > 0 && hotspotPicks.every((v) => v !== null)
          : currentPicked.length === (question.correctIndexes?.length ?? 1);

  const needsValidateButton =
    isMulti ||
    question.type === "order" ||
    question.type === "match" ||
    question.type === "hotspot";

  function goToNextInQueue() {
    setHistory((h) => [...h, qIndex]);
    setPos((p) => {
      if (p + 1 < queue.length) return p + 1;
      // Ran off the end of the queue - this happens after jumping into a
      // batch of flagged/skipped questions parked there (skip moves a
      // question to the end of the queue) and finishing the last of them.
      // Loop back to the first still-unanswered question instead of
      // getting stuck at the last position, so reviewing flagged questions
      // always hands control back to whatever's left rather than stalling.
      const nextUnanswered = queue.findIndex((qi) => results[qi] === undefined);
      return nextUnanswered !== -1 ? nextUnanswered : p;
    });
  }

  function handleNext() {
    // The answered question stays behind; advance the pointer.
    goToNextInQueue();
  }

  function handlePrevious() {
    // `pos` alone can't be trusted to "step back" - Skip never advances it
    // (it reorders `queue` in place instead), so the last-visited question
    // has to be re-located by its index rather than by restoring a raw
    // `pos` number, which may no longer point at the same question.
    setHistory((h) => {
      if (h.length === 0) return h;
      const prevQIndex = h[h.length - 1];
      const idx = queue.indexOf(prevQIndex);
      if (idx !== -1) setPos(idx);
      return h.slice(0, -1);
    });
  }

  function handleSkip() {
    // Move the current question to the end of the queue and flag it for review.
    setHistory((h) => [...h, qIndex]);
    setFlagged((prev) => new Set(prev).add(qIndex));
    setQueue((prev) => {
      const next = [...prev];
      const [current] = next.splice(pos, 1);
      next.push(current);
      return next;
    });
    // Removing-then-re-appending the *last* question is a no-op (it lands
    // right back in the same spot), which silently redisplays the same
    // question instead of skipping it. Wrap back to the front of the queue
    // in that case so Skip always actually moves to a different question.
    setPos((p) => (p >= queue.length - 1 ? 0 : p));
  }

  function toggleFlag() {
    setFlagged((prev) => {
      const next = new Set(prev);
      if (next.has(qIndex)) next.delete(qIndex);
      else next.add(qIndex);
      return next;
    });
  }

  // Jumps straight to the first flagged-and-still-unanswered question in
  // the queue, matching what the counter it's attached to actually counts
  // (see remainingFlagged) - a flagged question that's already been
  // answered has nothing left to "treat", so it's not a jump target here.
  // The current question is pushed onto history first so Previous can
  // still step back to it.
  function goToFirstFlagged() {
    const targetQIndex = queue.find((qi) => flagged.has(qi) && !(qi in results));
    if (targetQIndex === undefined) return;
    const idx = queue.indexOf(targetQIndex);
    if (idx === -1 || idx === pos) return;
    setHistory((h) => [...h, qIndex]);
    setPos(idx);
  }

  return (
    <section className="mx-auto max-w-4xl px-6 pt-4 pb-24">
      <BackLink to={certificationsPath(lang)} label={backLabel} />

      <div className="mt-4 flex w-full min-w-0 flex-wrap items-center justify-between gap-4 border-b border-black/[0.06] pb-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <img
            src={CERT_LOGOS[slug] ?? lampasLogo}
            alt=""
            className="h-8 w-8 object-contain"
          />
          <h1 className="flex flex-wrap items-baseline gap-x-1.5 font-display text-base font-semibold leading-tight text-ink">
            {localize(cert.name, lang)}
            <span className="text-[11px] font-medium uppercase tracking-wide text-muted">
              · {mode === "exam" ? t.quiz.modeExamTitle : t.quiz.modeTrainingTitle}
            </span>
          </h1>
        </div>

        <div className="flex max-w-full flex-nowrap items-center gap-2.5 overflow-x-auto">
          {mode === "exam" && examEndsAt ? (
            <>
              <span
                className={`inline-block min-w-[4rem] rounded-full border px-2.5 py-1.5 text-center text-xs font-medium tabular-nums shadow-sm ${
                  examRemaining <= 60
                    ? "border-red-300 bg-red-50 text-red-600"
                    : "border-black/10 bg-white text-muted"
                }`}
                title={t.quiz.examTimeLeft}
              >
                {formatTime(examRemaining)}
              </span>
              <button
                type="button"
                onClick={toggleExamTimerPause}
                title={examPaused ? t.quiz.resumeExamTimer : t.quiz.pauseExamTimer}
                aria-label={examPaused ? t.quiz.resumeExamTimer : t.quiz.pauseExamTimer}
                className="min-w-[2.25rem] rounded-full border border-black/10 bg-white px-2.5 py-1.5 text-xs font-medium text-ink shadow-sm transition hover:border-black/20 hover:bg-black/[0.02]"
              >
                {examPaused ? "▶" : "⏸"}
              </button>
              <button
                type="button"
                onClick={resetExamTimer}
                title={t.quiz.resetExamTimer}
                aria-label={t.quiz.resetExamTimer}
                className="rounded-full border border-black/10 bg-white px-2.5 py-1.5 text-xs font-medium text-ink shadow-sm transition hover:border-black/20 hover:bg-black/[0.02]"
              >
                ↺
              </button>
            </>
          ) : mode === "exam" ? (
            <button
              type="button"
              onClick={startExamTimer}
              className="brand-gradient rounded-full px-3 py-1.5 text-xs font-medium text-white transition hover:opacity-90"
            >
              {t.quiz.startExamTimer}
            </button>
          ) : (
            isPro && (
              <span className="inline-block min-w-[4rem] rounded-full border border-black/10 bg-white px-2.5 py-1.5 text-center text-xs tabular-nums text-muted shadow-sm">
                {formatTime(elapsed)}
              </span>
            )
          )}
          {mode === "exam" && (
            <button
              type="button"
              onClick={() => setExamEnded(true)}
              className="rounded-full border border-black/10 bg-white px-2.5 py-1.5 text-xs font-medium text-ink shadow-sm transition hover:border-black/20 hover:bg-black/[0.02]"
            >
              {t.quiz.endExam}
            </button>
          )}
          <div className="brand-gradient flex items-center gap-1.5 rounded-full px-3 py-1.5 text-white">
            <span className="font-display text-sm font-semibold leading-none">
              {currentPoints}
            </span>
            <span className="text-[11px] font-medium uppercase tracking-wide opacity-90">
              {currentPoints === 0 ? t.quiz.score.replace(/s$/, "") : t.quiz.score}
            </span>
          </div>
        </div>
      </div>

      <div className="mx-auto mt-3 flex w-full max-w-3xl flex-wrap items-center justify-between gap-2 text-xs font-medium text-muted">
        <span>
          {answeredCount}/{runSize} {t.quiz.answeredLabel}
        </span>
        {remainingFlagged > 0 && (
          <button
            type="button"
            onClick={goToFirstFlagged}
            className="font-medium text-amber underline decoration-amber/40 underline-offset-2 transition hover:text-amber/80"
          >
            {t.quiz.reviewFlagged(remainingFlagged)}
          </button>
        )}
      </div>

      <div className="mx-auto mt-1.5 h-1 w-full max-w-3xl overflow-hidden rounded-full bg-black/[0.06]">
        <motion.div
          className="brand-gradient h-full rounded-full"
          animate={{ width: `${runSize > 0 ? (answeredCount / runSize) * 100 : 0}%` }}
          transition={{ type: "spring", stiffness: 120, damping: 20 }}
        />
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={qIndex}
          initial={{ opacity: 0, x: 24 }}
          animate={{ opacity: 1, x: 0 }}
          // pointerEvents: "none" during exit so a click that lands in the
          // ~0.25s window while the outgoing card is still fading out can't
          // hit its (about to be stale) buttons - e.g. rapidly clicking
          // "Passer" again right as the previous click's exit animation
          // starts, which otherwise can silently do nothing.
          exit={{ opacity: 0, x: -24, pointerEvents: "none" }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="mt-5 rounded-2xl border border-black/8 bg-white p-7 pt-3 shadow-[0_1px_2px_rgba(20,20,43,0.04),0_8px_24px_-12px_rgba(20,20,43,0.12)] sm:p-8 sm:pt-4"
        >
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
              <p className="text-base font-semibold tracking-wide text-teal-dark">
                {t.quiz.questionOf(pos + 1, runSize)}
              </p>
              {/* Neutral grey rather than the teal of the type hints just
                  below: this labels where the question comes from, it is not
                  an instruction about how to answer it. Training always shows
                  it; an exam hides it unless the user opted in, since the real
                  exam never tells you which domain a question belongs to. */}
              {questionDomain && (mode === "training" || showDomain) && (
                <span className="inline-flex items-center rounded-full border border-black/10 bg-black/[0.03] px-2.5 py-1 text-[11px] font-medium text-muted">
                  {localize(questionDomain.shortLabel, lang)}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={toggleFlag}
              title={isFlagged ? t.quiz.unflag : t.quiz.flag}
              aria-pressed={isFlagged}
              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 shadow-sm transition ${
                isFlagged
                  ? "border-amber bg-amber/10 text-amber"
                  : "border-ink/40 bg-ink/5 text-ink hover:border-ink/70 hover:bg-ink/10"
              }`}
            >
              <span className="text-sm leading-none">{isFlagged ? "🚩" : "⚑"}</span>
            </button>
          </div>
          {question.image && (
            <img
              src={question.image}
              alt=""
              className="mt-3 mb-4 w-full max-w-xl rounded-xl border border-black/8"
            />
          )}
          <p className="mt-3 max-w-[48rem] whitespace-pre-line font-display text-base font-medium leading-snug text-ink">
            {renderQuestionText(localize(question.question, lang))}
          </p>
          {isFlagged && (
            <p className="mt-1 text-xs font-medium text-amber">
              {submitted ? t.quiz.flaggedAnsweredNotice : t.quiz.flaggedNotice}
            </p>
          )}
          {isMulti && (
            <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-teal/25 bg-teal/[0.08] px-3.5 py-1.5 text-xs font-semibold tracking-wide text-teal-dark">
              <span className="text-sm">☑</span>
              {t.quiz.selectAnswers} {question.correctIndexes?.length ?? 0}
            </div>
          )}
          {question.type === "order" && (
            <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-teal/25 bg-teal/[0.08] px-3.5 py-1.5 text-xs font-semibold tracking-wide text-teal-dark">
              <span className="text-sm">⇅</span>
              {t.quiz.dragHint}
            </div>
          )}
          {question.type === "match" && (
            <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-teal/25 bg-teal/[0.08] px-3.5 py-1.5 text-xs font-semibold tracking-wide text-teal-dark">
              <span className="text-sm">›</span>
              {t.quiz.matchHint}
            </div>
          )}
          {question.type === "hotspot" && (
            <div className="mt-3 inline-flex items-center gap-2 rounded-full border border-teal/25 bg-teal/[0.08] px-3.5 py-1.5 text-xs font-semibold tracking-wide text-teal-dark">
              <span className="text-sm">▾</span>
              {t.quiz.hotspotHint}
            </div>
          )}

          {question.type === "match" ? (
            <div className="mt-6 space-y-6">
              <div className="flex flex-wrap gap-2">
                {(question.pool ?? []).map((item, pi) => {
                  // Already assigned to a target - drop it from the pool so
                  // it can't be dragged onto a second target, and so the
                  // pool only ever shows what's still up for grabs.
                  if (currentMatchAssign.includes(pi)) return null;
                  return (
                  // A plain <div> rather than a <button> - native drag-and-drop on
                  // form controls (<button>/<input>) renders a blank/transparent
                  // drag ghost in several browsers, since the OS-native widget
                  // chrome interferes with the snapshot the browser captures for
                  // the cursor to carry.
                  <div
                    key={localize(item, lang)}
                    role="button"
                    tabIndex={submitted ? -1 : 0}
                    draggable={!submitted}
                    onDragStart={() => setDragPool(pi)}
                    onDragEnd={() => setDragPool(null)}
                    onClick={() => {
                      if (submitted) return;
                      setDragPool((cur) => (cur === pi ? null : pi));
                    }}
                    onKeyDown={(e) => {
                      if (submitted) return;
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setDragPool((cur) => (cur === pi ? null : pi));
                      }
                    }}
                    className={`select-none rounded-lg border px-3 py-2 text-sm font-medium transition ${
                      dragPool === pi
                        ? "border-teal bg-teal/10 text-ink"
                        : "border-black/10 bg-white text-ink/80 hover:border-teal/30"
                    } ${submitted ? "opacity-60" : "cursor-grab active:cursor-grabbing"}`}
                  >
                    {withCircledNumbers(localize(item, lang))}
                  </div>
                  );
                })}
              </div>
              <div className="space-y-3">
                {(question.targets ?? []).map((target, ti) => {
                  const assigned = currentMatchAssign[ti];
                  const isRight = submitted && assigned === target.correctPoolIndex;
                  const isWrong = submitted && !isRight;
                  return (
                    <div
                      key={localize(target.label, lang)}
                      onDragOver={(e) => {
                        if (!submitted) e.preventDefault();
                      }}
                      onDrop={() => {
                        if (submitted || dragPool === null) return;
                        assignTarget(ti, dragPool);
                        setDragPool(null);
                      }}
                      onClick={() => {
                        if (submitted) return;
                        if (dragPool !== null) {
                          assignTarget(ti, dragPool);
                          setDragPool(null);
                        } else if (assigned !== null) {
                          assignTarget(ti, null);
                        }
                      }}
                      className={`flex flex-col gap-1.5 rounded-xl border px-4 py-3 transition sm:flex-row sm:items-center sm:gap-2 ${
                        submitted
                          ? isRight
                            ? "border-green/40 bg-green/10"
                            : "border-red-400/50 bg-red-50"
                          : dragPool !== null
                            ? "cursor-pointer border-dashed border-teal/50 bg-teal/[0.04]"
                            : "border-black/10 bg-white"
                      }`}
                    >
                      <span className="text-sm font-medium text-ink/70 sm:w-1/3">
                        {withCircledNumbers(localize(target.label, lang))}
                      </span>
                      <span
                        className={`flex flex-1 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm ${
                          assigned !== null
                            ? isWrong
                              ? "border-red-300 bg-white text-red-600"
                              : "border-teal/30 bg-white text-ink"
                            : "border-dashed border-black/15 bg-black/[0.02] text-muted"
                        }`}
                      >
                        <span>
                          {assigned !== null
                            ? localize((question.pool ?? [])[assigned], lang)
                            : t.quiz.dropHere}
                        </span>
                        {assigned !== null && !submitted && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              assignTarget(ti, null);
                            }}
                            title={t.quiz.removeMatch}
                            aria-label={t.quiz.removeMatch}
                            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-ink/40 transition hover:bg-black/[0.06] hover:text-ink"
                          >
                            ×
                          </button>
                        )}
                      </span>
                      {isWrong && (
                        <span className="text-xs font-medium text-green sm:w-1/4">
                          ✓ {localize((question.pool ?? [])[target.correctPoolIndex], lang)}
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ) : question.type === "hotspot" ? (
            (() => {
              const blanks = question.blanks ?? [];
              const renderSelect = (bi: number, code: boolean) => {
                const pick = currentHotspotPicks[bi];
                const isRight = submitted && pick === blanks[bi].correctIndex;
                return (
                  <CustomSelect
                    options={blanks[bi].options.map((opt) => localize(opt, lang))}
                    value={pick}
                    disabled={submitted}
                    placeholder={t.quiz.choosePlaceholder}
                    onChange={(index) =>
                      setHotspotPicks((prev) => prev.map((v, i) => (i === bi ? index : v)))
                    }
                    className="inline-block w-auto min-w-[10rem] max-w-full align-middle"
                    triggerClassName={`${code ? "font-mono text-[12px]" : ""} ${
                      submitted
                        ? isRight
                          ? "border-green/40 bg-green/10 text-green"
                          : "border-red-400/50 bg-red-50 text-red-600"
                        : "border-black/15 bg-white text-ink"
                    }`}
                    optionsClassName={code ? "font-mono text-[12px]" : ""}
                  />
                );
              };

              // When every blank is a fragment of the same formula (e.g. a
              // DAX expression split across several dropdowns), render them
              // all on one continuous line instead of one boxed row each.
              // Fragments are short and don't end with a sentence period;
              // full statements (even ones that reference a bracketed
              // column, like "[Accounts] montre ... l'année.") do, so they
              // keep their own row instead of being merged together.
              const blankLabels = blanks.map((b) => (b.label ? localize(b.label, lang) : ""));
              const allFormula =
                blanks.length > 1 &&
                blankLabels.every((text) => !text.trim().endsWith(".")) &&
                blankLabels.some((text) => looksLikeCode(text));

              if (allFormula) {
                const anyWrong = submitted && blanks.some((b, bi) => currentHotspotPicks[bi] !== b.correctIndex);
                return (
                  <div className="mt-6 rounded-xl border border-black/8 bg-white px-4 py-4">
                    <div className="flex flex-wrap items-center gap-x-1.5 gap-y-2 font-mono text-[13px] tracking-tight text-ink/80">
                      {blanks.map((blank, bi) => {
                        const labelText = blank.label ? localize(blank.label, lang) : "";
                        const [before, after] = labelText.includes("⬚")
                          ? labelText.split("⬚")
                          : [labelText, null];
                        return (
                          <Fragment key={bi}>
                            {before && <span>{withCircledNumbers(before)}</span>}
                            {renderSelect(bi, true)}
                            {after && <span>{withCircledNumbers(after)}</span>}
                          </Fragment>
                        );
                      })}
                    </div>
                    {anyWrong && (
                      <div className="mt-3 space-y-1">
                        {blanks.map(
                          (blank, bi) =>
                            currentHotspotPicks[bi] !== blank.correctIndex && (
                              <p key={bi} className="text-xs font-medium text-green">
                                ✓ {localize(blank.options[blank.correctIndex], lang)}
                              </p>
                            )
                        )}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <div className="mt-6 space-y-3">
                  {blanks.map((blank, bi) => {
                    const pick = currentHotspotPicks[bi];
                    const isRight = submitted && pick === blank.correctIndex;
                    const isWrong = submitted && !isRight;
                    const labelText = blank.label ? localize(blank.label, lang) : "";
                    const code = looksLikeCode(labelText);
                    const [before, after] = labelText.includes("⬚")
                      ? labelText.split("⬚")
                      : [labelText, null];
                    return (
                      <div
                        key={bi}
                        className="flex flex-col gap-1.5 rounded-xl border border-black/8 bg-white px-4 py-3"
                      >
                        <div
                          className={`flex flex-wrap items-center gap-2 ${
                            code ? "font-mono text-[13px] tracking-tight" : "text-sm"
                          } text-ink/80`}
                        >
                          {before && <span>{withCircledNumbers(before)}</span>}
                          {renderSelect(bi, code)}
                          {after && <span>{withCircledNumbers(after)}</span>}
                        </div>
                        {isWrong && (
                          <span className="text-xs font-medium text-green">
                            ✓ {localize(blank.options[blank.correctIndex], lang)}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })()
          ) : question.type === "order" ? (
            <Reorder.Group
              axis="y"
              values={currentOrderArrangement}
              onReorder={setOrderArrangement}
              className="mt-6 flex flex-col gap-3"
            >
              {currentOrderArrangement.map((optIdx, position) => {
                const isCorrectPos = submitted && question.correctOrder?.[position] === optIdx;
                const isWrongPos = submitted && !isCorrectPos;
                const label = localize((question.options ?? [])[optIdx], lang);

                return (
                  <Reorder.Item
                    key={optIdx}
                    value={optIdx}
                    drag={!submitted}
                    whileDrag={{ scale: 1.02, boxShadow: "0 8px 24px rgba(0,0,0,0.12)" }}
                    className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-sm transition ${
                      submitted
                        ? isCorrectPos
                          ? "border-green/40 bg-green/10 text-green"
                          : "border-red-400/50 bg-red-50 text-red-600"
                        : "cursor-grab border-black/10 bg-white text-ink/80 active:cursor-grabbing"
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                        isWrongPos ? "bg-red-100 text-red-600" : "bg-black/5 text-ink/60"
                      }`}
                    >
                      {position + 1}
                    </span>
                    <span className={`flex-1 ${looksLikeCode(label) ? "font-mono text-[13px] tracking-tight" : ""}`}>
                      {label}
                    </span>
                    {!submitted && (
                      <span className="text-muted" aria-hidden="true">
                        ⠿
                      </span>
                    )}
                  </Reorder.Item>
                );
              })}
            </Reorder.Group>
          ) : (
            <div className="mt-6 flex flex-col gap-2.5">
              {(question.options ?? []).map((option, i) => {
                const isCorrect = (question.correctIndexes ?? []).includes(i);
                const isPicked = currentPicked.includes(i);
                const label = localize(option, lang);
                const letter = String.fromCharCode(65 + i);

                return (
                  <motion.button
                    key={label}
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => toggleOption(i)}
                    disabled={submitted}
                    className={`flex items-center gap-3.5 rounded-xl border px-4 py-3 text-left text-[13px] transition ${
                      submitted && isCorrect
                        ? "border-green/40 bg-green/10 text-green"
                        : submitted && isPicked
                          ? "border-red-400/50 bg-red-50 text-red-600"
                          : !submitted && isPicked
                            ? "border-teal/50 bg-teal/10 text-ink"
                            : "border-black/10 bg-white text-ink/80 hover:border-teal/30 hover:bg-black/[0.02]"
                    }`}
                  >
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                        submitted && isCorrect
                          ? "bg-green/20 text-green"
                          : submitted && isPicked
                            ? "bg-red-100 text-red-600"
                            : !submitted && isPicked
                              ? "bg-teal/20 text-teal-dark"
                              : "bg-black/[0.04] text-muted"
                      }`}
                    >
                      {letter}
                    </span>
                    <span
                      className={
                        looksLikeCode(label) ? "font-mono text-[13px] tracking-tight" : ""
                      }
                    >
                      {label}
                    </span>
                    {submitted && (isCorrect || isPicked) && (
                      <span className="ml-auto shrink-0 text-base leading-none">
                        {isCorrect ? "✓" : "✕"}
                      </span>
                    )}
                  </motion.button>
                );
              })}
            </div>
          )}

          {!submitted && (
            <div className="mt-5 flex flex-wrap items-center gap-3">
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={handlePrevious}
                  className="rounded-full border border-teal/40 px-4 py-1.5 text-xs font-medium text-teal-dark transition hover:bg-teal/5"
                >
                  {t.quiz.previous}
                </button>
              )}
              {needsValidateButton && (
                <button
                  type="button"
                  onClick={handleValidate}
                  disabled={!canValidate}
                  className="brand-gradient rounded-full px-4 py-1.5 text-xs font-medium text-white transition hover:opacity-90 disabled:opacity-40"
                >
                  {question.type === "order" ? t.quiz.validateOrder : t.quiz.validate}
                </button>
              )}
              <button
                type="button"
                onClick={handleSkip}
                className="rounded-full border border-teal/40 px-4 py-1.5 text-xs font-medium text-teal-dark transition hover:bg-teal/5"
              >
                {t.quiz.skip}
              </button>
            </div>
          )}

          {submitted && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="mt-3"
            >
              {results[qIndex] === false && question.explanation && (
                <div className="rounded-2xl border border-red-100 bg-red-50/50 px-6 py-4">
                  <p className="text-xs font-semibold uppercase tracking-wide text-red-600">
                    {t.quiz.explanationLabel}
                  </p>
                  <p className="mt-2 text-sm leading-relaxed text-ink/80">
                    {renderQuestionText(localize(question.explanation, lang))}
                  </p>
                </div>
              )}
              <div className="mt-4 flex flex-wrap items-center gap-3">
                {history.length > 0 && (
                  <button
                    type="button"
                    onClick={handlePrevious}
                    className="rounded-full border border-teal/40 px-4 py-1.5 text-xs font-medium text-teal-dark transition hover:bg-teal/5"
                  >
                    {t.quiz.previous}
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleNext}
                  className="brand-gradient rounded-full px-4 py-1.5 text-xs font-medium text-white transition hover:opacity-90"
                >
                  {t.quiz.next}
                </button>
              </div>
            </motion.div>
          )}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
