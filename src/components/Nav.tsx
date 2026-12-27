import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { useActiveSection } from "../lib/useActiveSection";
import { useLanguage } from "../i18n";
import { localePath } from "../lib/localePath";
import { useAuth } from "../context/AuthContext";
import lampasLogo from "../assets/lampas-logo.webp";
import UserMenu from "./UserMenu";
import { USER_T } from "../userAreaI18n";
import ThemeSwitch from "./ThemeSwitch";
import LangSwitch from "./LangSwitch";

function PersonIcon({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 20c0-3.5 3.13-6 7-6s7 2.5 7 6" strokeLinecap="round" />
    </svg>
  );
}

export default function Nav() {
  const [open, setOpen] = useState(false);
  const { lang, t } = useLanguage();
  const { user, identity, isAdmin, signOut, openAuthModal, authModalOpen } = useAuth();
  // Signed in, language and theme are set in the profile (Preferences).
  // Signed in but name and picture still on their way: the sign-in button stays
  // behind the open dialog, otherwise (back from Google) a blank pill waits.
  const waiting = !identity && Boolean(user) && !authModalOpen;
  const showSwitches = !identity && !waiting;

  const { pathname } = useLocation();
  const onHome = pathname === "/" || pathname === "/en";
  const home = lang === "en" ? "/en" : "/";
  // "Accueil" points to the bare home URL (no #home: it's the top of the page
  // anyway). Already on the home page, the URL doesn't change, so nothing
  // would scroll: bring the visitor back to the top by hand.
  const toTopIfHome = (href: string) => {
    if (href === home && onHome) window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const links = [
    { href: home, id: "home", label: t.nav.home },
    { href: `${home}#about`, id: "about", label: t.nav.about },
    { href: `${home}#insights`, id: "insights", label: t.nav.insights },
    { href: `${home}#team`, id: "team", label: t.nav.team },
    { href: `${home}#services`, id: "services", label: t.nav.services },
  ];

  const activeId = useActiveSection(
    links.map((link) => link.id),
    onHome
  );

  return (
    <nav className="sticky top-0 z-50 border-b border-black/5 bg-white/85 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center px-6 py-4">
        {/* Icon-only, hidden from a11y/tab order - the text link right next
            to it is the real "go home" target with a proper label, so this
            is just the decorative mark. Kept as its own flex item (not
            grouped with the text) specifically so it can be centered
            against the *whole* row height via the row's items-center,
            instead of being pulled up to sit on the text baseline below. */}
        <Link to={home} aria-hidden="true" tabIndex={-1} className="logo-badge shrink-0 self-center">
          <img src={lampasLogo} alt="" className="h-14 w-auto object-contain" />
        </Link>

        {/* Groups the wordmark with the nav links so items-baseline aligns
            their text baselines with each other - then this whole group
            (only as tall as its own short line of text) is centered by the
            row's items-center against the much taller logo image, instead
            of the group's baseline itself trying to double as the image's
            center line. */}
        <div className="ml-2 flex items-baseline">
          <Link
            to={home}
            className="shrink-0 font-display text-xl font-semibold tracking-tight text-ink"
          >
            Lampas <span className="brand-gradient-text">.ai</span>
          </Link>

          {/* Both gaps below are fixed margins, not ml-auto - so neither the
              logo-to-links gap nor the links-to-auth gap depends on how wide
              the trailing auth cluster is (avatar + admin icons +
              "Déconnexion" vs. just "Se connecter") or how short the link
              labels get in English. The tradeoff: on a very wide viewport,
              this whole block sits left-anchored rather than the auth
              cluster being pinned to the far right edge - preferred over a
              gap that visibly grows/shrinks next to the links. */}
          <ul className="ml-8 hidden items-center gap-6 text-sm text-muted xl:flex">
          {links.map((link) => (
            <li key={link.href} className="whitespace-nowrap">
              <Link
                to={link.href}
                onClick={() => toTopIfHome(link.href)}
                className={`nav-link ${activeId === link.id ? "is-active" : ""}`}
              >
                {link.label}
              </Link>
            </li>
          ))}
          <li className="whitespace-nowrap">
            <Link
              to={localePath("/academy", lang)}
              className={`nav-link ${/^(\/en)?\/(academy|formations)(\/|$)/.test(pathname) ? "is-active" : ""}`}
            >
              {t.nav.formations}
            </Link>
          </li>
          </ul>
        </div>

        <div className="ml-6 hidden items-center gap-4 xl:flex">
          {identity ? (
            <UserMenu />
          ) : waiting ? (
            <span className="h-[38px] w-32 animate-pulse rounded-full border border-black/8 bg-black/[0.05]" aria-hidden="true" />
          ) : (
            <button
              type="button"
              onClick={openAuthModal}
              className="brand-gradient inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold whitespace-nowrap text-white transition hover:opacity-90 active:scale-95"
            >
              <PersonIcon className="h-3.5 w-3.5" />
              {t.nav.login}
            </button>
          )}
          {showSwitches && (
            <div className="flex items-center gap-2 border-l border-black/10 pl-4">
              <LangSwitch />
              <ThemeSwitch lang={lang} />
            </div>
          )}
        </div>

        <div className="ml-auto flex items-center gap-2 xl:hidden">
          {showSwitches && (
            <>
              <LangSwitch />
              <ThemeSwitch lang={lang} />
            </>
          )}
          <button
            type="button"
            aria-label="Menu"
            onClick={() => setOpen((v) => !v)}
            className="text-2xl text-ink"
          >
            {open ? "✕" : "☰"}
          </button>
        </div>
      </div>

      {open && (
        <ul className="flex flex-col gap-1 border-t border-black/5 bg-white px-6 py-4 text-ink xl:hidden">
          {links.map((link) => (
            <li key={link.href}>
              <Link
                to={link.href}
                onClick={() => {
                  setOpen(false);
                  toTopIfHome(link.href);
                }}
                className={`block rounded-lg px-2 py-3 hover:bg-black/[0.03] ${
                  activeId === link.id
                    ? "border-l-2 border-teal bg-teal/[0.06] font-medium"
                    : ""
                }`}
              >
                {link.label}
              </Link>
            </li>
          ))}
          <li>
            <Link
              to={localePath("/academy", lang)}
              onClick={() => setOpen(false)}
              className="block rounded-lg px-2 py-3 hover:bg-black/[0.03]"
            >
              {t.nav.formations}
            </Link>
          </li>
          {user && (
            <li>
              <Link
                to="/profil"
                onClick={() => setOpen(false)}
                className="block rounded-lg px-2 py-3 hover:bg-black/[0.03]"
              >
                {USER_T[lang].profile.menu}
              </Link>
            </li>
          )}
          {isAdmin && (
            <>
              <li>
                <Link
                  to="/admin"
                  onClick={() => setOpen(false)}
                  className="block rounded-lg px-2 py-3 hover:bg-black/[0.03]"
                >
                  Administration
                </Link>
              </li>
            </>
          )}
          <li>
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  signOut();
                }}
                className="mt-2 block w-full rounded-full border border-black/10 px-4 py-3 text-center font-medium text-muted"
              >
                {t.nav.logout}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  openAuthModal();
                }}
                className="brand-gradient mt-2 flex w-full items-center justify-center gap-2 rounded-full px-4 py-3 font-medium text-white"
              >
                <PersonIcon className="h-4 w-4" />
                {t.nav.login}
              </button>
            )}
          </li>
        </ul>
      )}
    </nav>
  );
}
