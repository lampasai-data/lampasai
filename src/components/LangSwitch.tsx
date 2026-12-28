import { useLanguage } from "../i18n";

// FR / EN switch: site nav and courses. The page moves to its other-language
// address by itself (useLocaleRoute).
export default function LangSwitch() {
  const { lang, setLang } = useLanguage();
  return (
    <button
      type="button"
      onClick={() => setLang(lang === "fr" ? "en" : "fr")}
      aria-label={lang === "fr" ? "Switch to English" : "Passer en français"}
      aria-pressed={lang === "en"}
      className="relative inline-flex h-8 w-[4.5rem] shrink-0 items-center rounded-full border border-teal/25 bg-teal/[0.08] p-1"
    >
      <span
        className="absolute top-1 h-6 w-8 rounded-full bg-teal shadow-sm transition-transform duration-200 ease-out"
        style={{ transform: lang === "en" ? "translateX(100%)" : "translateX(0)" }}
      />
      <span
        className={`relative z-10 flex-1 text-center text-[11px] font-bold uppercase transition-colors ${
          lang === "fr" ? "keep-light-colors text-white" : "text-teal-dark"
        }`}
      >
        fr
      </span>
      <span
        className={`relative z-10 flex-1 text-center text-[11px] font-bold uppercase transition-colors ${
          lang === "en" ? "keep-light-colors text-white" : "text-teal-dark"
        }`}
      >
        en
      </span>
    </button>
  );
}
