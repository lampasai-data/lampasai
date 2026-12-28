import { type ReactNode, useEffect, useState } from "react";
import type { Question } from "../data/types";
import { useLanguage } from "../i18n";
import { USER_T } from "../i18n/userArea";
import type { PdfOptions } from "../lib/pdfExport";
import { countSteps } from "../lib/quizRun";
import QuestionCountSlider from "./quiz/QuestionCountSlider";

export interface PdfRequest {
  slug: string;
  certName: string;
  questions: Question[];
}

function Choice({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex-1 rounded-full px-3 py-1.5 text-xs font-medium whitespace-nowrap transition ${
        active ? "bg-teal/15 text-teal-dark" : "text-muted hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

function Toggle({ checked, onChange, children }: { checked: boolean; onChange: (on: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-ink">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="h-4 w-4 accent-teal" />
      {children}
    </label>
  );
}

/** What to put in the PDF of a certification, before downloading it. */
export default function PdfExportModal({
  request,
  personName,
  onClose,
}: {
  request: PdfRequest;
  personName: string | null;
  onClose: () => void;
}) {
  const { lang, t } = useLanguage();
  const l = USER_T[lang].pdf;
  const total = request.questions.length;
  // null = all of them, like the slider of the exam settings.
  const [count, setCount] = useState<number | null>(null);
  const [options, setOptions] = useState<PdfOptions>({ answers: "inline", explanations: true, byDomain: true });
  const [state, setState] = useState<"idle" | "working" | "failed">("idle");
  const set = (change: Partial<PdfOptions>) => setOptions((current) => ({ ...current, ...change }));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function download() {
    setState("working");
    try {
      const { exportCertificationPdf } = await import("../lib/pdfExport");
      await exportCertificationPdf({
        slug: request.slug,
        certName: request.certName,
        questions: request.questions.slice(0, count ?? total),
        lang,
        personName,
        options,
      });
      onClose();
    } catch {
      setState("failed");
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4" onClick={onClose}>
      <div
        role="dialog"
        aria-label={l.title}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto rounded-2xl border border-black/8 bg-white p-6 text-left shadow-xl"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h3 className="font-display text-lg font-semibold text-ink">{l.title}</h3>
            <p className="truncate text-[13px] text-muted">{request.certName}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            title={t.formations.pdfCountCancel}
            aria-label={t.formations.pdfCountCancel}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-black/12 text-muted transition hover:bg-black/[0.04] hover:text-ink"
          >
            <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {countSteps(total).length > 1 && <QuestionCountSlider poolCount={total} value={count} onChange={setCount} />}

        <p className="mt-5 text-sm font-medium text-muted">{l.answers}</p>
        <div role="group" aria-label={l.answers} className="mt-2 flex rounded-full border border-black/10 p-0.5">
          <Choice active={options.answers === "inline"} onClick={() => set({ answers: "inline" })}>
            {l.inline}
          </Choice>
          <Choice active={options.answers === "end"} onClick={() => set({ answers: "end" })}>
            {l.end}
          </Choice>
        </div>

        <div className="mt-4 flex items-center justify-between gap-4">
          <div className="flex flex-wrap gap-x-5 gap-y-2.5">
            <Toggle checked={options.explanations} onChange={(explanations) => set({ explanations })}>
              {l.explanations}
            </Toggle>
            <Toggle checked={options.byDomain} onChange={(byDomain) => set({ byDomain })}>
              {l.byDomain}
            </Toggle>
          </div>
          <button
            type="button"
            onClick={download}
            disabled={state === "working"}
            title={state === "working" ? t.formations.downloadingPdf : t.formations.pdfCountConfirm}
            aria-label={state === "working" ? t.formations.downloadingPdf : t.formations.pdfCountConfirm}
            className="brand-gradient flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white transition hover:opacity-90 disabled:animate-pulse disabled:opacity-60"
          >
            <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5" aria-hidden="true">
              <path
                d="M12 4v11M7.5 10.8L12 15.3l4.5-4.5M5 19.5h14"
                stroke="currentColor"
                strokeWidth="1.9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
        {state === "failed" && (
          <p role="alert" className="mt-3 text-center text-xs text-red-600">
            {l.failed}
          </p>
        )}
      </div>
    </div>
  );
}
