import { currentGrades, scoreOf } from "./autograde";
import { supabase } from "./supabase";

// Written exams of a class (migration 066). Questions and answer keys exist
// only in the database: this repository is public. Students go through three
// functions (list, open, save); the admin reads and grades the tables directly.

export interface Question {
  id: string;
  kind: "choice" | "command" | "text" | "file";
  /** Absent on the student side while the teacher keeps it hidden. */
  points: number;
  hide_points?: boolean;
  text: string;
  options?: string[];
}
export interface Part {
  title: string;
  note?: string;
  blocks: { title: string; questions: Question[]; proof?: { id: string; label: string } }[];
}
export interface CopyFile {
  path: string;
  name: string;
}
export interface Answers {
  values?: Record<string, string | number>;
  files?: Record<string, CopyFile[]>;
}
export type Grades = Record<string, { points: number; max?: number; auto?: boolean; comment?: string }>;
export type AnswerKey = Record<string, { answer?: number; solution?: string; accept?: string[] }>;

export interface ClassAssessment {
  id: string;
  title: string;
  description: string | null;
  duration_minutes: number;
  max_points: number | null;
  closes_at: string | null;
  started_at: string | null;
  ends_at: string | null;
  submitted_at: string | null;
  returned_at: string | null;
  score: number | null;
}

export interface OpenedAssessment {
  id: string;
  class_id: string;
  title: string;
  description: string | null;
  duration_minutes: number;
  max_points: number | null;
  closes_at: string | null;
  intro: string[];
  now: string;
  parts?: Part[];
  copy?: {
    id: string;
    answers: Answers;
    started_at: string;
    ends_at: string;
    submitted_at: string | null;
    returned_at: string | null;
    grades?: Grades;
    score?: number | null;
    feedback?: string | null;
  };
}

/**
 * How each question is numbered, by id. A multiple-choice part runs 1., 2., 3.;
 * in a practical part every exercise starts again at a), b), c).
 */
export function questionLabels(parts: Part[]): Record<string, string> {
  const out: Record<string, string> = {};
  let n = 0;
  for (const part of parts) {
    const practical = isPractical(part);
    for (const block of part.blocks) block.questions.forEach((q, i) => (out[q.id] = practical ? `${String.fromCharCode(97 + (i % 26)).repeat(Math.floor(i / 26) + 1)})` : `${++n}.`));
  }
  return out;
}
export const isPractical = (part: Part) => part.blocks.some((b) => b.questions.some((q) => q.kind !== "choice"));
/** Exercises of a practical part are numbered, so that "2, b)" names one question. */
export const blockTitle = (part: Part, index: number) => {
  const { title } = part.blocks[index];
  return title && isPractical(part) && part.blocks.length > 1 ? `${index + 1}. ${title}` : title;
};

export const allQuestions = (parts: Part[]) => parts.flatMap((p) => p.blocks.flatMap((b) => b.questions));

function client() {
  if (!supabase) throw new Error("not_configured");
  return supabase;
}

export async function myAssessments(classId: string): Promise<ClassAssessment[]> {
  const { data, error } = await client().rpc("my_class_assessments", { p_class_id: classId });
  if (error) throw error;
  return (data as ClassAssessment[] | null) ?? [];
}

export async function openAssessment(id: string, start = false): Promise<OpenedAssessment> {
  const { data, error } = await client().rpc("open_assessment", { p_id: id, p_start: start });
  if (error) throw error;
  return data as OpenedAssessment;
}

export async function saveCopy(copyId: string, answers: Answers, submit = false) {
  const { error } = await client().rpc("save_assessment_copy", { p_copy_id: copyId, p_answers: answers, p_submit: submit });
  if (error) throw error;
}

// A full-screen capture is several megabytes: scaled down and re-encoded so
// thirty students can hand in from the same Wi-Fi. Text stays readable.
async function shrink(file: File): Promise<Blob> {
  if (file.size < 400_000) return file;
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1920 / bitmap.width);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.88));
  return blob && blob.size < file.size ? blob : file;
}

export const isArchive = (name: string) => /\.(tar\.gz|tgz)$/i.test(name);

export async function uploadCopyFile(copyId: string, questionId: string, file: File): Promise<CopyFile> {
  const archive = isArchive(file.name);
  if (!archive && !/^image\/(png|jpeg|webp)$/.test(file.type)) throw new Error("type");
  const body = archive ? file : await shrink(file);
  if (body.size > 5 * 1024 * 1024) throw new Error("size");
  const type = archive ? "application/gzip" : body.type;
  const ext = archive ? "tar.gz" : type.split("/")[1].replace("jpeg", "jpg");
  const path = `${copyId}/${questionId}/${crypto.randomUUID()}.${ext}`;
  const { error } = await client().storage.from("copies").upload(path, body, { contentType: type });
  if (error) throw error;
  return { path, name: file.name || `capture.${ext}` };
}

/** Temporary links to a copy's files, by path. */
export async function copyFileUrls(answers: Answers): Promise<Record<string, string>> {
  const paths = Object.values(answers.files ?? {}).flat().map((f) => f.path);
  if (paths.length === 0) return {};
  const { data } = await client().storage.from("copies").createSignedUrls(paths, 4 * 3600);
  return Object.fromEntries((data ?? []).flatMap((d) => (d.signedUrl && d.path ? [[d.path, d.signedUrl] as const] : [])));
}

