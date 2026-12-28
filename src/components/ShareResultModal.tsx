import { type ReactNode, useEffect, useRef, useState } from "react";
import { useLanguage } from "../i18n";
import { USER_T } from "../i18n/userArea";
import { formatNumber } from "../lib/i18nText";
import { ShareIcon } from "./quiz/icons";
import { CARD_SIZES, type CardFormat, type CardStyle, drawResultCard } from "../lib/resultCard";

const SITE = "https://lampasai.com";
const FILE_NAME = "lampas-ai-resultat.png";

const SWATCHES: Record<CardStyle, string> = {
  night: "linear-gradient(135deg, #2c4a5a, #14142b 55%, #4a3328)",
  light: "linear-gradient(135deg, #dcebee, #fffefb 55%, #f0e2d6)",
  gradient: "linear-gradient(135deg, #3f7987, #7d4e2e)",
};

function Toggle({ checked, onChange, children }: { checked: boolean; onChange: (on: boolean) => void; children: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center gap-2 text-[13px] whitespace-nowrap text-ink">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="h-4 w-4 cursor-pointer accent-teal"
      />
      {children}
    </label>
  );
}

export default function ShareResultModal({
  certName,
  certLogo,
  score,
  total,
  points,
  goal,
  domains,
  firstName,
  avatarUrl,
  onClose,
}: {
  certName: string;
  certLogo: string | null;
  score: number;
  total: number;
  points: number;
  goal: number;
  /** Best topics of the run, first ones first. */
  domains: { label: string; pct: number }[];
  firstName: string | null;
  avatarUrl: string | null;
  onClose: () => void;
}) {
  const { lang } = useLanguage();
  const t = USER_T[lang].share;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [canNativeShare, setCanNativeShare] = useState(false);

  const [style, setStyle] = useState<CardStyle>("night");
  const [format, setFormat] = useState<CardFormat>("wide");
  const [showPerson, setShowPerson] = useState(true);
  const [showDomains, setShowDomains] = useState(true);

  const pct = total > 0 ? Math.round((score / total) * 100) : 0;
  const size = CARD_SIZES[format];

  // Redrawn after every render: the drawing depends on all that is above, and
  // the parent only renders again when something changed.
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let stale = false;
    drawResultCard(
      canvas,
      {
        style,
        format,
        certName,
        certLogo,
        pct,
        goal,
        person: showPerson ? { name: firstName, avatarUrl } : null,
        domains: showDomains ? domains : [],
        texts: {
          exam: t.cardExam,
          correct: t.cardCorrect(score, total),
          points: t.cardPoints(formatNumber(points, lang)),
          goal: pct >= goal ? t.cardReached(goal) : t.cardGoal(goal),
          best: t.cardBest,
          date: new Intl.DateTimeFormat(lang, { day: "numeric", month: "long", year: "numeric" }).format(new Date()),
          footer: t.cardFooter,
          site: SITE.replace("https://", ""),
        },
      },
      () => stale,
    ).then((drawn) => {
      if (drawn) setReady(true);
    });
    return () => {
      stale = true;
    };
  });

  useEffect(() => {
    setCanNativeShare(typeof navigator !== "undefined" && typeof navigator.canShare === "function");
  }, []);

  const toBlob = () =>
    new Promise<Blob | null>((resolve) => {
      if (canvasRef.current) canvasRef.current.toBlob(resolve, "image/png");
      else resolve(null);
    });

  async function download() {
    const blob = await toBlob();
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = FILE_NAME;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  async function nativeShare() {
    const blob = await toBlob();
    if (!blob) return;
    const file = new File([blob], FILE_NAME, { type: "image/png" });
    const data = { files: [file], text: t.shareText(certName, pct), url: SITE };
    try {
      if (navigator.canShare?.(data)) await navigator.share(data);
      else await download();
    } catch {
      // the person closed the share sheet: nothing to do
    }
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/55 px-4" onClick={onClose}>
      <div
        role="dialog"
        aria-label={t.title}
        onClick={(e) => e.stopPropagation()}
        className="max-h-[94dvh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 text-left shadow-2xl"
      >
        <div className="flex items-center gap-4">
          <div className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-3">
            <h2 className="font-display text-lg font-semibold text-ink">{t.title}</h2>
            <p className="text-[13px] whitespace-nowrap text-muted">{t.help}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            title={t.close}
            aria-label={t.close}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-black/12 text-muted transition hover:bg-black/[0.04] hover:text-ink"
          >
            <svg viewBox="0 0 24 24" fill="none" className="h-4 w-4" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        {/* Same height for both formats, so that nothing moves when switching. */}
        <div className="mt-4 flex aspect-[1200/630] w-full items-center justify-center">
          <canvas
            ref={canvasRef}
            className={`max-h-full max-w-full rounded-xl border border-black/10 shadow-sm transition-opacity ${ready ? "opacity-100" : "opacity-0"}`}
            style={{ aspectRatio: `${size.width} / ${size.height}` }}
          />
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-xl border border-black/8 bg-black/[0.02] px-3.5 py-3">
          <div role="group" aria-label={t.style} className="flex items-center gap-2">
            {(Object.keys(SWATCHES) as CardStyle[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setStyle(key)}
                title={t.styles[key]}
                aria-label={t.styles[key]}
                aria-pressed={style === key}
                className={`h-8 w-8 rounded-full border border-black/15 transition ${
                  style === key ? "ring-2 ring-teal ring-offset-2 ring-offset-white" : "hover:scale-105"
                }`}
                style={{ background: SWATCHES[key] }}
              />
            ))}
          </div>
          <div role="group" aria-label={t.format} className="flex rounded-full border border-black/10 bg-white p-0.5">
            {(Object.keys(CARD_SIZES) as CardFormat[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setFormat(key)}
                aria-pressed={format === key}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  format === key ? "bg-teal/15 text-teal-dark" : "text-muted hover:text-ink"
                }`}
              >
                {t.formats[key]}
              </button>
            ))}
          </div>
          <Toggle checked={showPerson} onChange={setShowPerson}>
            {t.showPerson}
          </Toggle>
          {domains.length > 0 && (
            <Toggle checked={showDomains} onChange={setShowDomains}>
              {t.showDomains}
            </Toggle>
          )}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={download}
            disabled={!ready}
            title={t.download}
            aria-label={t.download}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-teal/40 text-teal-dark transition hover:bg-teal/5 disabled:opacity-50"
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
          {canNativeShare && (
            <button
              type="button"
              onClick={nativeShare}
              disabled={!ready}
              title={t.shareNative}
              aria-label={t.shareNative}
              className="brand-gradient flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white transition hover:opacity-90 disabled:opacity-50"
            >
              <ShareIcon className="h-5 w-5" />
            </button>
          )}
          <a
            href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(SITE)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-11 shrink-0 items-center justify-center rounded-full border border-black/12 px-5 text-sm font-medium whitespace-nowrap text-ink transition hover:bg-black/[0.04]"
          >
            {t.linkedin}
          </a>
          <p className="basis-full text-xs text-muted sm:ml-1.5 sm:min-w-0 sm:flex-1 sm:basis-0">{t.linkedinHint}</p>
        </div>
      </div>
    </div>
  );
}
