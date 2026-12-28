import { useState } from "react";
import { CERTIFICATION_DOMAINS } from "../data/certificationDomains";
import type { Question } from "../data/types";
import { inDomains } from "../lib/quizRun";

const SHOW_DOMAIN_KEY = "lampasai_show_domain";

/** What a run is made of: number of questions, rubrics, rubric badge shown or not. */
export function useExamSetup(slug: string, questions: Question[]) {
  // null = every question of the pool.
  const [count, setCount] = useState<number | null>(null);
  // Rubrics (SkillDomain.key) a run is restricted to. Empty = the whole bank.
  const [domains, setDomains] = useState<string[]>([]);
  // Whether the rubric badge is shown on each question during an exam run. A
  // preference rather than run state, so it lives in localStorage and outlives
  // the session. On by default - knowing which block a question comes from is
  // what makes the tagging useful - and opting out is for whoever wants the
  // stricter simulation, since the real exam never names the domain. Training
  // runs always show it regardless of this flag.
  const [showDomain, setShowDomain] = useState<boolean>(() => {
    try {
      return localStorage.getItem(SHOW_DOMAIN_KEY) !== "0";
    } catch {
      return true;
    }
  });

  // How many questions each rubric holds in this bank. An empty rubric is not
  // offered: it would silently produce a run without questions.
  const domainCounts = new Map<string, number>();
  for (const q of questions) {
    if (q.domain) domainCounts.set(q.domain, (domainCounts.get(q.domain) ?? 0) + 1);
  }

  return {
    count,
    setCount,
    domains,
    domainCounts,
    availableDomains: (CERTIFICATION_DOMAINS[slug] ?? []).filter((d) => (domainCounts.get(d.key) ?? 0) > 0),
    poolCount: questions.filter((q) => inDomains(q, domains)).length,
    showDomain,

    // Changing the rubrics changes the pool, so a count picked against the
    // previous one no longer means anything.
    toggleDomain(key: string) {
      setCount(null);
      setDomains((prev) => (prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]));
    },
    clearDomains() {
      setCount(null);
      setDomains([]);
    },
    setDomains,
    restrictTo(key: string) {
      setCount(null);
      setDomains([key]);
    },

    toggleShowDomain() {
      setShowDomain((prev) => {
        try {
          localStorage.setItem(SHOW_DOMAIN_KEY, prev ? "0" : "1");
        } catch {
          // ignore storage errors (private browsing, quota, ...)
        }
        return !prev;
      });
    },
  };
}
