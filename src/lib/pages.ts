import type { ComponentType } from "react";

// The code of each page, downloaded only when needed. The pages someone is
// likely to open next are fetched ahead, once the current one is quiet, so a
// click shows them straight away.
export const PAGES = {
  Formations: () => import("../pages/Formations"),
  CertificationQuiz: () => import("../pages/CertificationQuiz"),
  FreeQuestions: () => import("../pages/FreeQuestions"),
  Guide: () => import("../pages/Guide"),
  CourseViewer: () => import("../pages/CourseViewer"),
  JoinClass: () => import("../pages/JoinClass"),
  ClassSpace: () => import("../pages/ClassSpace"),
  AssessmentPage: () => import("../pages/AssessmentPage"),
  CertificationLeaderboard: () => import("../pages/CertificationLeaderboard"),
  ResetPassword: () => import("../pages/ResetPassword"),
  EmailConfirmed: () => import("../pages/EmailConfirmed"),
  Profile: () => import("../pages/Profile"),
  Unsubscribe: () => import("../pages/Unsubscribe"),
  AdminLayout: () => import("../pages/admin/AdminLayout"),
  AdminStats: () => import("../pages/admin/AdminStats"),
  AdminUsers: () => import("../pages/admin/AdminUsers"),
  AdminGumroad: () => import("../pages/admin/AdminGumroad"),
  AdminVouchersHub: () => import("../pages/admin/AdminVouchersHub"),
  AdminVouchers: () => import("../pages/admin/AdminVouchers"),
  AdminPricing: () => import("../pages/admin/AdminPricing"),
  AdminClasses: () => import("../pages/admin/AdminClasses"),
  AdminExams: () => import("../pages/admin/AdminExams"),
  AdminEmails: () => import("../pages/admin/AdminEmails"),
  AdminFeedback: () => import("../pages/admin/AdminFeedback"),
  AdminAudit: () => import("../pages/admin/AdminAudit"),
};
export type PageName = keyof typeof PAGES;

/** Pages whose code is already here: shown at once, with no loading state (see lazyPage). */
export const LOADED: Partial<Record<PageName, ComponentType>> = {};

async function load(name: PageName) {
  LOADED[name] = (await PAGES[name]()).default as ComponentType;
}

let running = 0;

const FIRST_PAGE: [RegExp, PageName[]][] = [
  [/^\/(academy|formations)$/, ["Formations"]],
  [/^\/formations\/[^/]+$/, ["CertificationQuiz"]],
  [/^\/formations\/[^/]+\/classement$/, ["CertificationLeaderboard"]],
  [/^\/questions\//, ["FreeQuestions"]],
  [/^\/guides\//, ["Guide"]],
  [/^\/cours\//, ["CourseViewer"]],
  [/^\/rejoindre(\/|$)/, ["JoinClass"]],
  [/^\/classe\//, ["ClassSpace"]],
  [/^\/examen\//, ["AssessmentPage"]],
  [/^\/reset-password$/, ["ResetPassword"]],
  [/^\/email-confirmed$/, ["EmailConfirmed"]],
  [/^\/unsubscribe$/, ["Unsubscribe"]],
  [/^\/profil$/, ["Profile"]],
  [/^\/admin$/, ["AdminLayout", "AdminStats"]],
  [/^\/admin\//, ["AdminLayout"]],
];

/**
 * Downloads the code of the page in the address bar before the first render,
 * so the site opens on it directly instead of going through "Chargement…".
 * Gives up after `maxWait`: on a slow connection the menu shows first.
 * A failed download is left to the router, which reports it.
 */
export function loadFirstPage(pathname: string, maxWait = 1500): Promise<void> {
  const path = pathname.replace(/^\/en(?=\/|$)/, "").replace(/\/+$/, "") || "/";
  const names = FIRST_PAGE.find(([re]) => re.test(path))?.[1];
  if (!names) return Promise.resolve();
  running++;
  const loaded = Promise.allSettled(names.map(load)).then(() => {
    running--;
  });
  return Promise.race([loaded, new Promise<void>((done) => window.setTimeout(done, maxWait))]);
}

/** A page fetched ahead failed (offline, new version online): nobody asked for it, so the page must not reload. */
export const isPrefetching = () => running > 0;

/** Fetches pages one after the other once the browser is idle. Returns a cancel function. */
export function prefetchPages(names: PageName[]): () => void {
  const saveData = (navigator as { connection?: { saveData?: boolean } }).connection?.saveData;
  if (saveData) return () => {};
  let cancelled = false;
  const start = async () => {
    for (const name of names) {
      if (cancelled) return;
      running++;
      try {
        await load(name);
      } catch {
        return;
      } finally {
        running--;
      }
    }
  };
  const timer = window.setTimeout(() => {
    if ("requestIdleCallback" in window) window.requestIdleCallback(() => void start(), { timeout: 3000 });
    else void start();
  }, 800);
  return () => {
    cancelled = true;
    window.clearTimeout(timer);
  };
}
