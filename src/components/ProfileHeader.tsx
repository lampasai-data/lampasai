import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useLanguage } from "../i18n";
import { USER_T } from "../userAreaI18n";
import Avatar from "./Avatar";
import HelpFeedbackButtons from "./HelpFeedbackButtons";
import Tooltip from "./Tooltip";

// Top of the signed-in space: who the person is, with the way to their profile
// and the help buttons. It sits above the tabs and stays put when they change.
export default function ProfileHeader() {
  const { user, profile } = useAuth();
  const { t, lang } = useLanguage();
  const copy = USER_T[lang].profile;
  const isPro = profile?.plan === "pro";

  // "Bienvenue" only for someone who just created their account and has not
  // yet seen this page; everyone else gets a greeting for the time of day.
  // Decided once per mount, so the flag written below does not flip the text.
  const [isFirstVisit] = useState(() => {
    if (!user) return false;
    try {
      if (localStorage.getItem(`lampas-welcomed-${user.id}`)) return false;
    } catch {
      return false;
    }
    return Date.now() - new Date(user.created_at).getTime() < 24 * 3600 * 1000;
  });
  useEffect(() => {
    if (!user) return;
    try {
      localStorage.setItem(`lampas-welcomed-${user.id}`, "1");
    } catch {
      /* private mode: the greeting just falls back to the time of day */
    }
  }, [user]);

  function greeting(name: string) {
    if (isFirstVisit) return t.formations.dashboardGreeting(name);
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 12) return t.formations.dashboardGreetingMorning(name);
    if (hour >= 12 && hour < 18) return t.formations.dashboardGreetingAfternoon(name);
    return t.formations.dashboardGreetingEvening(name);
  }

  const avatar = <Avatar src={profile?.avatar_url} firstName={profile?.first_name} email={user?.email} size={60} />;

  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div className="flex min-w-0 items-center gap-4">
        <Link to="/profil" className="group relative shrink-0" aria-label={copy.menu}>
          {isPro ? (
            <span className="brand-gradient block rounded-full p-[2.5px]">
              <span className="block rounded-full bg-white p-[2px]">{avatar}</span>
            </span>
          ) : (
            avatar
          )}
          <span className="absolute -right-1 -bottom-1 flex h-6 w-6 items-center justify-center rounded-full border-2 border-white bg-teal text-white shadow-sm transition group-hover:bg-teal-dark">
            <svg viewBox="0 0 24 24" fill="none" className="h-3 w-3" aria-hidden="true">
              <path d="M4 20h4L19 9l-4-4L4 16v4z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" />
            </svg>
          </span>
        </Link>
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-display text-2xl font-semibold text-ink">
            {profile?.first_name ? greeting(profile.first_name) : t.formations.dashboardWelcome}
            {isPro && (
              <Tooltip label={t.formations.dashboardPlanPro}>
                <span className="brand-gradient rounded-md px-1.5 py-0.5 font-sans text-[10px] font-bold tracking-widest text-white">
                  PRO
                </span>
              </Tooltip>
            )}
          </p>
          <Link to="/profil" className="text-sm font-medium text-teal-dark hover:underline">
            {profile?.avatar_url ? copy.editLink : copy.addPhotoLink}
          </Link>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <HelpFeedbackButtons />
      </div>
    </div>
  );
}
