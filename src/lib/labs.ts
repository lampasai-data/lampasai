import type { Lang } from "../i18n";
import { localePath } from "./localePath";
import type { FileLink } from "./courses";

// Labs ("pratico-pratique"): exercises to do on one's own machine after a
// course. Content in src/data/labs/<course>.json; the ticked tasks are kept
// like course progress (course_progress, slug "tp-<course>").

export interface LabTask {
  id: string;
  text: string;
  hint?: string;
  solution: string;
  note?: string;
}
export interface Lab {
  slug: string;
  /** Slug of the course it follows. */
  course: string;
  title: string;
  intro: string;
  /** File to download before starting. */
  file?: FileLink;
  exercises: { title: string; goal?: string; tasks: LabTask[]; check?: string }[];
}

const SOURCES: Record<string, () => Promise<{ default: unknown }>> = {
  "tp-git": () => import("../data/labs/git.json"),
  "tp-linux": () => import("../data/labs/linux.json"),
  "tp-power-bi": () => import("../data/labs/power-bi.json"),
};

export const LAB_SLUGS = Object.keys(SOURCES);
export const labForCourse = (course: string) => (SOURCES[`tp-${course}`] ? `tp-${course}` : null);
/** Labs are the last part of their course (CourseViewer). */
export const LAB_STEP = "pratique";
export const labPath = (slug: string, lang: Lang) => `${localePath(`/cours/${slug.replace(/^tp-/, "")}`, lang)}?etape=${LAB_STEP}`;

export async function loadLab(slug: string): Promise<Lab | null> {
  const source = SOURCES[slug];
  return source ? ((await source()).default as Lab) : null;
}

export const labTasks = (lab: Lab) => lab.exercises.flatMap((e) => e.tasks);
