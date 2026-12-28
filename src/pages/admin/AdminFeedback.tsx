import { useEffect, useState } from "react";
import { useCached } from "../../lib/pageCache";
import { useLanguage } from "../../i18n";
import { supabase } from "../../lib/supabase";
import { adminLocale } from "../../i18n/admin";
import { FEEDBACK_T } from "../../i18n/adminFeedback";
import Badge, { type BadgeTone } from "../../components/admin/Badge";
import DataTable, { type Column } from "../../components/admin/DataTable";

interface FeedbackRow {
  id: string;
  /** Name and e-mail together, for the search. */
  user: string;
  first_name: string | null;
  email: string | null;
  kind: string;
  rating: number | null;
  message: string;
  page: string | null;
  created_at: string;
  handled_at: string | null;
}

const KIND_TONE: Record<string, BadgeTone> = { review: "teal", idea: "green", problem: "danger", help: "amber" };

export default function AdminFeedback() {
  const { lang } = useLanguage();
  const t = FEEDBACK_T[lang];
  const locale = adminLocale(lang);
  const [openCount, setOpenCount] = useCached("feedback:open", 0);
  const [version, setVersion] = useState(0);
  const [view, setView] = useState<"open" | "done">("open");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    supabase
      ?.from("user_feedback")
      .select("id", { count: "exact", head: true })
      .is("handled_at", null)
      .then(({ count }) => setOpenCount(count ?? 0));
  }, [version, setOpenCount]);

  async function setHandled(id: string, handled: boolean) {
    if (!supabase) return;
    const { error: e } = await supabase.rpc("admin_set_feedback_handled", { p_id: id, p_handled: handled });
    setError(e?.message ?? null);
    if (!e) setVersion((v) => v + 1);
  }

  const columns: Column<FeedbackRow>[] = [
    {
      key: "date",
      field: "created_at",
      label: t.colDate,
      value: (r) => r.created_at,
      filter: "date",
      render: (r) => <span className="whitespace-nowrap">{new Date(r.created_at).toLocaleString(locale)}</span>,
    },
    {
      key: "user",
      label: t.colUser,
      value: (r) => r.user,
      render: (r) => (
        <span className="block">
          <span className="font-medium text-ink">{r.first_name ?? "-"}</span>
          <span className="block text-[11px] text-muted">{r.email}</span>
        </span>
      ),
    },
    {
      key: "kind",
      label: t.colType,
      filter: "options",
      value: (r) => t.kinds[r.kind] ?? r.kind,
      labelOf: (v) => t.kinds[v] ?? v,
      render: (r) => <Badge tone={KIND_TONE[r.kind] ?? "muted"}>{t.kinds[r.kind] ?? r.kind}</Badge>,
    },
    {
      key: "rating",
      label: t.colRating,
      value: (r) => r.rating,
      render: (r) => (r.rating ? <span className="whitespace-nowrap text-amber-ink">{"★".repeat(r.rating)}<span className="text-black/20">{"★".repeat(5 - r.rating)}</span></span> : "-"),
    },
    {
      key: "message",
      label: t.colMessage,
      value: (r) => r.message,
      render: (r) => <span className="block max-w-md whitespace-pre-wrap">{r.message}</span>,
    },
    { key: "page", label: t.colPage, value: (r) => r.page ?? "" },
    {
      key: "actions",
      label: "",
      render: (r) => {
        return (
          <span className="flex items-center justify-end gap-2 whitespace-nowrap">
            {r.email && (
              <a
                href={`mailto:${r.email}?subject=${encodeURIComponent("Lampas .ai")}`}
                className="rounded-full border border-black/12 px-3 py-1 text-xs font-semibold text-ink hover:bg-black/[0.04]"
              >
                {t.reply}
              </a>
            )}
            <button
              type="button"
              onClick={() => setHandled(r.id, !r.handled_at)}
              className="rounded-full border border-teal/40 px-3 py-1 text-xs font-semibold text-teal-dark hover:bg-teal/5"
            >
              {r.handled_at ? t.reopen : t.markDone}
            </button>
          </span>
        );
      },
    },
  ];

  return (
    <section className="w-full max-w-[1600px] px-6 lg:px-8 pt-8 pb-16">
      <h1 className="font-display text-2xl font-semibold text-ink">{t.title}</h1>
      <p className="mt-1 text-sm text-muted">{t.intro}</p>

      <div className="mt-5 flex w-fit gap-0.5 rounded-xl border border-black/8 bg-white p-1 shadow-sm">
        {(["open", "done"] as const).map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setView(v)}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-[13px] font-bold whitespace-nowrap transition ${
              view === v ? "bg-teal/13 text-teal-dark" : "text-muted hover:text-ink"
            }`}
          >
            {v === "open" ? t.viewOpen : t.viewDone}
            {v === "open" && openCount > 0 && (
              <span className="rounded-full bg-amber/25 px-1.5 text-[11px] font-extrabold text-amber-ink">{openCount}</span>
            )}
          </button>
        ))}
      </div>

      {error && <p className="mt-4 rounded-lg bg-red-500/10 px-3 py-2 text-sm text-danger-ink">{error}</p>}
      <DataTable
        key={view}
        source={{ list: "feedback", args: { view }, version }}
        columns={columns}
        rowKey={(r) => r.id}
        emptyText={view === "open" ? t.emptyOpen : t.emptyDone}
        initialSort={{ key: "date", dir: "desc" }}
      />
    </section>
  );
}
