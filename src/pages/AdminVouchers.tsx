import { useEffect, useState } from "react";
import { ADMIN_T, adminLocale } from "./adminI18n";
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { loadList, loadListIds } from "../lib/adminData";
import { useCached } from "../lib/pageCache";
import { supabase } from "../lib/supabase";
import { listCertifications, type CertificationSummary } from "../lib/quizData";
import { localize } from "../lib/i18nText";
import { useLanguage } from "../i18n";
import Badge from "./admin/Badge";
import DataTable, { type Column } from "./admin/DataTable";


interface VoucherRow {
  id: string;
  code: string;
  certification_id: string;
  expires_at: string | null;
  created_at: string;
  max_redemptions: number;
  access_days: number;
  kind: "unique" | "shared";
  status: VoucherStatus;
  used: number;
  /** Names of the people who used it, comma-separated. */
  people: string;
}
type VoucherStatus = "available" | "exhausted" | "expired";

const ACCESS_DAY_OPTIONS = [7, 14, 30, 90];

interface RedemptionRow {
  id: string;
  /** null once the person's account has been deleted. */
  first_name: string | null;
  email: string | null;
  redeemed_at: string;
}

export default function AdminVouchers() {
  const { user, ready, profileReady, isAdmin } = useAuth();
  const { lang } = useLanguage();
  const a = ADMIN_T[lang];

  const [certs, setCerts] = useCached<CertificationSummary[]>("vouchers:certs", []);
  const [version, setVersion] = useState(0);

  const [certificationId, setCertificationId] = useState("");
  const [expiresAt, setExpiresAt] = useState("");
  const [maxRedemptions, setMaxRedemptions] = useState("1");
  const [accessDays, setAccessDays] = useState(30);
  const [generating, setGenerating] = useState(false);
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [picking, setPicking] = useState<Set<string>>(new Set());
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteNotice, setDeleteNotice] = useState<string | null>(null);

  const [redeemersModalVoucher, setRedeemersModalVoucher] = useState<VoucherRow | null>(null);

  async function loadData() {
    if (!supabase) return;
    setVersion((v) => v + 1);
    const certList = await listCertifications();
    setCerts(certList);
    if (!certificationId && certList.length > 0) setCertificationId(certList[0].id);
  }

  useEffect(() => {
    if (isAdmin) loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isAdmin]);

  async function handleGenerate() {
    if (!supabase || !certificationId) return;
    setGenerating(true);
    setError(null);
    setGeneratedCode(null);

    const { data: sessionData } = await supabase.auth.getSession();
    const accessToken = sessionData.session?.access_token;

    const { data, error: invokeError } = await supabase.functions.invoke(
      "admin-create-exam-voucher",
      {
        body: {
          certificationId,
          expiresAt: expiresAt ? new Date(expiresAt).toISOString() : null,
          maxRedemptions: Math.max(1, parseInt(maxRedemptions, 10) || 1),
          accessDays,
        },
        headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined,
      }
    );

    setGenerating(false);

    if (invokeError || data?.error) {
      setError(data?.error ?? invokeError?.message ?? a.unknownError);
      return;
    }

    setGeneratedCode(data.voucher.code);
    loadData();
  }

  function certName(certificationId: string) {
    const cert = certs.find((c) => c.id === certificationId);
    return cert ? localize(cert.name, lang) : certificationId;
  }

  // Only a voucher that can no longer be used may go: fully used or expired.
  // The database function applies the same rule, so this is only for the UI.
  const [deletableIds, setDeletableIds] = useState<string[]>([]);
  const pickedKey = [...picking].join();
  useEffect(() => {
    if (!pickedKey) return setDeletableIds([]);
    let current = true;
    loadListIds("vouchers", { ids: pickedKey.split(",") }, { choices: { status: ["exhausted", "expired"] } })
      .then((ids) => current && setDeletableIds(ids))
      .catch(() => current && setDeletableIds([]));
    return () => {
      current = false;
    };
  }, [pickedKey, version]);

  async function handleDelete() {
    if (!supabase || deletableIds.length === 0) return;
    setDeleting(true);
    setError(null);
    const { data, error: rpcError } = await supabase.rpc("admin_delete_exam_vouchers", { p_ids: deletableIds });
    setDeleting(false);
    setConfirmingDelete(false);
    if (rpcError) {
      setError(a.vouchersDeleteError);
      return;
    }
    setDeleteNotice(a.vouchersDeleted(Number(data ?? 0)));
    setPicking(new Set());
    loadData();
  }

  const statusName = { available: a.vouchersAvailable, exhausted: a.vouchersExhausted, expired: a.vouchersExpired };
  const statusTone = { available: "green", exhausted: "muted", expired: "amber" } as const;
  const kindName = { unique: a.vouchersUnique, shared: a.vouchersShared };
  function statusDetail(v: VoucherRow) {
    if (v.status === "exhausted") return a.vouchersExhaustedCount(v.used, v.max_redemptions);
    if (v.status === "available" && v.max_redemptions > 1) return a.vouchersAvailableCount(v.used, v.max_redemptions);
    return statusName[v.status];
  }

  const columns: Column<VoucherRow>[] = [
    {
      key: "code",
      label: a.vouchersCode,
      value: (v) => v.code,
      render: (v) => <span className="font-mono">{v.code}</span>,
    },
    { key: "cert", field: "certification_id", label: a.certification, value: (v) => certName(v.certification_id), labelOf: certName, filter: "options" },
    { key: "type", field: "kind", label: a.vouchersType, value: (v) => kindName[v.kind], labelOf: (k) => kindName[k as VoucherRow["kind"]], filter: "options" },
    { key: "access", field: "access_days", label: a.vouchersAccessDays, value: (v) => a.vouchersDays(v.access_days), labelOf: (n) => a.vouchersDays(Number(n)), filter: "options" },
    {
      key: "created",
      field: "created_at",
      label: a.vouchersCreatedAt,
      value: (v) => v.created_at,
      filter: "date",
      render: (v) => new Date(v.created_at).toLocaleDateString(adminLocale(lang)),
    },
    {
      key: "status",
      label: a.vouchersStatus,
      value: (v) => statusName[v.status],
      labelOf: (s) => statusName[s as VoucherStatus],
      filter: "options",
      render: (v) => <Badge tone={statusTone[v.status]}>{statusDetail(v)}</Badge>,
    },
    {
      key: "redeemers",
      field: "people",
      label: a.vouchersRedeemedBy,
      value: (v) => v.people || "-",
      render: (v) => {
        if (v.used === 0) return "-";
        // A shared code can have hundreds of people: a count that opens the list.
        if (v.used <= 3) return <span className="line-clamp-2 max-w-[16rem]">{v.people}</span>;
        return (
          <button
            type="button"
            onClick={() => setRedeemersModalVoucher(v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-teal/30 bg-teal/[0.06] px-3 py-1 text-xs font-medium text-teal-dark transition hover:bg-teal/10"
          >
            {a.vouchersPeople(v.used)}
          </button>
        );
      },
    },
  ];

  if (!ready || !profileReady) return null;
  if (!user || !isAdmin) {
    return <Navigate to="/formations" replace />;
  }

  return (
    <section className="w-full max-w-[1600px] px-6 lg:px-8 pt-8 pb-16">
      <h1 className="font-display text-2xl font-semibold text-ink">{a.vouchersTitle}</h1>
      <p className="mt-2 text-sm text-muted">
        {a.vouchersLead}
      </p>

      <div className="mt-6 flex flex-wrap items-end gap-3 rounded-2xl border border-black/8 bg-white px-6 py-5 shadow-sm">
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted">{a.certification}</label>
          <select
            value={certificationId}
            onChange={(e) => setCertificationId(e.target.value)}
            className="rounded-xl border border-black/12 bg-white px-3 py-2 text-sm outline-none transition focus:border-teal focus:ring-2 focus:ring-teal/20"
          >
            {certs.map((c) => (
              <option key={c.id} value={c.id}>
                {localize(c.name, lang)}
              </option>
            ))}
          </select>
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted">
            {a.vouchersExpiry}
          </label>
          <input
            type="date"
            value={expiresAt}
            onChange={(e) => setExpiresAt(e.target.value)}
            className="rounded-xl border border-black/12 bg-white px-3 py-2 text-sm outline-none transition focus:border-teal focus:ring-2 focus:ring-teal/20"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted">{a.vouchersMaxRedemptions}</label>
          <input
            type="number"
            min={1}
            step={1}
            value={maxRedemptions}
            onChange={(e) => setMaxRedemptions(e.target.value)}
            className="w-28 rounded-xl border border-black/12 bg-white px-3 py-2 text-sm outline-none transition focus:border-teal focus:ring-2 focus:ring-teal/20"
          />
        </div>
        <div className="flex flex-col gap-1">
          <label className="text-xs font-medium text-muted">{a.vouchersAccessDays}</label>
          <select
            value={accessDays}
            onChange={(e) => setAccessDays(Number(e.target.value))}
            className="rounded-xl border border-black/12 bg-white px-3 py-2 text-sm outline-none transition focus:border-teal focus:ring-2 focus:ring-teal/20"
          >
            {ACCESS_DAY_OPTIONS.map((d) => (
              <option key={d} value={d}>
                {a.vouchersDays(d)}
              </option>
            ))}
          </select>
        </div>
        <button
          type="button"
          onClick={handleGenerate}
          disabled={generating || !certificationId}
          className="brand-gradient rounded-full px-5 py-2 text-sm font-semibold text-[#ffffff] transition hover:opacity-90 disabled:opacity-50"
        >
          {generating ? a.vouchersGenerating : a.vouchersGenerate}
        </button>
      </div>

      {generatedCode && (
        <p className="mt-4 rounded-lg border border-green/30 bg-green/10 px-4 py-3 text-sm text-green">
          {a.vouchersGenerated} <span className="font-mono font-semibold">{generatedCode}</span>
        </p>
      )}
      {error && (
        <p className="mt-4 rounded-lg border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-danger-ink">
          {error}
        </p>
      )}

      {deleteNotice && (
        <p className="mt-4 rounded-lg border border-green/30 bg-green/10 px-4 py-3 text-sm text-green-ink">
          {deleteNotice}
        </p>
      )}

      {picking.size > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <span className="mr-1 text-sm font-semibold text-ink">{a.selectedN(picking.size)}</span>
          <span className="text-xs text-muted">{a.vouchersDeletableOf(deletableIds.length, picking.size)}</span>
          <button
            type="button"
            onClick={() => (deletableIds.length > 0 ? setConfirmingDelete(true) : setError(a.vouchersDeleteNone))}
            className="inline-flex items-center rounded-full border border-red-500/40 px-4 py-2 text-sm font-medium text-danger-ink hover:bg-red-500/10"
          >
            {a.vouchersDeleteN(deletableIds.length || picking.size)}
          </button>
          <button
            type="button"
            onClick={() => setPicking(new Set())}
            className="inline-flex items-center rounded-full border border-black/12 px-4 py-2 text-sm font-medium text-ink hover:bg-black/[0.04]"
          >
            {a.dt.clear}
          </button>
        </div>
      )}

      <DataTable
          selected={picking}
          onSelectedChange={(next) => {
            setDeleteNotice(null);
            setPicking(next);
          }}
          source={{ list: "vouchers", version }}
          columns={columns}
          rowKey={(v) => v.id}
          searchPlaceholder={a.vouchersFilter}
          emptyText={a.vouchersNoMatch}
          initialSort={{ key: "created", dir: "desc" }}
        />

      {confirmingDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-6"
          onClick={() => !deleting && setConfirmingDelete(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl border border-black/8 bg-white p-7 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-lg font-medium text-ink">{a.vouchersDeleteTitle}</h3>
            <p className="mt-3 text-sm leading-relaxed text-ink">{a.vouchersDeleteBody(deletableIds.length)}</p>
            <p className="mt-3 rounded-lg border border-amber/30 bg-amber/10 px-3 py-2 text-xs leading-relaxed text-amber-ink">
              {a.vouchersDeleteWarning}
            </p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setConfirmingDelete(false)}
                disabled={deleting}
                className="rounded-full border border-black/10 px-5 py-2 text-sm font-medium text-ink transition hover:bg-black/[0.03] disabled:opacity-50"
              >
                {a.vouchersDeleteCancel}
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="rounded-full bg-[#e5484d] px-5 py-2 text-sm font-semibold text-[#ffffff] transition hover:opacity-90 disabled:opacity-50"
              >
                {deleting ? a.vouchersDeleting : a.vouchersDeleteConfirm}
              </button>
            </div>
          </div>
        </div>
      )}

      {redeemersModalVoucher && (
        <VoucherPeople
          voucher={redeemersModalVoucher}
          cert={certName(redeemersModalVoucher.certification_id)}
          onClose={() => setRedeemersModalVoucher(null)}
        />
      )}
    </section>
  );
}

