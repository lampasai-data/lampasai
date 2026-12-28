import { Link } from "react-router-dom";
import { useLanguage } from "../../i18n";
import { USER_T } from "../../i18n/userArea";
import { GOAL_RATIO } from "../../lib/goals";
import { localize } from "../../lib/i18nText";
import type { DomainScore, QuizMode } from "../../lib/quizRun";

/** Score per rubric at the end of a run, weakest first. */
export default function DomainBreakdown({
  slug,
  rows,
  mode,
  compact,
}: {
  slug: string;
  rows: DomainScore[];
  mode: QuizMode;
  compact: boolean;
}) {
  const { lang, t } = useLanguage();
  if (rows.length === 0) return null;

  return (
    <div className="mt-5">
      <p className="text-sm font-semibold text-muted">{t.quiz.domainBreakdownTitle}</p>
      {/* Weakest first (the order is the revision order); the two
          lowest under the goal are flagged and, after an exam, link
          to a run limited to that domain. The tick on each bar is
          the goal. */}
      <ul className={`mt-3 ${compact ? "space-y-2.5" : "space-y-3"}`}>
        {rows.map((row, i) => {
          const weak = i < 2 && row.pct < GOAL_RATIO * 100;
          const tone = row.pct >= GOAL_RATIO * 100 ? "bg-green" : row.pct >= 40 ? "bg-ochre" : "bg-red-500";
          return (
            <li key={row.key}>
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="flex min-w-0 items-center gap-2">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${tone}`} />
                  <span className="truncate font-medium text-ink">{localize(row.label, lang)}</span>
                  {weak && (
                    <span className="shrink-0 rounded-full bg-ochre/15 px-2 py-0.5 text-[10px] font-semibold text-brown-ink">
                      {USER_T[lang].insights.domainsWeakest}
                    </span>
                  )}
                </span>
                <span className="flex shrink-0 items-center gap-2.5">
                  {weak && mode === "exam" && (
                    <Link
                      to={`/formations/${slug}?mode=exam&domain=${encodeURIComponent(row.key)}`}
                      className="font-semibold text-teal-dark hover:underline"
                    >
                      {USER_T[lang].insights.revise}
                    </Link>
                  )}
                  <span className="text-muted">
                    {row.correct}/{row.total}
                  </span>
                  <span className="w-10 text-right font-semibold text-ink tabular-nums">{row.pct}%</span>
                </span>
              </div>
              <div className="relative mt-1.5 h-0.5 rounded-full bg-black/[0.07]">
                <div className={`h-full rounded-full ${tone}`} style={{ width: `${row.pct}%` }} />
                <span
                  aria-hidden="true"
                  className="absolute -top-0.5 h-1.5 w-px bg-ink/50"
                  style={{ left: `${Math.round(GOAL_RATIO * 100)}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
