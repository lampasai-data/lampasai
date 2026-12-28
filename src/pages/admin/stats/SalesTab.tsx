import { useLanguage } from "../../../i18n";
import { localize } from "../../../lib/i18nText";
import { dayBuckets, rangeArgs, useAdminStats } from "../../../lib/adminData";
import { bucketTitle, type DateRange } from "../../../lib/dateRange";
import { formatMoney } from "../../../lib/money";
import { ADMIN_T, adminLocale, labelled } from "../../../i18n/admin";
import Badge from "../../../components/admin/Badge";
import { Card, Donut, Kpi, KpiGrid, TimeLine } from "../../../components/admin/charts";
import DataTable, { type Column } from "../../../components/admin/DataTable";
import { useAdminContext } from "../../../hooks/useAdminContext";

/** A row of the "sales" list. `net` and `usd` are null when Gumroad's fee is unknown. */
export interface SaleRow {
  id: string;
  buyer: string;
  first_name: string | null;
  email: string | null;
  certification_id: string;
  source: string;
  status: string;
  amount: number;
  currency: string;
  net: number | null;
  usd: number | null;
  created_at: string;
  expires_at: string;
}

export default function SalesTab({ range }: { range: DateRange }) {
  const { lang } = useLanguage();
  const a = ADMIN_T[lang];
  const st = a.st;
  const locale = adminLocale(lang);
  const { data, loading } = useAdminContext();
  const { certs } = data;
  const { stats, error } = useAdminStats("sales", range);

  if (error) return <p className="mt-6 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-danger-ink">{a.dt.loadError}</p>;
  if (!stats || loading) return <p className="mt-8 text-sm text-muted">{a.loading}</p>;

  const eur = (cents: number) => formatMoney(cents, "eur", locale);
  const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(locale);
  const certName = (id: string) => {
    const c = certs.find((x) => x.id === id);
    return c ? localize(c.name, lang) : id;
  };
  const buyerName = (p: SaleRow) => (p.first_name ? `${p.first_name} (${p.email ?? ""})` : (p.email ?? "-"));

  // Euros and other currencies are never added together: charts and headline
  // figures are EUR, any other currency is listed beside them. The euro net is
  // an estimate: the real amount minus the share Gumroad reports as its fee.
  const revenue = stats.revenue.eur ?? 0;
  const otherRevenue = Object.entries(stats.revenue)
    .filter(([c]) => c !== "eur")
    .map(([c, cents]) => formatMoney(cents, c, locale))
    .join(" + ");
  const { vouchers } = stats;

  const buckets = dayBuckets(stats.days, range);
  const bySource = ["gumroad", "stripe"].map((source) => {
    const row = stats.by_source[source] ?? { cents: 0, n: 0 };
    return { label: a.sourceLabel(source), value: row.cents, hint: st.salesCount(row.n) };
  });
  const byCert = certs.map((c) => {
    const row = stats.by_cert[c.id] ?? { cents: 0, n: 0 };
    return { label: certName(c.id), value: row.cents, hint: st.salesCount(row.n) };
  });

  const columns: Column<SaleRow>[] = [
    { key: "date", field: "created_at", label: st.colDate, value: (p) => p.created_at, filter: "date", render: (p) => fmtDate(p.created_at) },
    { key: "buyer", label: st.colBuyer, value: buyerName, render: (p) => <span className="font-medium text-ink">{buyerName(p)}</span> },
    { key: "cert", field: "certification_id", label: st.colCertification, value: (p) => certName(p.certification_id), labelOf: certName, filter: "options" },
    { key: "source", label: st.colSource, value: (p) => a.sourceLabel(p.source), labelOf: a.sourceLabel, filter: "options" },
    {
      key: "amount",
      label: st.colAmount,
      value: (p) => p.amount,
      align: "right",
      render: (p) => (p.source === "voucher" ? "-" : formatMoney(p.amount, p.currency, locale)),
    },
    {
      key: "net",
      label: st.colNet,
      value: (p) => p.net,
      align: "right",
      render: (p) =>
        p.net === null ? (
          "-"
        ) : (
          <span className="font-medium text-ink">{formatMoney(p.net, p.currency, locale)}</span>
        ),
    },
    {
      key: "status",
      label: st.colStatus,
      value: (p) => st.statusLabel(p.status),
      labelOf: st.statusLabel,
      filter: "options",
      render: (p) => <Badge tone={p.status === "paid" ? "green" : "muted"}>{st.statusLabel(p.status)}</Badge>,
    },
    { key: "expires", field: "expires_at", label: st.colExpires, value: (p) => p.expires_at, filter: "date", render: (p) => fmtDate(p.expires_at) },
  ];

  return (
    <>
      <KpiGrid>
        <Kpi label={st.kpiRevenue} value={eur(revenue)} detail={otherRevenue ? `+ ${otherRevenue}` : st.kpiRevenueHint} />
        <Kpi label={st.kpiFees} value={eur(stats.fees)} detail={st.kpiFeesHint} detailAlign="end" />
        <Kpi label={st.kpiNet} value={eur(stats.net)} detail={st.kpiNetHint(stats.unknown_fees)} />
        <Kpi label={st.kpiSales} value={stats.sales} detail={vouchers ? `+ ${vouchers} voucher${vouchers > 1 ? "s" : ""}` : undefined} detailAlign="end" />
        <Kpi label={st.kpiAvgBasket} value={stats.sales_eur ? eur(revenue / stats.sales_eur) : "-"} />
        <Kpi label={st.kpiActiveAccess} value={stats.active_access} />
      </KpiGrid>

      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        <Card title={st.bySource}>
          <Donut rows={bySource} format={eur} totalLabel={st.donutTotal} otherLabel={st.other} />
        </Card>
        <Card title={st.byCertification}>
          <Donut rows={byCert} format={eur} totalLabel={st.donutTotal} otherLabel={st.other} />
        </Card>
      </div>

      <div className="mt-4">
        <Card title={st.revenueByWeek}>
          <TimeLine
            buckets={buckets}
            locale={locale}
            format={eur}
            tooltip={(b) => labelled(bucketTitle(b, locale, st.weekOf), `${eur(b.value)} · ${st.salesCount(b.count)}`, lang)}
          />
        </Card>
      </div>

      <DataTable
        title={st.allSales}
        source={{ list: "sales", args: rangeArgs(range) }}
        columns={columns}
        rowKey={(p) => p.id}
        initialSort={{ key: "date", dir: "desc" }}
      />
    </>
  );
}
