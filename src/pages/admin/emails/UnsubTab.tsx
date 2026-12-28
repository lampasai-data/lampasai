import { useLanguage } from "../../../i18n";
import { adminLocale } from "../../../i18n/admin";
import { EMAIL_T } from "../../../i18n/adminEmails";
import DataTable, { type Column } from "../../../components/admin/DataTable";

export default function UnsubTab() {
  const { lang } = useLanguage();
  const t = EMAIL_T[lang];
  const locale = adminLocale(lang);

  type Row = { id: string; first_name: string | null; email: string | null; created_at: string };
  const columns: Column<Row>[] = [
    {
      key: "name",
      field: "first_name",
      label: t.unsub.colName,
      value: (r) => r.first_name ?? "",
      render: (r) => <span className="font-medium text-ink">{r.first_name ?? "-"}</span>,
    },
    { key: "email", label: t.unsub.colEmail, value: (r) => r.email ?? "" },
    {
      key: "date",
      field: "created_at",
      label: t.unsub.colDate,
      value: (r) => r.created_at,
      filter: "date",
      render: (r) => new Date(r.created_at).toLocaleString(locale),
    },
  ];

  return (
    <div>
      <p className="mt-5 text-sm text-muted">{t.unsub.intro}</p>
      <DataTable
        source={{ list: "unsubscribed" }}
        columns={columns}
        rowKey={(r) => r.id}
        emptyText={t.unsub.empty}
        initialSort={{ key: "date", dir: "desc" }}
      />
    </div>
  );
}
