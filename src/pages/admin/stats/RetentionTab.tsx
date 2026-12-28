import { useLanguage } from "../../../i18n";
import { useAdminStats, type Share } from "../../../lib/adminData";
import type { DateRange } from "../../../lib/dateRange";
import { localize } from "../../../lib/i18nText";
import { ADMIN_T, adminLocale, percent } from "../../../i18n/admin";
import { Card, Kpi, KpiGrid, StepBars } from "../../../components/admin/charts";
import DataTable, { type Column } from "../../../components/admin/DataTable";
import { useAdminContext } from "../../../hooks/useAdminContext";

interface CohortRow {
  week: string;
  size: number;
  activated: number | null;
  retained: number | null;
  exam: number;
  bought: number;
}
interface NudgeRow {
  id: string;
  first_name: string | null;
  email: string | null;
  user: string;
  certification_id: string;
  voucher_end: string;
  answers: number;
  last_answer: string | null;
}

const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 100) : null);
const share = ([n, d]: Share) => pct(n, d);

export default function RetentionTab({ range }: { range: DateRange }) {
  const { lang } = useLanguage();
  const a = ADMIN_T[lang];
  const rt = a.rt;
  const locale = adminLocale(lang);
  const { data, loading } = useAdminContext();
  const { certs } = data;
  const { stats, error } = useAdminStats("retention", range);

  if (error) return <p className="mt-6 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-danger-ink">{a.dt.loadError}</p>;
  if (!stats || loading) return <p className="mt-8 text-sm text-muted">{a.loading}</p>;

  const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(locale);

  const total = stats.signups;
  const funnelRows = [
    { label: a.st.funnelSignups, value: total },
    ...[
      { label: rt.funnelAnswered, n: stats.answered },
      { label: rt.funnelExam, n: stats.exam },
      { label: rt.funnelVoucher, n: stats.voucher },
      { label: rt.funnelBought, n: stats.bought },
    ].map((f) => ({ label: f.label, value: f.n, hint: percent(pct(f.n, total) ?? 0, lang) })),
  ];

  // Weekly cohorts of the period's sign-ups: one row a week, so a short list.
  const cohorts: CohortRow[] = stats.cohorts.map((c) => ({
    week: `${c.week}T00:00:00`,
    size: c.size,
    activated: pct(c.act, c.act_base),
    retained: pct(c.ret, c.ret_base),
    exam: pct(c.exam, c.size) ?? 0,
    bought: pct(c.bought, c.size) ?? 0,
  }));
  const pctCell = (v: number | null) => (v === null ? "-" : percent(v, lang));
  const cohortColumns: Column<CohortRow>[] = [
    { key: "week", label: rt.colWeek, value: (c) => c.week, filter: "date", render: (c) => fmtDate(c.week) },
    { key: "size", label: rt.colSize, value: (c) => c.size },
    { key: "act", label: rt.colActivated, value: (c) => c.activated, render: (c) => pctCell(c.activated) },
    { key: "ret", label: rt.colRetained, value: (c) => c.retained, render: (c) => pctCell(c.retained) },
    { key: "exam", label: rt.colExam, value: (c) => c.exam, render: (c) => percent(c.exam, lang) },
    { key: "bought", label: rt.colBought, value: (c) => c.bought, render: (c) => percent(c.bought, lang) },
  ];

  // Voucher users about to lose access and not (yet) paying: the conversion moment.
  const certName = (id: string) => {
    const c = certs.find((x) => x.id === id);
    return c ? localize(c.name, lang) : id;
  };
  const nudgeColumns: Column<NudgeRow>[] = [
    {
      key: "user",
      label: a.colPerson,
      value: (r) => r.user,
      render: (r) => (
        <span className="font-medium text-ink">
          {r.first_name ?? "-"}
          <span className="block text-xs font-normal text-muted">{r.email}</span>
        </span>
      ),
    },
    { key: "cert", field: "certification_id", label: a.st.colCertification, value: (r) => certName(r.certification_id), labelOf: certName, filter: "options" },
    { key: "end", field: "voucher_end", label: rt.colVoucherEnd, value: (r) => r.voucher_end, filter: "date", render: (r) => fmtDate(r.voucher_end) },
    { key: "answers", label: rt.colAnswers, value: (r) => r.answers },
    { key: "last", field: "last_answer", label: rt.colLastAnswer, value: (r) => r.last_answer, filter: "date", render: (r) => (r.last_answer ? fmtDate(r.last_answer) : "-") },
  ];

  return (
    <>
      <KpiGrid>
        <Kpi
          label={rt.kpiActivation}
          value={pctCell(share(stats.act7))}
          detail={rt.kpiActivationHint(pctCell(share(stats.act1)))}
        />
        <Kpi label={rt.kpiRetW1} value={pctCell(share(stats.w1))} detail={rt.kpiRetHint} detailAlign="end" />
        <Kpi label={rt.kpiRetW4} value={pctCell(share(stats.w4))} detail={rt.kpiRetHint} />
        <Kpi
          label={rt.kpiActive7d}
          value={stats.active_7d}
          detail={rt.kpiActive7dHint(pct(stats.active_7d, stats.users) ?? 0)}
          detailAlign="end"
        />
        <Kpi
          label={rt.kpiVoucherConv}
          value={pctCell(pct(stats.voucher_buyers, stats.vouchered))}
          detail={rt.kpiVoucherConvHint(stats.voucher_buyers, stats.vouchered)}
        />
        <Kpi
          label={rt.kpiTimeToBuy}
          value={stats.days_to_buy === null ? "-" : rt.days(Math.round(stats.days_to_buy))}
          detail={rt.kpiTimeToBuyHint(stats.buyers)}
          detailAlign="end"
        />
      </KpiGrid>

      <div className="mt-6">
        <Card title={rt.funnel}>
          <StepBars rows={funnelRows} total={Math.max(total, 1)} />
        </Card>
      </div>

      <DataTable
        title={rt.cohorts}
        rows={cohorts}
        columns={cohortColumns}
        rowKey={(c) => c.week}
        initialSort={{ key: "week", dir: "desc" }}
      />
      <DataTable
        title={rt.nudge}
        source={{ list: "nudge" }}
        columns={nudgeColumns}
        rowKey={(r) => r.id}
        initialSort={{ key: "end", dir: "asc" }}
        emptyText={rt.nudgeEmpty}
      />
    </>
  );
}
