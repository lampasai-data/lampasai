import { supabase } from "./supabase";
import { readProgress, readQuizResults, type QuizResults } from "./courses";

// Course progress on the account (table course_progress, migration 064). The
// browser keeps its copy (lib/courses.ts) so the course works offline and
// instantly; this file merges it with the account's copy when a signed-in
// learner opens a course, and writes changes back shortly after they happen.

type Remote = { last_step: string | null; seen: string[]; quiz_results: QuizResults };

const progressKey = (slug: string) => `lampasai-course-${slug}`;
const quizKey = (slug: string) => `lampasai-course-${slug}-quiz`;

/** Best of both: steps seen anywhere, best score per quiz, and the local position if there is one. */
function merge(slug: string, remote: Remote | null) {
  const local = readProgress(slug);
  const seen = [...new Set([...(local?.seen ?? []), ...(remote?.seen ?? [])])];
  const quiz: QuizResults = { ...(remote?.quiz_results ?? {}) };
  for (const [id, r] of Object.entries(readQuizResults(slug))) {
    if (!quiz[id] || r.score > quiz[id].score) quiz[id] = r;
  }
  const last = local?.last ?? remote?.last_step ?? null;
  return { seen, quiz, last };
}

// Shared computers (a university room): the progress kept in this browser
// belongs to one account. When another one signs in, it is dropped rather than
// merged into theirs; its owner's copy is safe on their account.
const OWNER_KEY = "lampasai-course-owner";
export function claimLocalProgress(userId: string) {
  try {
    const owner = localStorage.getItem(OWNER_KEY);
    if (owner === userId) return;
    if (owner) {
      for (const k of Object.keys(localStorage)) {
        if (/^lampasai-course-(?!outline)/.test(k)) localStorage.removeItem(k);
      }
    }
    localStorage.setItem(OWNER_KEY, userId);
  } catch {
    // storage unavailable: nothing to mix up
  }
}

/** Steps seen in each course and lab, from the account. */
export async function remoteSeen(userId: string): Promise<Record<string, string[]>> {
  if (!supabase) return {};
  const { data } = await supabase.from("course_progress").select("course_slug, seen").eq("user_id", userId);
  return Object.fromEntries((data ?? []).map((r) => [r.course_slug as string, r.seen as string[]]));
}

/**
 * Reads the account's progress for a course, merges it into the browser's,
 * saves the result on both sides and returns it.
 */
export async function syncCourseProgress(userId: string, slug: string) {
  if (!supabase) return null;
  claimLocalProgress(userId);
  const { data, error } = await supabase
    .from("course_progress")
    .select("last_step, seen, quiz_results")
    .eq("user_id", userId)
    .eq("course_slug", slug)
    .maybeSingle();
  if (error) return null;
  const merged = merge(slug, (data as Remote | null) ?? null);
  try {
    if (merged.last) localStorage.setItem(progressKey(slug), JSON.stringify({ last: merged.last, seen: merged.seen }));
    localStorage.setItem(quizKey(slug), JSON.stringify(merged.quiz));
  } catch {
    // storage unavailable: the account copy still holds it
  }
  await pushNow(userId, slug);
  return { ...merged, remoteLast: (data as Remote | null)?.last_step ?? null };
}

async function pushNow(userId: string, slug: string) {
  if (!supabase) return;
  const local = readProgress(slug);
  await supabase.from("course_progress").upsert(
    {
      user_id: userId,
      course_slug: slug,
      last_step: local?.last ?? null,
      seen: (local?.seen ?? []).slice(0, 500),
      quiz_results: readQuizResults(slug),
    },
    { onConflict: "user_id,course_slug" }
  );
}

// Changes are written in one go a moment after the last one, not at every step.
const timers = new Map<string, number>();
export function schedulePush(userId: string, slug: string) {
  const key = `${userId}:${slug}`;
  window.clearTimeout(timers.get(key));
  timers.set(
    key,
    window.setTimeout(() => {
      timers.delete(key);
      void pushNow(userId, slug);
    }, 1500)
  );
}
