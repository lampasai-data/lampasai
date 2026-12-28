import type { Lang } from "../i18n";
import { localePath } from "./localePath";
import { supabase } from "./supabase";
import { forgetContent, loadContent, loadOutline, type Block, type FileLink } from "./courses";

// Labs ("pratico-pratique"): exercises to do on one's own machine after a
// course. Content in src/data/labs/<course>.json, published to the database like
// the courses (lib/courses.ts); the ticked tasks are kept
// like course progress (course_progress, slug "tp-<course>").

export interface LabTask {
  id: string;
  text: string;
  hint?: string;
}

/** Sent by the server when the solution is opened. */
export interface LabSolution {
  /** The solution: commands as plain text, or course blocks (steps, code, drawing). */
  solution?: string;
  answer?: Block[];
  note?: string;
}
export interface Lab {
  slug: string;
  /** Only its title and the ids of its tasks. */
  outline?: true;
  /** Slug of the course it follows. */
  course: string;
  title: string;
  /** The question to answer. With it, the page gets a mission card and a step bar. */
  mission?: string;
  /** Drawing beside the mission (MissionArt). */
  art?: string;
  intro: string;
  /** File to download before starting. */
  file?: FileLink;
  exercises: { title: string; /** Name and drawing in the step bar. */ short?: string; art?: string; goal?: string; tasks: LabTask[]; check?: string; /** Totals to find, shown under the check: value, name. */ figures?: [string, string][]; /** Its hints were left out: hidden by the admin when the lab was sent. */ hintsHidden?: true }[];
}

export const LAB_SLUGS = ["tp-git", "tp-linux", "tp-power-bi"];
export const labForCourse = (course: string) => (LAB_SLUGS.includes(`tp-${course}`) ? `tp-${course}` : null);
/** Labs are the last part of their course (CourseViewer). */
export const LAB_STEP = "pratique";
export const labPath = (slug: string, lang: Lang) => `${localePath(`/cours/${slug.replace(/^tp-/, "")}`, lang)}?etape=${LAB_STEP}`;

/** Title and tasks to count, without their text. */
export const labOutline = (slug: string, lang: Lang = "fr") => loadOutline<Lab>(slug, lang);
/** The whole lab, without its solutions (signed in). */
export const loadLab = async (slug: string, lang: Lang = "fr") => (LAB_SLUGS.includes(slug) ? loadContent<Lab>(slug, lang) : null);

/** Same, asked again to the server: hints hidden earlier may be back. */
export const reloadLab = (slug: string, lang: Lang) => {
  forgetContent(slug, lang);
  return loadLab(slug, lang);
};

// What the admin hides during a session, exercise by exercise (position from 0),
// for one class or for everyone.
// The server enforces it: a hidden solution or hint is not sent (lab_locks).
export type LabLockKind = "hint" | "solution";
export interface LabLock {
  exercise: number;
  /** Told to the admin only: the class concerned, null for everyone. */
  class?: string | null;
  hint: boolean;
  solution: boolean;
}
export async function labLocks(slug: string): Promise<LabLock[] | null> {
  const { data, error } = (await supabase?.rpc("lab_locks_of", { p_slug: slug })) ?? { data: null, error: true };
  return error ? null : (data as LabLock[]);
}
/** Admin only: hides or shows the hints or the solutions of some exercises, for a class or (null) for everyone. */
export async function setLabLock(slug: string, exercises: number[], kind: LabLockKind, hidden: boolean, classId: string | null): Promise<LabLock[] | null> {
  const { data, error } = (await supabase?.rpc("admin_set_lab_lock", { p_slug: slug, p_exercises: exercises, p_kind: kind, p_hidden: hidden, p_class: classId })) ?? { data: null, error: true };
  return error ? null : (data as LabLock[]);
}

export const labTasks = (lab: Lab) => lab.exercises.flatMap((e) => e.tasks);
