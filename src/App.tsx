import { Suspense, lazy, useEffect, useState, type ReactNode } from "react";
import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import Nav from "./components/Nav";
import Footer from "./components/Footer";
import ScrollToTop from "./components/ScrollToTop";
import SiteTips from "./components/SiteTips";
import ScrollToHash from "./components/ScrollToHash";
import { useAuth } from "./context/AuthContext";
import GumroadReturnHandler from "./components/GumroadReturnHandler";
import LanguageSync from "./components/LanguageSync";
import Home from "./pages/Home";
import { useSeo } from "./hooks/useSeo";
import { useLocaleRoute } from "./lib/localePath";
import { prefetchPages } from "./lib/pages";
import { lazyPage } from "./lib/lazyPage";

// Home stays eager - it's the landing page, and making a first-time visitor
// wait on a second round-trip for it would trade a real cost for nothing.
// Everything else is split out: the quiz engine, the leaderboard and the
// three admin pages were all shipped to every visitor who only ever read the
// marketing page.
// The two dialogs are closed on every page load and pull in the animation
// library; they are downloaded only the first time one is opened, then stay
// mounted so their closing animation still plays.
const AuthModal = lazy(() => import("./components/AuthModal"));
const UpgradeModal = lazy(() => import("./components/UpgradeModal"));

function MountOnFirstOpen({ open, children }: { open: boolean; children: ReactNode }) {
  const [wasOpen, setWasOpen] = useState(open);
  useEffect(() => {
    if (open) setWasOpen(true);
  }, [open]);
  return wasOpen ? <Suspense fallback={null}>{children}</Suspense> : null;
}

const Formations = lazyPage("Formations");
const CertificationQuiz = lazyPage("CertificationQuiz");
const FreeQuestions = lazyPage("FreeQuestions");
const Guide = lazyPage("Guide");
const CourseViewer = lazyPage("CourseViewer");
const JoinClass = lazyPage("JoinClass");
const ClassSpace = lazyPage("ClassSpace");
const AssessmentPage = lazyPage("AssessmentPage");
const AdminExams = lazyPage("AdminExams");
const AdminClasses = lazyPage("AdminClasses");
const CertificationLeaderboard = lazyPage("CertificationLeaderboard");
const ResetPassword = lazyPage("ResetPassword");
const EmailConfirmed = lazyPage("EmailConfirmed");
const AdminLayout = lazyPage("AdminLayout");
const AdminUsers = lazyPage("AdminUsers");
const AdminGumroad = lazyPage("AdminGumroad");
const AdminEmails = lazyPage("AdminEmails");
const Profile = lazyPage("Profile");
const AdminFeedback = lazyPage("AdminFeedback");
const AdminAudit = lazyPage("AdminAudit");
const Unsubscribe = lazyPage("Unsubscribe");
const AdminVouchersHub = lazyPage("AdminVouchersHub");
const AdminStats = lazyPage("AdminStats");

// Deliberately plain: every split route already renders its own loading state
// once mounted, so this only covers the few hundred milliseconds of fetching
// the chunk itself. Anything more elaborate would flash in and out.
// The Academy page used to be /formations: links in e-mails sent, payment
// returns and search results still use it. The query (?checkout=, ?onglet=) is kept.
function OldAcademy({ to }: { to: string }) {
  const { search, hash } = useLocation();
  return <Navigate to={to + search + hash} replace />;
}

function RouteFallback() {
  // A full screen high, so the footer doesn't jump up and down meanwhile.
  return <section className="mx-auto min-h-screen max-w-3xl px-6 py-24 text-muted">Chargement…</section>;
}

function App() {
  // The admin area is a back office with its own sidebar: the marketing nav
  // and footer would only get in the way there.
  // Same for the course viewer, which takes the whole screen.
  const { pathname } = useLocation();
  const inAdmin = pathname.startsWith("/admin");
  const inCourse = /^(\/en)?\/(cours|examen)\//.test(pathname);
  const bare = inAdmin || inCourse;
  const { authModalOpen, upgradeModalOpen, user, isAdmin } = useAuth();
  const signedIn = Boolean(user);
  useEffect(
    () => prefetchPages(["Formations", "CourseViewer", "CertificationQuiz", ...(signedIn ? (["Profile", "ClassSpace"] as const) : []), ...(isAdmin ? (["AdminLayout", "AdminStats"] as const) : [])]),
    [signedIn, isAdmin]
  );
  useSeo();
  useLocaleRoute();

  return (
    <>
      {!bare && <Nav />}
      <Suspense fallback={<RouteFallback />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/academy" element={<Formations />} />
          <Route path="/formations" element={<OldAcademy to="/academy" />} />
          <Route path="/formations/:slug" element={<CertificationQuiz />} />
          <Route path="/formations/:slug/classement" element={<CertificationLeaderboard />} />
          <Route path="/questions/:slug" element={<FreeQuestions />} />
          <Route path="/guides/:slug" element={<Guide />} />
          <Route path="/cours/:slug" element={<CourseViewer />} />
          <Route path="/rejoindre/:code?" element={<JoinClass />} />
          <Route path="/classe/:id" element={<ClassSpace />} />
          <Route path="/examen/:id" element={<AssessmentPage />} />
          <Route path="/en" element={<Home />} />
          <Route path="/en/academy" element={<Formations />} />
          <Route path="/en/formations" element={<OldAcademy to="/en/academy" />} />
          <Route path="/en/formations/:slug" element={<CertificationQuiz />} />
          <Route path="/en/questions/:slug" element={<FreeQuestions />} />
          <Route path="/en/guides/:slug" element={<Guide />} />
          <Route path="/en/cours/:slug" element={<CourseViewer />} />
          <Route path="/en/rejoindre/:code?" element={<JoinClass />} />
          <Route path="/en/classe/:id" element={<ClassSpace />} />
          <Route path="/reset-password" element={<ResetPassword />} />
          <Route path="/email-confirmed" element={<EmailConfirmed />} />
          <Route path="/unsubscribe" element={<Unsubscribe />} />
          <Route path="/profil" element={<Profile />} />
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminStats />} />
            <Route path="utilisateurs" element={<AdminUsers />} />
            <Route path="gumroad" element={<AdminGumroad />} />
            <Route path="vouchers" element={<AdminVouchersHub />} />
            <Route path="classes" element={<AdminClasses />} />
            <Route path="examens/:id?" element={<AdminExams />} />
            <Route path="emails" element={<AdminEmails />} />
            <Route path="audit" element={<AdminAudit />} />
            <Route path="feedback" element={<AdminFeedback />} />
            <Route path="stats" element={<Navigate to="/admin" replace />} />
          </Route>
        </Routes>
      </Suspense>
      {!bare && <Footer />}
      {/* The course viewer has its own control in that corner. */}
      {!inCourse && <ScrollToTop />}
      <ScrollToHash />
      <SiteTips />
      <MountOnFirstOpen open={authModalOpen}>
        <AuthModal />
      </MountOnFirstOpen>
      <MountOnFirstOpen open={upgradeModalOpen}>
        <UpgradeModal />
      </MountOnFirstOpen>
      <GumroadReturnHandler />
      <LanguageSync />
    </>
  );
}

export default App;