// Who used a shared code: searched by the database, 200 names at most on screen.
function VoucherPeople({ voucher, cert, onClose }: { voucher: VoucherRow; cert: string; onClose: () => void }) {
  const { lang } = useLanguage();
  const a = ADMIN_T[lang];
  const [search, setSearch] = useState("");
  const [people, setPeople] = useState<RedemptionRow[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let current = true;
    const timer = setTimeout(() => {
      loadList<RedemptionRow>("voucher_people", { voucher: voucher.id }, { search, search_in: ["first_name", "email"], sort: "redeemed_at", limit: 200 })
        .then(({ rows }) => current && setPeople(rows))
        .catch(() => current && setFailed(true));
    }, search ? 250 : 0);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [voucher.id, search]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-6" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        className="max-h-[80vh] w-full max-w-md overflow-hidden rounded-2xl border border-black/8 bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-black/8 px-5 py-4">
          <div>
            <p className="font-mono text-sm font-semibold text-ink">{voucher.code}</p>
            <p className="text-xs text-muted">
              {a.vouchersPeople(voucher.used)} · {cert}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={a.del.close}
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-black/10 text-ink transition hover:bg-black/[0.03]"
          >
            ✕
          </button>
        </div>
        <div className="border-b border-black/8 px-5 py-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={a.vouchersSearchPerson}
            className="w-full rounded-lg border border-black/10 px-3 py-2 text-sm"
          />
        </div>
        <div className="max-h-[50vh] overflow-y-auto">
          {!people && <p className="px-5 py-3 text-sm text-muted">{failed ? a.dt.loadError : a.loading}</p>}
          {people?.map((p) => (
            <div key={p.id} className="flex items-center justify-between gap-3 border-b border-black/5 px-5 py-2.5 text-sm last:border-0">
              <div className="min-w-0">
                <p className="truncate font-medium text-ink">{p.first_name ?? "-"}</p>
                {p.email && <p className="truncate text-xs text-muted">{p.email}</p>}
              </div>
              <span className="shrink-0 text-xs text-muted">{new Date(p.redeemed_at).toLocaleDateString(adminLocale(lang))}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
