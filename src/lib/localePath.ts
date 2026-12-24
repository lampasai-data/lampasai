import { useEffect, useRef } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useLanguage, type Lang } from "../i18n";

// English pages live under /en (/en, /en/formations, /en/formations/:slug,
// /en/questions/:slug, /en/guides/:slug) so search engines can index them: the FR/EN switch
// alone changed the text but not the URL, and a crawler (no stored choice)
// only ever saw French. Every other page has a single, language-neutral URL.

export const isEnPath = (path: string) => path === "/en" || path.startsWith("/en/");

const HAS_EN_PAIR = /^\/(?:formations(?:\/[^/]+)?|questions\/[^/]+|guides\/[^/]+|cours\/[^/]+|classe\/[^/]+|rejoindre(?:\/[^/]+)?)\/?$/;

/** The /en twin of a French path, or null when the page has no English URL. */
export function toEnPath(path: string): string | null {
  if (isEnPath(path)) return path;
  if (path === "/") return "/en";
  return HAS_EN_PAIR.test(path) ? "/en" + path.replace(/\/$/, "") : null;
}

/** The French (unprefixed) path for any path. */
export function toFrPath(path: string): string {
  return isEnPath(path) ? path.slice(3) || "/" : path;
}

/** Where an internal link to a French path should point in the given language. */
export function localePath(path: string, lang: Lang): string {
  return lang === "en" ? (toEnPath(path) ?? path) : path;
}

/** The Academy page opens on the courses; this one opens its Certifications tab. */
export function certificationsPath(lang: Lang): string {
  return `${localePath("/formations", lang)}?onglet=certifications`;
}

// Keeps the language and the URL in step:
// - opening an /en page switches the interface to English;
// - flipping the FR/EN switch moves to the matching URL (/en prefix added or
//   removed), when the page has one;
// - following a link to a French page while in English lands on its /en twin.
// URLs carrying a query or a hash (sign-in callbacks, checkout returns,
// anchors) are never rewritten except on an explicit switch, which keeps both.
export function useLocaleRoute() {
  const { pathname, search, hash } = useLocation();
  const navigate = useNavigate();
  const { lang, setLang } = useLanguage();
  const prevLang = useRef(lang);

  useEffect(() => {
    const toggled = prevLang.current !== lang;
    prevLang.current = lang;
    if (isEnPath(pathname)) {
      if (lang === "en") return;
      if (toggled) navigate(toFrPath(pathname) + search + hash, { replace: true });
      else setLang("en");
      return;
    }
    if (lang !== "en") return;
    if (!toggled && (search || hash)) return;
    const target = toEnPath(pathname);
    if (target) navigate(target + search + hash, { replace: true });
  }, [pathname, search, hash, lang, navigate, setLang]);
}
