import { supabase } from "./supabase";
import { flattenSteps, courseOutline, type Course } from "./courses";
import { labForCourse } from "./labs";

// Who follows the courses, for the dashboard's "Formations" tab. Everything is
// computed by the database (migration 070): the browser gets totals and one
// page of rows, whatever the number of learners.

/** Catalogue order (CourseCatalogue.tsx). */
const SLUGS = ["power-bi", "git", "linux"];

/** Same threshold as in the database: beyond it, a started course is paused. */
export const ACTIVE_DAYS = 7;

export type CourseStatus = "opened" | "active" | "paused" | "done";
export const COURSE_STATUSES: CourseStatus[] = ["active", "paused", "done", "opened"];

/** Everyone, people in no class, members of any class, or of one class (its id). */
export type Scope = "all" | "self" | "class" | (string & {});

export interface CourseStats {
  people: number;
  in_class: number;
  active: number;
  paused: number;
  started: number;
  done: number;
  labs: number;
  days: { day: string; n: number }[];
  /** Absent for a course nobody opened. `quizzes`: people past each chapter quiz, in order. */
  courses: Record<string, { opened: number; started: number; done: number; quizzes: number[] } | undefined>;
}

export interface Follower {
  userId: string;
  firstName: string | null;
  email: string | null;
  course: string;
  status: CourseStatus;
  progress: number;
  passed: number;
  quizzes: number;
  inClass: boolean;
  startedAt: string;
  lastAt: string;
}

export type FollowerSort = "name" | "progress" | "first" | "last";
export interface FollowerQuery {
  search: string;
  course: string;
  status: string;
  sort: FollowerSort;
  desc: boolean;
  page: number;
}
export const FOLLOWERS_PER_PAGE = 10;

export const loadCatalogue = async (lang: "fr" | "en") => (await Promise.all(SLUGS.map((s) => courseOutline(s, lang)))).filter((c): c is Course => c !== null);

/** The database doesn't know the courses' content (its steps ship with the site): describe it. */
const describe = (courses: Course[]) =>
  courses.map((c) => {
    const steps = flattenSteps(c).map((s) => s.step);
    return { slug: c.slug, steps: steps.map((s) => s.id), quizzes: steps.filter((s) => s.kind === "quiz").map((s) => s.id), lab: labForCourse(c.slug) };
  });

const scopeArgs = (scope: Scope) =>
  scope === "all" || scope === "self" || scope === "class" ? { p_scope: scope, p_class: null } : { p_scope: "class", p_class: scope };

export async function loadCourseStats(courses: Course[], scope: Scope): Promise<CourseStats> {
  const { data, error } = await supabase!.rpc("admin_course_stats", { p_courses: describe(courses), ...scopeArgs(scope) });
  if (error) throw error;
  return data as CourseStats;
}

export async function loadFollowers(courses: Course[], scope: Scope, q: FollowerQuery): Promise<{ total: number; rows: Follower[] }> {
  const { data, error } = await supabase!.rpc("admin_course_followers", {
    p_courses: describe(courses),
    ...scopeArgs(scope),
    p_search: q.search,
    p_course: q.course || null,
    p_status: q.status || null,
    p_sort: q.sort,
    p_desc: q.desc,
    p_limit: FOLLOWERS_PER_PAGE,
    p_offset: q.page * FOLLOWERS_PER_PAGE,
  });
  if (error) throw error;
  return data as { total: number; rows: Follower[] };
}
