import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { useLanguage } from "../../../i18n";
import { supabase } from "../../../lib/supabase";
import { adminLocale } from "../../../i18n/admin";
import { EMAIL_T, type SegmentId } from "../../../i18n/adminEmails";
import { IconCompose, IconPencil, IconTrash } from "../../../components/admin/AdminIcons";
import Tooltip from "../../../components/Tooltip";
import Badge, { type BadgeTone } from "../../../components/admin/Badge";
import DataTable, { type Column } from "../../../components/admin/DataTable";
import Composer, { COMPOSER_DRAFT, type ComposerDraft } from "./Composer";
import { loadDraft } from "./draft";
import EmailPreview from "./EmailPreview";
import { toParagraphs, type EmailCampaign, type EmailsApi } from "./types";

export const btnPrimary = "brand-gradient inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-[#ffffff] hover:opacity-90 disabled:opacity-40";
export const btnGhost = "inline-flex items-center gap-2 rounded-full border border-black/12 px-4 py-2 text-sm font-medium text-ink hover:bg-black/[0.04] disabled:opacity-40";
/** The bin alone: neutral button, red symbol. */
export const btnTrash = btnGhost.replace("text-ink", "text-danger-ink");
export const btnDanger = "inline-flex items-center gap-2 rounded-full border border-red-500/40 px-4 py-2 text-sm font-medium text-danger-ink hover:bg-red-500/10 disabled:opacity-40";

const TONES: Record<EmailCampaign["status"], BadgeTone> = {
  scheduled: "amber",
  sending: "teal",
  sent: "green",
  failed: "danger",
  cancelled: "muted",
};
/** When it left, or will leave. */
const dateOf = (c: EmailCampaign) => (c.status === "scheduled" ? c.scheduled_at : c.sent_at) ?? c.created_at;

/** The message without its style marks. */
const plain = (text: string) =>
  text
    .replace(/^(?::: )?(?:# )?/gm, "")
    .replace(/(\*\*|~~|__|==)(?=\S)(.+?)\1/g, "$2")
    .replace(/(\*\*|~~|__|==)(?=\S)(.+?)\1/g, "$2")
    .replace(/\]\((https:\/\/[^\s)]+)\)/g, "] $1");

