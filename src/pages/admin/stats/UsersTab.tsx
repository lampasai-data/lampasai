import { useLanguage } from "../../../i18n";
import { dayBuckets, rangeArgs, useAdminStats } from "../../../lib/adminData";
import { bucketTitle, type DateRange } from "../../../lib/dateRange";
import { ADMIN_T, adminLocale, labelled, percent } from "../../../i18n/admin";
import { Card, Kpi, KpiGrid, StepBars, TimeLine } from "../../../components/admin/charts";
import DataTable, { type Column } from "../../../components/admin/DataTable";
import type { UserRow } from "../AdminUsers";

export default function UsersTab({ range }: { range: DateRange }) {
  const { lang } = useLanguage();
  const a = ADMIN_T[lang];
  const st = a.st;
  const locale = adminLocale(lang);
  const { stats, error } = useAdminStats("users", range);

  if (error) return <p className="mt-6 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-danger-ink">{a.dt.loadError}</p>;
  if (!stats) return <p className="mt-8 text-sm text-muted">{a.loading}</p>;

  // Journey of the people who signed up in the period, wherever they are now.
  const total = stats.signups;
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);
  const funnel = [
    { label: st.funnelSignups, value: total },
    { label: st.funnelExam, value: stats.exam, hint: percent(pct(stats.exam), lang) },
    { label: st.funnelBought, value: stats.bought, hint: percent(pct(stats.bought), lang) },
    { label: st.funnelActive, value: stats.with_access, hint: percent(pct(stats.with_access), lang) },
  ];
  const buckets = dayBuckets(stats.days, range);

  const columns: Column<UserRow>[] = [
    { key: "name", field: "first_name", label: st.colName, value: (p) => p.first_name ?? "", render: (p) => <span className="font-medium text-ink">{p.first_name ?? "-"}</span> },
    { key: "email", label: st.colEmail, value: (p) => p.email ?? "" },
    { key: "plan", label: st.colPlan, value: (p) => p.plan, filter: "options", render: (p) => <span className="capitalize">{p.plan}</span> },
    {
      key: "signed",
      field: "created_at",
      label: st.colSignedUp,
      value: (p) => p.created_at,
      filter: "date",
      render: (p) => new Date(p.created_at).toLocaleDateString(locale),
    },
  ];

  const dormantColumns: Column<UserRow>[] = [
    ...columns.filter((c) => c.key !== "plan"),
    { key: "days", label: st.colDaysSince, value: (p) => p.days, align: "right" },
  ];

  return (
    <>
      <KpiGrid>
        <Kpi label={st.kpiSignupsPeriod} value={total} detail={st.kpiSignupsTotalHint(stats.users)} />
        <Kpi label={st.kpiActivePeriod} value={stats.active} />
        <Kpi label={st.kpiNewBuyers} value={stats.new_buyers} />
        <Kpi label={st.kpiDormant} value={stats.dormant} />
        <Kpi label={st.kpiActivation} value={total ? percent(pct(stats.exam), lang) : "-"} detail={st.kpiActivationHint(stats.exam)} />
      </KpiGrid>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title={st.signupsByWeek}>
          <TimeLine
            buckets={buckets}
            locale={locale}
            format={String}
            tooltip={(b) => labelled(bucketTitle(b, locale, st.weekOf), b.value, lang)}
          />
        </Card>
        <Card title={st.funnel}>
          <StepBars rows={funnel} total={Math.max(total, 1)} />
        </Card>
      </div>

      <DataTable
        title={st.dormantSignups}
        // Signed up in the period, then nothing at all: same definition as the alert.
        source={{ list: "users", args: { ...rangeArgs(range), segment: "dormant_signups" } }}
        columns={dormantColumns}
        rowKey={(p) => p.id}
        initialSort={{ key: "signed", dir: "desc" }}
      />

      <DataTable
        title={st.latestSignups}
        source={{ list: "users", args: rangeArgs(range) }}
        columns={columns}
        rowKey={(p) => p.id}
        initialSort={{ key: "signed", dir: "desc" }}
      />
    </>
  );
}
