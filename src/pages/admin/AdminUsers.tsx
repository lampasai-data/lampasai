import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useLanguage } from "../../i18n";
import { localize } from "../../lib/i18nText";
import { loadList, loadListIds, type UserSegment } from "../../lib/adminData";
import DeleteAccountsModal from "../../components/admin/DeleteAccountsModal";
import { ADMIN_T, adminLocale, percent } from "../../i18n/admin";
import Avatar from "../../components/Avatar";
import Badge from "../../components/admin/Badge";
import DataTable, { type Column } from "../../components/admin/DataTable";
import { useAdminContext } from "../../hooks/useAdminContext";

type AccessStatus = "active" | "expired" | "none";
type AccessOrigin = "paid" | "voucher" | "both" | "none";

/** A row of the "users" list: see fn_admin_people() in the database. */
export interface UserRow {
  id: string;
  email: string | null;
  first_name: string | null;
  language: string | null;
  avatar_url: string | null;
  plan: string;
  created_at: string;
  is_admin: boolean;
  status: AccessStatus;
  // How the current access was obtained: bought, unlocked with a voucher, or both.
  origin: AccessOrigin;
  /** Certifications open today, comma-separated ids. */
  certs: string;
  access_end: string | null;
  exams: number;
  last_exam: string | null;
  answers: number;
  correct: number;
  last_login: string | null;
  days: number;
  /** Voucher codes used, separated by spaces. */
  codes: string | null;
}

