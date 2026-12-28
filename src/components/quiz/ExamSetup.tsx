import { useNavigate } from "react-router-dom";
import lampasLogo from "../../assets/lampas-badge.webp";
import { CERT_LOGOS } from "../../data/certLogos";
import type { QuizRun } from "../../hooks/useQuizRun";
import { useScrollLock } from "../../hooks/useScrollLock";
import { useLanguage } from "../../i18n";
import { USER_T } from "../../i18n/userArea";
import { accentOf } from "../../lib/certAccent";
import { localize } from "../../lib/i18nText";
import { certificationsPath } from "../../lib/localePath";
import BackLink from "../BackLink";
import DomainPicker from "./DomainPicker";
import QuestionCountSlider from "./QuestionCountSlider";
import QuestionText from "./QuestionText";

/** Settings of an exam (number of questions, rubrics), in a window over the page. */
export default function ExamSetup({ run }: { run: QuizRun }) {
  const { slug, cert, isPro, queue, setup, backLabel, startExam } = run;
  const { lang, t } = useLanguage();
  const navigate = useNavigate();
  useScrollLock(true);
  const previewQuestion = cert.questions[queue[0] ?? 0];

  return (
    <>
      <section className="mx-auto max-w-3xl px-6 pt-10 pb-24">
        <BackLink to={certificationsPath(lang)} label={backLabel} />
        <div className="mt-6 flex items-center gap-3">
          <img src={CERT_LOGOS[slug] ?? lampasLogo} alt="" className="h-9 w-9 object-contain" />
          <h1 className="font-display text-2xl font-semibold text-ink">{localize(cert.name, lang)}</h1>
        </div>

        {previewQuestion && (
          <div className="mt-6 rounded-2xl border border-black/8 bg-white p-7 shadow-sm">
            <p className="whitespace-pre-line font-display text-base font-medium text-ink">
              <QuestionText text={localize(previewQuestion.question, lang)} />
            </p>
            {(previewQuestion.options ?? []).length > 0 && (
              <div className="mt-6 flex flex-col gap-3">
                {(previewQuestion.options ?? []).map((option, i) => (
                  <div key={i} className="rounded-xl border border-black/10 px-4 py-3 text-left text-sm text-ink/80">
                    {localize(option, lang)}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>

      <div
        className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4 backdrop-blur-sm"
        onClick={() => navigate(certificationsPath(lang))}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="course-scroll relative w-full max-w-md rounded-3xl border [@media(max-height:540px)]:max-h-[94vh] [@media(max-height:540px)]:overflow-y-auto border-black/8 bg-white shadow-2xl"
        >
          <div
            className="rounded-t-3xl px-6 pt-6 pb-5"
            style={{
              background: `linear-gradient(120deg, ${accentOf(slug)}30 0%, ${accentOf(slug)}0d 60%, transparent 100%)`,
            }}
          >
            <button
              type="button"
              onClick={() => navigate(certificationsPath(lang))}
              aria-label={backLabel}
              className="absolute right-4 top-4 flex h-8 w-8 items-center justify-center rounded-full border border-black/10 bg-white text-ink shadow-sm transition hover:bg-black/[0.03]"
            >
              ✕
            </button>
            <div className="flex items-center gap-3 pr-10">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white shadow-sm">
                <img src={CERT_LOGOS[slug] ?? lampasLogo} alt="" className="h-9 w-9 object-contain" />
              </span>
              <div className="min-w-0">
                <h3 className="flex items-center gap-2 font-display text-xl font-semibold text-ink">
                  {t.quiz.modeExamTitle}
                  {isPro && (
                    <span
                      role="img"
                      aria-label={lang === "fr" ? "Accès ouvert" : "Access open"}
                      title={lang === "fr" ? "Accès ouvert" : "Access open"}
                      className="flex h-5 w-5 items-center justify-center rounded-full bg-green"
                      style={{ color: "#fff" }}
                    >
                      <svg viewBox="0 0 24 24" fill="none" className="h-3 w-3" aria-hidden="true">
                        <path
                          d="M5 12.5l4.5 4.5L19 7.5"
                          stroke="currentColor"
                          strokeWidth="3.4"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                  )}
                </h3>
                <p className="truncate text-sm font-medium text-ink/65">{localize(cert.name, lang)}</p>
              </div>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-muted">{t.quiz.modeExamDescShort}</p>
          </div>

          <div className="px-6 pb-2">
            {isPro && <QuestionCountSlider poolCount={setup.poolCount} value={setup.count} onChange={setup.setCount} />}
            <DomainPicker
              domains={setup.availableDomains}
              counts={setup.domainCounts}
              total={cert.questions.length}
              selected={setup.domains}
              onToggle={setup.toggleDomain}
              onClear={setup.clearDomains}
              showDomain={setup.showDomain}
              onToggleShowDomain={setup.toggleShowDomain}
            />
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-b-3xl border-t border-black/8 bg-black/[0.02] px-6 py-4">
            <p className="text-sm font-semibold text-ink">
              {USER_T[lang].examSetup.summary(
                isPro ? (setup.count ?? setup.poolCount) : queue.length,
                setup.domains.length,
              )}
            </p>
            <button
              type="button"
              onClick={startExam}
              className="brand-gradient group inline-flex items-center gap-2 rounded-full py-2.5 pr-4 pl-6 text-sm font-semibold text-white transition hover:opacity-90"
            >
              {t.quiz.startExam}
              <svg
                viewBox="0 0 24 24"
                fill="none"
                className="h-4 w-4 transition group-hover:translate-x-0.5"
                aria-hidden="true"
              >
                <path
                  d="m6 17 5-5-5-5M13 17l5-5-5-5"
                  stroke="currentColor"
                  strokeWidth="2.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
