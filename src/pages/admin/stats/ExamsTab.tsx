import { useLanguage } from "../../../i18n";
import { localize } from "../../../lib/i18nText";
import { dayBuckets, rangeArgs, useAdminStats } from "../../../lib/adminData";
import { bucketTitle, type DateRange } from "../../../lib/dateRange";
import { ADMIN_T, adminLocale, labelled, percent } from "../../../i18n/admin";
import { Card, HBars, Kpi, KpiGrid, TimeLine } from "../../../components/admin/charts";
import DataTable, { type Column } from "../../../components/admin/DataTable";
import { useAdminContext } from "../../../hooks/useAdminContext";

interface CertRow {
  id: string;
  name: string;
  sales: number;
  sessions: number;
  candidates: number;
  avgScore: number | null;
}
interface TopRow {
  id: string;
  name: string;
  points: number;
  exams: number;
  avg: number | null;
}

const ratio = (correct: number, total: number) => (total > 0 ? Math.round((correct / total) * 100) : null);

export default function ExamsTab({ range }: { range: DateRange }) {
  const { lang } = useLanguage();
  const a = ADMIN_T[lang];
  const st = a.st;
  const locale = adminLocale(lang);
  const { data, loading } = useAdminContext();
  const { stats, error } = useAdminStats("exams", range);

  if (error) return <p className="mt-6 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-danger-ink">{a.dt.loadError}</p>;
  if (!stats || loading) return <p className="mt-8 text-sm text-muted">{a.loading}</p>;

  const timeline = dayBuckets(stats.days, range);
  const distribution = st.scoreBuckets.map((label, i) => ({
    label,
    value: stats.scores[i],
    hint: percent(stats.exams ? Math.round((stats.scores[i] / stats.exams) * 100) : 0, lang),
  }));

  const certRows: CertRow[] = data.certs.map((c) => {
    const row = stats.by_cert[c.id];
    return {
      id: c.id,
      name: localize(c.name, lang),
      sales: stats.sales_by_cert[c.id] ?? 0,
      sessions: row?.sessions ?? 0,
      candidates: row?.candidates ?? 0,
      // Weighted by question count: a 200-question run counts for more than a 20-question one.
      avgScore: row ? ratio(row.correct, row.answered) : null,
    };
  });

  const certColumns: Column<CertRow>[] = [
    { key: "cert", label: st.colCertification, value: (c) => c.name, render: (c) => <span className="font-medium text-ink">{c.name}</span> },
    { key: "sales", label: st.colSales, value: (c) => c.sales },
    { key: "sessions", label: st.colExams, value: (c) => c.sessions },
    { key: "candidates", label: st.colCandidates, value: (c) => c.candidates },
    { key: "avg", label: st.colAvgScore, value: (c) => c.avgScore, render: (c) => (c.avgScore !== null ? percent(c.avgScore, lang) : "-") },
  ];
  const topColumns: Column<TopRow>[] = [
    { key: "name", label: a.statsUser, value: (r) => r.name, render: (r) => <span className="font-medium text-ink">{r.name}</span> },
    { key: "points", label: st.colPoints, value: (r) => r.points, render: (r) => r.points.toLocaleString(locale) },
    { key: "exams", label: st.colExams, value: (r) => r.exams },
    { key: "avg", label: st.colAvgScore, value: (r) => r.avg, render: (r) => (r.avg !== null ? percent(r.avg, lang) : "-") },
  ];

  return (
    <>
      <KpiGrid>
        <Kpi label={st.kpiExams} value={stats.exams} />
        <Kpi label={st.kpiAvgScore} value={stats.answered ? percent(ratio(stats.correct, stats.answered) ?? 0, lang) : "-"} />
        <Kpi label={st.kpiCandidates} value={stats.candidates} />
        <Kpi label={st.kpiPerCandidate} value={stats.candidates ? (stats.exams / stats.candidates).toFixed(1) : "-"} />
      </KpiGrid>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <Card title={st.examsByWeek}>
            <TimeLine
              buckets={timeline}
              locale={locale}
              format={String}
              tooltip={(b) => labelled(bucketTitle(b, locale, st.weekOf), st.sessionsCount(b.value), lang)}
            />
          </Card>
        </div>
        <Card title={st.scoreDistribution}>
          <HBars rows={distribution} total={Math.max(stats.exams, 1)} />
        </Card>
      </div>

      <DataTable title={st.perCertification} rows={certRows} columns={certColumns} rowKey={(c) => c.id} />
      <DataTable
        title={st.topMonth}
        source={{ list: "top", args: rangeArgs(range) }}
        columns={topColumns}
        rowKey={(r) => r.id}
        initialSort={{ key: "points", dir: "desc" }}
        emptyText={st.noSessionThisMonth}
      />
    </>
  );
}