// ---- Admin

export interface Assessment {
  id: string;
  title: string;
  description: string | null;
  duration_minutes: number;
  max_points: number;
  content: { intro: string[]; parts: Part[] };
  answer_key: AnswerKey;
}
export interface SharedAssessment {
  id: string;
  assessment_id: string;
  duration_minutes: number;
  closes_at: string | null;
  show_points: boolean;
  shared_at: string;
}
export interface StudentCopy {
  id: string;
  class_assessment_id: string;
  user_id: string;
  answers: Answers;
  started_at: string;
  submitted_at: string | null;
  grades: Grades;
  score: number | null;
  feedback: string | null;
  returned_at: string | null;
}

export async function listAssessments(): Promise<Assessment[]> {
  const { data, error } = await client().from("assessments").select("*").order("created_at");
  if (error) throw error;
  return ((data as Assessment[] | null) ?? []).map((a) => ({ ...a, max_points: Number(a.max_points) }));
}

export async function listShared(classId: string): Promise<{ shared: SharedAssessment[]; copies: StudentCopy[] }> {
  const { data, error } = await client().from("class_assessments").select("*").eq("class_id", classId).order("shared_at");
  if (error) throw error;
  const shared = (data as SharedAssessment[] | null) ?? [];
  if (shared.length === 0) return { shared, copies: [] };
  const res = await client().from("assessment_copies").select("*").in("class_assessment_id", shared.map((s) => s.id));
  if (res.error) throw res.error;
  return { shared, copies: (res.data as StudentCopy[] | null) ?? [] };
}

export async function shareAssessment(classId: string, assessmentId: string, duration: number, closesAt: string | null, showPoints: boolean) {
  const { error } = await client()
    .from("class_assessments")
    .insert({ class_id: classId, assessment_id: assessmentId, duration_minutes: duration, closes_at: closesAt, show_points: showPoints });
  if (error) throw error;
}

export async function updateShared(id: string, patch: { closes_at?: string | null; show_points?: boolean }) {
  const { error } = await client().from("class_assessments").update(patch).eq("id", id);
  if (error) throw error;
}

/** Withdraws an exam nobody started; the database refuses once a copy exists. */
export async function unshare(id: string) {
  const { error } = await client().from("class_assessments").delete().eq("id", id);
  if (error) throw error;
}

export async function gradeCopy(id: string, patch: { grades: Grades; score: number; feedback: string | null; returned_at?: string }) {
  const { data, error } = await client().from("assessment_copies").update(patch).eq("id", id).select("id");
  if (error) throw error;
  if (!data?.length) throw new Error("not_saved");
}

/** Classes and copies of each exam. */
export async function examUsage(): Promise<Record<string, { classes: number; copies: number }>> {
  const { data, error } = await client().from("class_assessments").select("assessment_id, assessment_copies(count)");
  if (error) throw error;
  const out: Record<string, { classes: number; copies: number }> = {};
  for (const r of (data ?? []) as { assessment_id: string; assessment_copies: { count: number }[] }[]) {
    const u = (out[r.assessment_id] ??= { classes: 0, copies: 0 });
    u.classes += 1;
    u.copies += r.assessment_copies?.[0]?.count ?? 0;
  }
  return out;
}

/**
 * Saves an exam, then brings the marks already recorded in line with it.
 * Doing it twice changes nothing more, so a failure is fixed by saving again.
 * Returns how many copies changed.
 */
export async function saveAssessment(exam: Assessment, create = false): Promise<number> {
  const row = {
    title: exam.title,
    description: exam.description,
    duration_minutes: exam.duration_minutes,
    max_points: exam.max_points,
    content: exam.content,
    answer_key: exam.answer_key,
  };
  if (create) {
    const { error } = await client().from("assessments").insert({ id: exam.id, ...row });
    if (error) throw error;
    return 0;
  }
  const { data, error } = await client().from("assessments").update(row).eq("id", exam.id).select("id");
  if (error) throw error;
  if (!data?.length) throw new Error("not_saved");

  const shared = await client().from("class_assessments").select("id").eq("assessment_id", exam.id);
  if (shared.error) throw shared.error;
  if (!shared.data.length) return 0;
  const res = await client().from("assessment_copies").select("*").in("class_assessment_id", shared.data.map((s) => s.id)).not("score", "is", null);
  if (res.error) throw res.error;
  const questions = allQuestions(exam.content.parts);
  let changed = 0;
  for (const copy of res.data as StudentCopy[]) {
    const grades = currentGrades(questions, exam.answer_key, copy);
    const score = scoreOf(grades);
    if (score === Number(copy.score) && JSON.stringify(grades) === JSON.stringify(copy.grades)) continue;
    await gradeCopy(copy.id, { grades, score, feedback: copy.feedback });
    changed += 1;
  }
  return changed;
}

/** The database refuses once the exam is shared. */
export async function deleteAssessment(id: string) {
  const { error } = await client().from("assessments").delete().eq("id", id);
  if (error) throw error;
}
