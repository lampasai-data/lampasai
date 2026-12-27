import { useTheme } from "../lib/theme";

// Light / dark switch, the same round button everywhere: site nav, courses, exams.
export default function ThemeSwitch({ lang }: { lang: "fr" | "en" }) {
  const { theme, toggle } = useTheme();
  const dark = theme === "dark";
  const label =
    lang === "fr"
      ? dark ? "Passer en thème clair" : "Passer en thème sombre"
      : dark ? "Switch to light theme" : "Switch to dark theme";
  return (
    <button
      type="button"
      onClick={toggle}
      title={label}
      aria-label={label}
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-teal/25 bg-teal/[0.08] text-teal-dark transition hover:bg-teal/15"
    >
      {dark ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}

export function SunIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-3.5 w-3.5" aria-hidden="true">
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M4.93 19.07l1.41-1.41M17.66 6.34l1.41-1.41" />
    </svg>
  );
}

export function MoonIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="h-3.5 w-3.5" aria-hidden="true">
      {/* Same icon as the admin theme switch (AdminIcons IconMoon). */}
      <circle cx="12" cy="12" r="9" />
      <path d="M12 3a9 9 0 0 1 0 18z" fill="currentColor" stroke="none" />
    </svg>
  );
}