export default function SentTab({ api }: { api: EmailsApi }) {
  const { lang } = useLanguage();
  const t = EMAIL_T[lang];
  const locale = adminLocale(lang);
  // The Users table can open the composer with people already picked.
  const location = useLocation();
  const incoming = (location.state as { compose?: { ids?: string[]; segment?: SegmentId } } | null)?.compose;
  // A draft left open (page reloaded, other tab visited) opens again.
  const [composing, setComposing] = useState(() => Boolean(incoming) || loadDraft<ComposerDraft>(COMPOSER_DRAFT)?.open === true);
  // A scheduled e-mail taken back to be changed.
  const [edited, setEdited] = useState<EmailCampaign | null>(null);
  const [selecting, setSelecting] = useState<Set<string> | null>(null);
  const [error, setError] = useState<string | null>(null);

  const segmentLabel = (id: string) => t.segments[id as SegmentId]?.label ?? id;

  async function trash(ids: string[]) {
    if (!supabase || ids.length === 0) return;
    const { error: e } = await supabase
      .from("admin_email_campaigns")
      .update({ trashed_at: new Date().toISOString() })
      .in("id", ids);
    if (e) setError(e.message);
    setSelecting(null);
    await api.reload();
  }

  // Taken back only while it is still waiting: the condition is checked by the
  // database, so an e-mail that has just left is never shown as cancelled.
  async function cancelSend(c: EmailCampaign, edit: boolean) {
    if (!supabase) return;
    setError(null);
    const { data, error: e } = await supabase
      .from("admin_email_campaigns")
      .update({ status: "cancelled" })
      .eq("id", c.id)
      .eq("status", "scheduled")
      .select("id");
    if (e || !data?.length) setError(e?.message ?? t.sent.tooLate);
    else if (edit) {
      setEdited(c);
      setComposing(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
    await api.reload();
  }

  // Follow a scheduled e-mail until it has left.
  const { reload } = api;
  const waiting = api.campaigns.some((c) => c.status === "scheduled" || c.status === "sending");
  useEffect(() => {
    if (!waiting) return;
    const timer = setInterval(reload, 60_000);
    return () => clearInterval(timer);
  }, [waiting, reload]);

  const clicks = new Map(api.clicks.map((k) => [k.campaign_id, k]));

  const columns: Column<EmailCampaign>[] = [
    {
      key: "date",
      label: t.sent.colDate,
      value: dateOf,
      filter: "date",
      render: (c) => new Date(dateOf(c)).toLocaleString(locale, { dateStyle: "short", timeStyle: "short" }),
    },
    {
      key: "status",
      label: t.sent.colStatus,
      value: (c) => t.sent.status[c.status] ?? "",
      filter: "options",
      render: (c) => <Badge tone={TONES[c.status] ?? "muted"}>{t.sent.status[c.status] ?? c.status}</Badge>,
    },
    {
      key: "type",
      label: t.sent.colType,
      value: (c) => (c.type === "promotion" ? t.sent.promotion : t.sent.service),
      filter: "options",
      render: (c) => (
        <Badge tone={c.type === "promotion" ? "amber" : "teal"}>
          {c.type === "promotion" ? t.sent.promotion : t.sent.service}
        </Badge>
      ),
    },
    { key: "subject", label: t.sent.colSubject, value: (c) => c.subject, render: (c) => <span className="font-medium text-ink">{c.subject}</span> },
    { key: "target", label: t.sent.colTarget, value: (c) => segmentLabel(c.segment), filter: "options" },
    {
      key: "sent",
      label: t.sent.colSent,
      value: (c) => c.sent,
      render: (c) => (c.status === "scheduled" || c.status === "cancelled" ? "-" : t.sent.sentOf(c.sent, c.recipients, c.failed)),
    },
    {
      key: "clicks",
      label: t.sent.colClicks,
      value: (c) => clicks.get(c.id)?.people ?? -1,
      render: (c) => {
        const k = clicks.get(c.id);
        return k ? t.sent.clicksOf(k.people, c.sent) : "-";
      },
    },
  ];

  return (
    <div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">{t.sent.intro}</p>
        <div className="flex flex-wrap items-center gap-2">
          <Tooltip label={t.newEmail} align="end">
            <button type="button" className={btnPrimary} aria-label={t.newEmail} onClick={() => setComposing(true)} disabled={composing}>
              <IconCompose />
            </button>
          </Tooltip>
          {selecting ? (
            <>
              <button type="button" className={btnGhost} onClick={() => setSelecting(null)}>
                {t.cancel}
              </button>
              <button type="button" className={btnDanger} disabled={selecting.size === 0} onClick={() => trash([...selecting])}>
                <IconTrash /> {t.moveToTrash(selecting.size)}
              </button>
            </>
          ) : (
            <Tooltip label={t.deleteMode} align="end">
              <button type="button" className={btnTrash} aria-label={t.deleteMode} onClick={() => setSelecting(new Set())}>
                <IconTrash />
              </button>
            </Tooltip>
          )}
        </div>
      </div>
      {error && <p className="mt-3 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-danger-ink">{error}</p>}

      {composing && (
        <Composer
          key={edited?.id ?? "new"}
          templates={api.templates}
          initial={incoming}
          initialKey={location.key}
          edited={edited}
          onClose={() => {
            setComposing(false);
            setEdited(null);
          }}
          onSent={() => api.reload()}
        />
      )}

      <DataTable
        rows={api.campaigns}
        columns={columns}
        rowKey={(c) => c.id}
        emptyText={t.sent.empty}
        initialSort={{ key: "date", dir: "desc" }}
        selected={selecting ?? undefined}
        onSelectedChange={selecting ? setSelecting : undefined}
        expanded={(c) => (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
            <div>
              <p className="text-sm font-semibold text-ink">{c.subject}</p>
              <p className="mt-2 text-sm whitespace-pre-line text-muted">{plain(c.message)}</p>
              {c.cta_label && <p className="mt-2 text-xs text-muted">[{c.cta_label}] {c.cta_url}</p>}
              {c.status === "scheduled" && (
                <div className="mt-4 flex flex-wrap gap-2">
                  <button type="button" className={btnPrimary} disabled={composing} onClick={() => cancelSend(c, true)}>
                    <IconPencil /> {t.sent.edit}
                  </button>
                  <button type="button" className={btnDanger} onClick={() => cancelSend(c, false)}>
                    {t.sent.cancelSend}
                  </button>
                </div>
              )}
              {clicks.has(c.id) && (
                <div className="mt-4">
                  <p className="text-xs font-bold text-muted">{t.sent.clicksByPage}</p>
                  <ul className="mt-1 text-sm text-ink">
                    {Object.entries(clicks.get(c.id)!.pages)
                      .sort((a, b) => b[1] - a[1])
                      .map(([path, n]) => (
                        <li key={path} className="flex max-w-sm justify-between gap-4 border-b border-black/5 py-1">
                          <span className="truncate">{path}</span>
                          <span className="font-semibold">{n}</span>
                        </li>
                      ))}
                  </ul>
                  <p className="mt-1 text-xs text-muted">{t.sent.clicksHint}</p>
                </div>
              )}
            </div>
            <div className="space-y-3">
              <EmailPreview firstName="" paragraphs={toParagraphs(c.message)} ctaLabel={c.cta_label ?? undefined} promotion={c.type === "promotion"} emailLang="fr" />
              {c.message_en && (
                <EmailPreview firstName="" paragraphs={toParagraphs(c.message_en)} ctaLabel={c.cta_label_en ?? c.cta_label ?? undefined} promotion={c.type === "promotion"} emailLang="en" />
              )}
            </div>
          </div>
        )}
      />
    </div>
  );
}
