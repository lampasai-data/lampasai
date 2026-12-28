import { useLanguage } from "../../../i18n";
import { localize } from "../../../lib/i18nText";
import { adminLocale, labelled } from "../../../i18n/admin";
import { AUDIT_T } from "../../../i18n/adminAudit";
import { EMAIL_T, type SegmentId, type TemplateCategory } from "../../../i18n/adminEmails";
import DataTable, { type Column } from "../../../components/admin/DataTable";
import { useAdminContext } from "../../../hooks/useAdminContext";

interface JournalRow {
  id: number;
  created_at: string;
  actor: string;
  action: string;
  target_type: string | null;
  target_id: string | null;
  target_label: string | null;
  detail: Record<string, unknown> | null;
  /** The account named in the detail, when it still exists. */
  account: string | null;
}

export default function JournalTab() {
  const { lang } = useLanguage();
  const t = AUDIT_T[lang];
  const locale = adminLocale(lang);
  const { data } = useAdminContext();

  const actionLabel = (action: string) => t.journal.actions[action] ?? action.replace(/_/g, " ");
  const actorLabel = (actor: string) => (actor === "system" ? t.journal.system : actor);
  const targetLabel = (r: JournalRow) => {
    const kind = r.target_type ? (t.journal.targets[r.target_type] ?? r.target_type) : "";
    return r.target_label ? (kind ? labelled(kind, r.target_label, lang) : r.target_label) : kind;
  };

  function detailOf(r: JournalRow) {
    const d = r.detail ?? {};
    const certId = typeof d.certification_id === "string" ? d.certification_id : null;
    const cert = data.certs.find((c) => c.id === certId);
    const userId = typeof d.user_id === "string" ? d.user_id : null;
    return t.journal.describe(r.action, d, {
      segment:
        typeof d.segment === "string" ? (EMAIL_T[lang].segments[d.segment as SegmentId]?.label ?? null) : null,
      certification: cert ? localize(cert.name, lang) : null,
      account: r.account ?? userId,
      category:
        typeof d.category === "string" ? (EMAIL_T[lang].categories[d.category as TemplateCategory] ?? d.category) : null,
      locale,
    });
  }

  const columns: Column<JournalRow>[] = [
    {
      key: "date",
      field: "created_at",
      label: t.journal.colDate,
      value: (r) => r.created_at,
      filter: "date",
      render: (r) => <span className="whitespace-nowrap">{new Date(r.created_at).toLocaleString(locale)}</span>,
    },
    {
      key: "by",
      field: "actor",
      label: t.journal.colBy,
      filter: "options",
      value: (r) => actorLabel(r.actor),
      labelOf: actorLabel,
    },
    {
      key: "action",
      label: t.journal.colAction,
      filter: "options",
      value: (r) => actionLabel(r.action),
      labelOf: actionLabel,
      render: (r) => <span className="font-medium text-ink">{actionLabel(r.action)}</span>,
    },
    { key: "target", label: t.journal.colTarget, value: targetLabel },
    { key: "detail", label: t.journal.colDetail, value: detailOf, also: ["account"] },
  ];

  return (
    <div>
      <p className="mt-5 text-sm text-muted">{t.journal.intro}</p>
      <DataTable
        source={{ list: "journal" }}
        columns={columns}
        rowKey={(r) => String(r.id)}
        emptyText={t.journal.empty}
        initialSort={{ key: "date", dir: "desc" }}
      />
    </div>
  );
}
