import { supabase } from "./supabase";
import type { QuizResults } from "./courses";

// Classes (migration 065): the teacher (admin) groups learners, gives them
// courses and certification preps, and follows their progress. Learners join
// with the class code (join_class), usually by scanning its QR code.

export interface ClassRow {
  id: string;
  name: string;
  join_code: string;
  course_slugs: string[];
  lab_slugs: string[];
  certification_ids: string[];
  access_until: string | null;
  archived: boolean;
  created_at: string;
  members?: number;
}

export interface JoinedClass {
  class_id: string;
  name: string;
  course_slugs: string[];
  lab_slugs: string[];
  certification_ids: string[];
  access_until: string | null;
}

export const joinUrl = (code: string) => `https://lampasai.com/rejoindre/${code}`;

// No 0/O, 1/I/L: a code read off a projector should not be ambiguous.
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export function newJoinCode(length = 8) {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

// A student who signs up by e-mail from an invitation leaves to confirm their
// address. The code stays on the account (user_metadata.class_code, set by
// signup-with-custom-email), so the first sign-in after that goes back to the
// class. Only a hint: join_class() still checks the code.
const RETURN_WINDOW_MS = 48 * 3600 * 1000;
const doneKey = (userId: string) => `lampasai-class-return-${userId}`;

/** The class code in the current address (/rejoindre/<code>), if any. */
export function classCodeFromPath(path: string): string | null {
  return path.match(/^(?:\/en)?\/rejoindre\/([A-Za-z0-9]{6,12})\/?$/)?.[1].toUpperCase() ?? null;
}

/** The class a new student still has to be brought back to, once per browser. */
export function takePendingClass(user: { id: string; created_at: string; user_metadata?: Record<string, unknown> }): string | null {
  const code = user.user_metadata?.class_code;
  if (typeof code !== "string" || !/^[A-Z0-9]{6,12}$/.test(code)) return null;
  if (Date.now() - new Date(user.created_at).getTime() > RETURN_WINDOW_MS) return null;
  try {
    if (localStorage.getItem(doneKey(user.id))) return null;
    localStorage.setItem(doneKey(user.id), "1");
  } catch {
    return null;
  }
  return code;
}

/** Joins the class with this code. Null when the code is unknown or the class closed. */
export async function joinClass(code: string): Promise<JoinedClass | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc("join_class", { p_code: code });
  if (error) throw error;
  const row = (data as JoinedClass[] | null)?.[0];
  return row ?? null;
}

/** The classes the signed-in learner belongs to (open ones). */
export async function myClasses(userId: string): Promise<JoinedClass[]> {
  if (!supabase) return [];
  const { data } = await supabase
    .from("class_members")
    .select("class_id, classes(name, course_slugs, lab_slugs, certification_ids, access_until, archived)")
    .eq("user_id", userId);
  type Row = { class_id: string; classes: (Omit<JoinedClass, "class_id"> & { archived: boolean }) | null };
  return ((data as unknown as Row[] | null) ?? [])
    .filter((r) => r.classes && !r.classes.archived)
    .map((r) => ({ class_id: r.class_id, ...r.classes! }));
}

// ---- Admin

export async function listClasses(): Promise<ClassRow[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("classes")
    .select("*, class_members(count)")
    .order("created_at", { ascending: false });
  if (error) throw error;
  type Row = ClassRow & { class_members: { count: number }[] };
  return ((data as Row[] | null) ?? []).map(({ class_members, ...c }) => ({ ...c, members: class_members?.[0]?.count ?? 0 }));
}

export type ClassInput = Pick<ClassRow, "name" | "course_slugs" | "lab_slugs" | "certification_ids" | "access_until">;

export async function createClass(input: ClassInput): Promise<ClassRow> {
  if (!supabase) throw new Error("Supabase non configuré");
  // A clash on the random code is very unlikely; retry a couple of times anyway.
  for (let attempt = 0; attempt < 3; attempt++) {
    const { data, error } = await supabase
      .from("classes")
      .insert({ ...input, join_code: newJoinCode() })
      .select("*")
      .single();
    if (!error) return data as ClassRow;
    if (error.code !== "23505") throw error;
  }
  throw new Error("Impossible de générer un code unique");
}

export async function updateClass(id: string, patch: Partial<ClassInput & { archived: boolean }>) {
  if (!supabase) return;
  const { error } = await supabase.from("classes").update(patch).eq("id", id);
  if (error) throw error;
}

/** Opens the class's certification preps to members who joined before they were added. */
export async function refreshClassAccess(id: string): Promise<number> {
  if (!supabase) return 0;
  const { data, error } = await supabase.rpc("admin_class_refresh_access", { p_class_id: id });
  if (error) throw error;
  return (data as number) ?? 0;
}

export async function removeMember(classId: string, userId: string) {
  if (!supabase) return;
  const { error } = await supabase.from("class_members").delete().eq("class_id", classId).eq("user_id", userId);
  if (error) throw error;
}

export interface MemberProgress {
  userId: string;
  firstName: string | null;
  email: string | null;
  joinedAt: string;
  courses: Record<string, { seen: string[]; quiz: QuizResults }>;
}

/** Members of a class with their course progress (admin only, by RLS). */
export async function classMembers(classId: string): Promise<MemberProgress[]> {
  if (!supabase) return [];
  const { data: members, error } = await supabase
    .from("class_members")
    .select("user_id, joined_at")
    .eq("class_id", classId)
    .order("joined_at", { ascending: true });
  if (error) throw error;
  const ids = (members ?? []).map((m) => m.user_id as string);
  if (ids.length === 0) return [];
  const [{ data: profiles }, { data: progress }] = await Promise.all([
    supabase.from("profiles").select("id, first_name, email").in("id", ids),
    supabase.from("course_progress").select("user_id, course_slug, seen, quiz_results").in("user_id", ids),
  ]);
  const byId = new Map((profiles ?? []).map((p) => [p.id as string, p as { first_name: string | null; email: string | null }]));
  return (members ?? []).map((m) => {
    const uid = m.user_id as string;
    const rows = (progress ?? []).filter((p) => p.user_id === uid);
    return {
      userId: uid,
      firstName: byId.get(uid)?.first_name ?? null,
      email: byId.get(uid)?.email ?? null,
      joinedAt: m.joined_at as string,
      courses: Object.fromEntries(
        rows.map((r) => [r.course_slug as string, { seen: (r.seen as string[]) ?? [], quiz: (r.quiz_results as QuizResults) ?? {} }])
      ),
    };
  });
}
