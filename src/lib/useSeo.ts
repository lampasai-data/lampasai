import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import seo from "../data/seoRoutes.json";
import { EXAM_QUESTION_COUNTS } from "../data/certificationDomains";

type SeoPage = { title: string; description: string };
const ROUTES = seo.routes as Record<string, SeoPage>;
const ORIGIN = "https://lampasai.com";

const fill = (s: string) =>
  s
    .replace("{powerbi}", String(EXAM_QUESTION_COUNTS["power-bi"]))
    .replace("{snowflake}", String(EXAM_QUESTION_COUNTS.snowflake));

function setAttr(selector: string, attr: string, value: string) {
  document.head.querySelector(selector)?.setAttribute(attr, value);
}

// Keeps the <head> in step with the page during client-side navigation: the
// static copies written at build time (scripts/prerender-routes.mjs) only
// cover the first page loaded. Pages without an entry (profile, admin, quiz
// leaderboard) keep the home page's description but get a plain title.
export function useSeo() {
  const { pathname } = useLocation();
  useEffect(() => {
    const path = pathname.length > 1 ? pathname.replace(/\/$/, "") : "/";
    const page = ROUTES[path];
    if (!page) {
      document.title = "Lampas .ai";
      return;
    }
    const title = fill(page.title);
    const description = fill(page.description);
    // Slash form: GitHub Pages redirects /formations to /formations/ (see scripts/prerender-routes.mjs).
    const url = ORIGIN + (path.endsWith("/") ? path : path + "/");
    document.title = title;
    setAttr('meta[name="description"]', "content", description);
    setAttr('link[rel="canonical"]', "href", url);
    setAttr('meta[property="og:title"]', "content", title);
    setAttr('meta[property="og:description"]', "content", description);
    setAttr('meta[property="og:url"]', "content", url);
  }, [pathname]);
}
