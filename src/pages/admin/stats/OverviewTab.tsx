import { useLanguage } from "../../../i18n";
import { localize } from "../../../lib/i18nText";
import { ADMIN_T, adminLocale } from "../../adminI18n";
import { formatMoney } from "../../../lib/money";
import { useAdminStats } from "../../../lib/adminData";
import type { DisplayCurrency } from "../../../lib/useDisplayCurrency";
import DataTable, { type Column } from "../DataTable";
import { Card, FunnelChart } from "../charts";
import type { SaleRow } from "./SalesTab";
import { useAdminContext } from "../useAdminContext";

export default function OverviewTab({ currency }: { currency: DisplayCurrency }) {
  const { lang } = useLanguage();
  const a = ADMIN_T[lang];
  const locale = adminLocale(lang);
  const { data, loading } = useAdminContext();
  const { certs } = data;
  const { stats, error } = useAdminStats("overview");

  if (error) return <p className="mt-6 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-danger-ink">{a.dt.loadError}</p>;
  if (!stats || loading) return <p className="mt-8 text-sm text-muted">{a.loading}</p>;

  // Other currencies are never added to the euros.
  const otherRevenue = Object.entries(stats.revenue)
    .filter(([c]) => c !== "eur")
    .map(([c, cents]) => formatMoney(cents, c, locale))
    .join(" + ");

  const certName = (id: string) => {
    const c = certs.find((x) => x.id === id);
    return c ? localize(c.name, lang) : id;
  };
  const columns: Column<SaleRow>[] = [
    {
      key: "buyer",
      label: a.st.colBuyer,
      value: (p) => p.buyer,
      render: (p) => (
        <span className="font-medium text-ink">
          {p.first_name ?? p.email ?? "-"}
          <span className="block text-xs font-normal text-muted">{p.email}</span>
        </span>
      ),
    },
    { key: "cert", field: "certification_id", label: a.st.colCertification, value: (p) => certName(p.certification_id), labelOf: certName, filter: "options" },
    { key: "source", label: a.st.colSource, value: (p) => a.sourceLabel(p.source), labelOf: a.sourceLabel, filter: "options" },
    {
      key: "amount",
      field: currency === "eur" ? "amount" : "usd",
      label: a.st.colAmount,
      value: (p) => (currency === "eur" ? p.amount : p.usd),
      align: "right",
      render: (p) =>
        currency === "eur" ? formatMoney(p.amount, p.currency, locale) : p.usd !== null ? formatMoney(p.usd, "usd", locale) : "-",
    },
    {
      key: "date",
      field: "created_at",
      label: a.st.colDate,
      value: (p) => p.created_at,
      filter: "date",
      render: (p) => new Date(p.created_at).toLocaleDateString(locale),
    },
  ];

  // Every account but the admin's own test one.
  const funnelRows = [
    { label: a.st.funnelSignups, value: stats.funnel.signups },
    { label: a.st.funnelAnswered, value: stats.funnel.answered },
    { label: a.st.funnelExam, value: stats.funnel.exam },
    { label: a.st.funnelBought, value: stats.funnel.bought },
    { label: a.st.funnelActive, value: stats.funnel.active },
  ];

  const kpis = [
    { label: a.kpiUsers, value: stats.users },
    { label: a.kpiActiveAccess, value: stats.active_access },
    currency === "eur"
      ? {
          label: a.kpiRevenue,
          value: formatMoney(stats.revenue.eur ?? 0, "eur", locale),
          hint: otherRevenue ? `+ ${otherRevenue}` : undefined,
        }
      : { label: a.kpiRevenue, value: formatMoney(stats.revenue_usd, "usd", locale), hint: a.st.kpiRevenueHintUsd },
    // Euros: an estimate (the real amount minus Gumroad's share). Dollars:
    // Gumroad's own price minus its fee, exactly what lands in the balance.
    {
      label: a.st.kpiNet,
      value: currency === "eur" ? formatMoney(stats.net_eur, "eur", locale) : formatMoney(stats.net_usd, "usd", locale),
      hint: currency === "eur" ? a.st.kpiNetHint(stats.net_eur_unknown) : a.st.kpiNetHintUsd(stats.net_usd_unknown),
    },
    { label: a.kpiSales7d, value: stats.sales_7d },
    { label: a.kpiSessions7d, value: stats.exams_7d },
  ];

  return (
    <>
      <div className="mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {kpis.map((k) => (
          <div key={k.label} className="rounded-2xl border border-black/8 bg-white p-4">
            <p className="font-display text-2xl font-semibold text-ink">{k.value}</p>
            <p className="mt-1 text-xs text-muted">{k.label}</p>
            {k.hint && <p className="mt-0.5 text-[11px] text-muted/80">{k.hint}</p>}
          </div>
        ))}
      </div>

      <div className="mt-6">
        <Card title={a.st.funnelAll}>
          <FunnelChart rows={funnelRows} dropLabel={a.st.funnelDrop} />
          <p className="mt-4 text-center text-[11px] text-muted/80">{a.st.funnelAllNote}</p>
        </Card>
      </div>

      <DataTable
        title={a.recentSales}
        source={{ list: "sales", args: { sales_only: true } }}
        columns={columns}
        rowKey={(p) => p.id}
        initialSort={{ key: "date", dir: "desc" }}
        emptyText={a.noSalesYet}
      />
    </>
  );
}