export default function AdminUsers() {
  const { lang } = useLanguage();
  const a = ADMIN_T[lang];
  const locale = adminLocale(lang);
  const { data, loading, reload } = useAdminContext();
  const location = useLocation();
  const navigate = useNavigate();

  // An alert can open this page pre-filtered on a segment (location state).
  const initialSegment = (location.state as { segment?: UserSegment } | null)?.segment ?? null;
  const [segment, setSegment] = useState<UserSegment | null>(initialSegment);
  // Tick people (the header box ticks every row of the current filter) to write
  // to them or delete them; the action bar shows up as soon as one is ticked.
  const [picking, setPicking] = useState<Set<string>>(new Set());
  const [deleting, setDeleting] = useState<string[] | null>(null);
  const writeTo = (ids: string[]) => navigate("/admin/emails", { state: { compose: { ids } } });

  const [version, setVersion] = useState(0);
  const cleanupCount = data.counts.segments.cleanup ?? 0;

  // A tick never survives a change of list: a delete must only ever hit rows
  // of the list on screen.
  useEffect(() => setPicking(new Set()), [segment]);

  async function deleteWholeSegment() {
    if (!segment) return;
    try {
      setDeleting(await loadListIds("users", { segment }));
    } catch {
      setVersion((v) => v + 1); // the table reads itself again and says what's wrong
    }
  }

  const certName = (id: string) => {
    const c = data.certs.find((x) => x.id === id);
    return c ? localize(c.name, lang) : id;
  };
  // Short name of the certification(s) the user can use today.
  const shortCert = (id: string) => {
    const c = data.certs.find((x) => x.id === id);
    if (!c) return id;
    if (c.slug === "snowflake") return "Snowflake";
    if (c.slug === "power-bi") return "Power BI";
    return localize(c.name, lang);
  };
  const certsLabel = (ids: string) => ids.split(",").filter(Boolean).map(shortCert).join(", ");
  const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(locale);
  const statusLabel: Record<AccessStatus, string> = {
    active: a.filterActive,
    expired: a.filterExpired,
    none: a.noAccess,
  };
  const statusTone = { active: "green", expired: "amber", none: "muted" } as const;
  const originLabel: Record<AccessOrigin, string> = {
    paid: a.originPaid,
    voucher: a.originVoucher,
    both: a.originBoth,
    none: "-",
  };
  const originTone = { paid: "green", voucher: "teal", both: "teal", none: "muted" } as const;

  const fmtDateTime = (iso: string) =>
    new Date(iso).toLocaleString(locale, { dateStyle: "short", timeStyle: "short" });

  const columns: Column<UserRow>[] = [
    {
      key: "avatar",
      label: a.colAvatar,
      render: (r) => <Avatar src={r.avatar_url} firstName={r.first_name} email={r.email} />,
    },
    {
      key: "user",
      field: "first_name",
      label: a.colUser,
      value: (r) => r.first_name ?? "",
      render: (r) => (
        <span className="font-medium text-ink">
          {r.first_name ?? "-"}
          {r.is_admin && (
            <span className="ml-2 align-middle">
              <Badge tone="teal">admin</Badge>
            </span>
          )}
        </span>
      ),
    },
    { key: "email", label: a.colEmail, value: (r) => r.email ?? "" },
    {
      key: "access",
      field: "status",
      label: a.colAccess,
      value: (r) => statusLabel[r.status],
      labelOf: (v) => statusLabel[v as AccessStatus],
      filter: "options",
      render: (r) => (
        <span>
          <Badge tone={statusTone[r.status]}>{statusLabel[r.status]}</Badge>
        </span>
      ),
    },
    {
      key: "origin",
      label: a.colOrigin,
      value: (r) => originLabel[r.origin],
      labelOf: (v) => originLabel[v as AccessOrigin],
      filter: "options",
      render: (r) => (r.origin === "none" ? "-" : <Badge tone={originTone[r.origin]}>{originLabel[r.origin]}</Badge>),
    },
    {
      key: "certification",
      field: "certs",
      label: a.colCertification,
      value: (r) => certsLabel(r.certs),
      labelOf: certsLabel,
      filter: "options",
      render: (r) => certsLabel(r.certs) || "-",
    },
    {
      key: "code",
      field: "codes",
      label: a.colCode,
      value: (r) => r.codes ?? "",
      render: (r) =>
        r.codes ? (
          <span className="block space-y-1">
            {r.codes.split(" ").map((code) => (
              <span key={code} className="block font-mono font-medium whitespace-nowrap text-ink">
                {code}
              </span>
            ))}
          </span>
        ) : (
          "-"
        ),
    },
    {
      key: "language",
      label: a.colLanguage,
      value: (r) => a.langValue(r.language),
      labelOf: a.langValue,
      filter: "options",
    },
    {
      key: "until",
      field: "access_end",
      label: a.colAccessEnd,
      value: (r) => r.access_end,
      filter: "date",
      render: (r) => (r.access_end ? fmtDate(r.access_end) : "-"),
    },
    { key: "exams", label: a.colSessions, value: (r) => r.exams },
    {
      key: "answers",
      label: a.colAnswers,
      value: (r) => r.answers,
      render: (r) => {
        if (r.answers === 0) return "-";
        return (
          <span className="whitespace-nowrap">
            {r.answers.toLocaleString(locale)} · {percent(Math.round((r.correct / r.answers) * 100), lang)}
          </span>
        );
      },
    },
    {
      key: "last",
      field: "last_exam",
      label: a.colLastActivity,
      value: (r) => r.last_exam,
      filter: "date",
      render: (r) => (r.last_exam ? fmtDate(r.last_exam) : "-"),
    },
    {
      key: "login",
      field: "last_login",
      label: a.colLastLogin,
      value: (r) => r.last_login,
      filter: "date",
      render: (r) => <span className="whitespace-nowrap">{r.last_login ? fmtDateTime(r.last_login) : "-"}</span>,
    },
    {
      key: "signed",
      field: "created_at",
      label: a.statsSignedUp,
      value: (r) => r.created_at,
      filter: "date",
      render: (r) => fmtDate(r.created_at),
    },
  ];

  return (
    <section className="w-full max-w-[1600px] px-6 lg:px-8 pt-8 pb-16">
      <h1 className="font-display text-2xl font-semibold text-ink">{a.usersTitle}</h1>
      <p className="mt-2 text-sm text-muted">{a.usersSubtitle}</p>

      {segment && (
        <p className="mt-5 inline-flex items-center gap-2 rounded-full bg-amber/20 py-1 pr-1.5 pl-3 text-xs font-semibold text-amber-ink">
          {a.al.segment(a.al.segments[segment])}
          <button
            type="button"
            aria-label={a.dt.clear}
            onClick={() => setSegment(null)}
            className="flex h-5 w-5 items-center justify-center rounded-full bg-black/10 text-sm leading-none hover:bg-black/20"
          >
            ×
          </button>
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {picking.size > 0 ? (
          <>
            <span className="mr-1 text-sm font-semibold text-ink">{a.selectedN(picking.size)}</span>
            <button
              type="button"
              onClick={() => writeTo([...picking])}
              className="brand-gradient inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-[#ffffff] hover:opacity-90"
            >
              {a.writeToN(picking.size)}
            </button>
            <button
              type="button"
              onClick={() => setDeleting([...picking])}
              className="inline-flex items-center rounded-full border border-red-500/40 px-4 py-2 text-sm font-medium text-danger-ink hover:bg-red-500/10"
            >
              {a.deleteN(picking.size)}
            </button>
            <button type="button" onClick={() => setPicking(new Set())} className="inline-flex items-center rounded-full border border-black/12 px-4 py-2 text-sm font-medium text-ink hover:bg-black/[0.04]">
              {a.dt.clear}
            </button>
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={() => setSegment("cleanup")}
              disabled={cleanupCount === 0}
              className="inline-flex items-center rounded-full border border-black/12 px-4 py-2 text-sm font-medium text-ink hover:bg-black/[0.04] disabled:opacity-40"
            >
              {a.cleanupButton(cleanupCount)}
            </button>
            {segment === "cleanup" && cleanupCount > 0 && (
              <button
                type="button"
                onClick={deleteWholeSegment}
                className="inline-flex items-center rounded-full bg-[#e5484d] px-3 py-1.5 text-xs font-medium text-[#ffffff] hover:opacity-90"
              >
                {a.deleteAllShown(cleanupCount)}
              </button>
            )}
          </>
        )}
      </div>

      {loading ? (
        <p className="mt-6 text-sm text-muted">{a.loading}</p>
      ) : (
        <DataTable
          selected={picking}
          onSelectedChange={setPicking}
          source={{ list: "users", args: segment ? { segment } : {}, version }}
          columns={columns}
          rowKey={(r) => r.id}
          searchPlaceholder={a.usersSearch}
          emptyText={a.noUserMatch}
          initialSort={{ key: "signed", dir: "desc" }}
          expanded={(r) => <UserDetail userId={r.id} certName={certName} />}
        />
      )}
      {deleting && (
        <DeleteAccountsModal
          ids={deleting}
          onClose={() => {
            setDeleting(null);
          }}
          onDone={() => {
            setPicking(new Set());
            setVersion((v) => v + 1);
            reload();
          }}
        />
      )}
    </section>
  );
}

type PurchaseLine = { id: string; certification_id: string; source: string; created_at: string; expires_at: string };
type ExamLine = { id: string; certification_id: string; correct_count: number; total_count: number; completed_at: string };

// Purchases and last exams of one person, read when their row is opened.
function UserDetail({ userId, certName }: { userId: string; certName: (id: string) => string }) {
  const { lang } = useLanguage();
  const a = ADMIN_T[lang];
  const fmtDate = (iso: string) => new Date(iso).toLocaleDateString(adminLocale(lang));
  const [lines, setLines] = useState<{ purchases: PurchaseLine[]; results: ExamLine[] } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    Promise.all([
      loadList<PurchaseLine>("user_purchases", { user: userId }, { sort: "created_at", desc: true, limit: 100 }),
      loadList<ExamLine>("user_exams", { user: userId }, { sort: "completed_at", desc: true, limit: 5 }),
    ])
      .then(([p, e]) => current && setLines({ purchases: p.rows, results: e.rows }))
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [userId]);

  if (!lines) return <p className="text-sm text-muted">{failed ? a.dt.loadError : a.loading}</p>;
  const { purchases, results } = lines;
  return (
    <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
      <div>
        <h3 className="text-xs font-semibold tracking-wide text-muted uppercase">{a.purchasesHeading}</h3>
        {purchases.length === 0 ? (
          <p className="mt-2 text-sm text-muted">{a.noPurchases}</p>
        ) : (
          <ul className="mt-2 space-y-1.5 text-sm">
            {purchases.map((p) => (
              <li key={p.id}>
                <span className="font-medium text-ink">{certName(p.certification_id)}</span>
                <span className="text-muted">
                  {" · "}
                  {a.sourceLabel(p.source)}
                  {" · "}
                  {fmtDate(p.created_at)} → {fmtDate(p.expires_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <h3 className="text-xs font-semibold tracking-wide text-muted uppercase">{a.examsHeading}</h3>
        {results.length === 0 ? (
          <p className="mt-2 text-sm text-muted">{a.noExams}</p>
        ) : (
          <ul className="mt-2 space-y-1.5 text-sm">
            {results.map((r) => (
              <li key={r.id}>
                <span className="font-medium text-ink">{certName(r.certification_id)}</span>
                <span className="text-muted">
                  {" · "}
                  {r.correct_count}/{r.total_count} (
                  {percent(r.total_count > 0 ? Math.round((r.correct_count / r.total_count) * 100) : 0, lang)}){" · "}
                  {fmtDate(r.completed_at)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
