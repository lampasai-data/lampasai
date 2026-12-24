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
  AdminGumroad: () => import("../pages/AdminGumroad"),
  AdminVouchersHub: () => import("../pages/admin/AdminVouchersHub"),
  AdminVouchers: () => import("../pages/AdminVouchers"),
  AdminPricing: () => import("../pages/admin/AdminPricing"),
  AdminClasses: () => import("../pages/admin/AdminClasses"),
  AdminExams: () => import("../pages/admin/AdminExams"),
  AdminEmails: () => import("../pages/admin/AdminEmails"),
  AdminFeedback: () => import("../pages/admin/AdminFeedback"),
  AdminAudit: () => import("../pages/admin/AdminAudit"),
};
type PageName = keyof typeof PAGES;

let running = 0;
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
        await PAGES[name]();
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
