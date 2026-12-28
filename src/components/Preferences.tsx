import type { ReactNode } from "react";
import { useLanguage } from "../i18n";
import { setTheme, useTheme } from "../lib/theme";
import { USER_T } from "../i18n/userArea";
import { MoonIcon, SunIcon } from "./ThemeSwitch";

function Choice<V extends string>({
  label,
  hint,
  value,
  options,
  onChange,
}: {
  label: string;
  hint?: string;
  value: V;
  options: { value: V; label: string; icon?: ReactNode; lang?: string }[];
  onChange: (v: V) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 p-5">
      <div>
        <p className="text-sm font-medium text-ink">{label}</p>
        {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
      </div>
      <div role="group" aria-label={label} className="flex gap-1 rounded-xl border border-black/10 p-1">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            lang={o.lang}
            aria-pressed={value === o.value}
            onClick={() => onChange(o.value)}
            className={`flex min-w-24 items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-semibold transition ${
              value === o.value ? "bg-teal/13 text-teal-dark" : "text-muted hover:text-ink"
            }`}
          >
            {o.icon}
            {o.label}
          </button>
        ))}
      </div>
    </div>
  );
}

/** Language and theme of the signed-in person: the site header only shows them to visitors. */
export default function Preferences() {
  const { lang, setLang } = useLanguage();
  const { theme } = useTheme();
  const t = USER_T[lang].profile;
  return (
    <div className="divide-y divide-black/8 rounded-2xl border border-black/8 bg-white shadow-sm">
      <Choice
        label={t.prefsLanguage}
        hint={t.prefsLanguageHint}
        value={lang}
        onChange={setLang}
        options={[
          { value: "fr", label: "Français", lang: "fr" },
          { value: "en", label: "English", lang: "en" },
        ]}
      />
      <Choice
        label={t.prefsTheme}
        value={theme}
        onChange={setTheme}
        options={[
          { value: "light", label: t.prefsLight, icon: <SunIcon /> },
          { value: "dark", label: t.prefsDark, icon: <MoonIcon /> },
        ]}
      />
    </div>
  );
}
