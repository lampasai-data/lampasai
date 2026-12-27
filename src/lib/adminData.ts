import { useEffect, useState } from "react";
import { timeBuckets, type DateRange } from "./dateRange";
import { readCache, writeCache } from "./pageCache";
import { supabase } from "./supabase";
import { listCertifications, type CertificationSummary } from "./quizData";

// The admin area never downloads a whole table: the figures are computed in
// the database and tables arrive one page at a time (migration 071). All of it
// is read-only and refused to anyone but the admin.

/** Accounts to look at, as defined by fn_admin_people(). */
export type UserSegment =
  | "expiring_soon"
  | "paid_inactive"
  | "recently_expired"
  | "hot_leads"
  | "refunded"
  | "dormant_signups"
  | "cleanup";

export interface AdminCounts {
  segments: Partial<Record<UserSegment, number>>;
  gumroad_pending: number;
  gumroad_errors: number;
}

/** What every admin page may need. */
export interface AdminData {
  certs: CertificationSummary[];
  counts: AdminCounts;
}

export const EMPTY_ADMIN_DATA: AdminData = { certs: [], counts: { segments: {}, gumroad_pending: 0, gumroad_errors: 0 } };

export async function loadAdminData(): Promise<AdminData> {
  if (!supabase) return EMPTY_ADMIN_DATA;
  const [certs, counts] = await Promise.all([listCertifications(), supabase.rpc("admin_counts")]);
  return { certs, counts: (counts.data as AdminCounts | null) ?? EMPTY_ADMIN_DATA.counts };
}

/* ---------- Tables, one page at a time ---------- */

export interface ListQuery {
  search?: string;
  search_in?: string[];
  search_codes?: Record<string, string[]>;
  texts?: Record<string, string>;
  choices?: Record<string, string[]>;
  ranges?: Record<string, { from?: string; to?: string }>;
  sort?: string;
  desc?: boolean;
  limit?: number;
  offset?: number;
  facets?: string[];
}

export interface ListPage<T> {
  /** Rows of the table, and rows left once searched and filtered. */
  all: number;
  total: number;
  rows: T[];
  /** Distinct values of a column ("" = empty) with their number of rows. */
  facets: Record<string, { v: string; n: number }[]>;
}

export async function loadList<T>(list: string, args: Record<string, unknown> = {}, query: ListQuery = {}): Promise<ListPage<T>> {
  const { data, error } = await supabase!.rpc("admin_list", { p_list: list, p_args: args, p_query: query });
  if (error) throw error;
  return data as ListPage<T>;
}

/** Ids of every row found, not just the page shown. */
export async function loadListIds(list: string, args: Record<string, unknown> = {}, query: ListQuery = {}): Promise<string[]> {
  const { data, error } = await supabase!.rpc("admin_list", { p_list: list, p_args: args, p_query: { ...query, ids: true } });
  if (error) throw error;
  return (data as { ids: string[] }).ids;
}

export interface Person {
  id: string;
  first_name: string | null;
  email: string | null;
  language: string | null;
}

/** Names of a few accounts, by id. */
export function usePeople(ids: string[]) {
  const [people, setPeople] = useState<Map<string, Person>>(new Map());
  const missing = ids.filter((id) => !people.has(id)).join();
  useEffect(() => {
    if (!missing || !supabase) return;
    let current = true;
    loadList<Person>("people", { ids: missing.split(",") }, { limit: 1000 })
      .then(({ rows }) => current && setPeople((prev) => new Map([...prev, ...rows.map((p): [string, Person] => [p.id, p])])))
      .catch(() => {}); // the id is shown instead
    return () => {
      current = false;
    };
  }, [missing]);
  return people;
}

export const personLabel = (p: Person | undefined, id: string) => (p?.first_name ? `${p.first_name} (${p.email})` : (p?.email ?? id));

/* ---------- Figures of the dashboard tabs ---------- */

/** One day of a curve: `value` is drawn, `n` is the number of items behind it. */
export interface DayPoint {
  day: string;
  value: number;
  n: number;
}
type Cents = { cents: number; n: number };
/** [how many, out of how many] */
export type Share = [number, number];

export interface AdminStatsByTab {
  overview: {
    users: number;
    active_access: number;
    revenue: Record<string, number>;
    net_eur: number;
    net_eur_unknown: number;
    revenue_usd: number;
    net_usd: number;
    net_usd_unknown: number;
    sales_7d: number;
    exams_7d: number;
    funnel: { signups: number; answered: number; exam: number; bought: number; active: number };
  };
  sales: {
    revenue: Record<string, number>;
    sales: number;
    sales_eur: number;
    net: number;
    fees: number;
    unknown_fees: number;
    vouchers: number;
    active_access: number;
    by_source: Record<string, Cents | undefined>;
    by_cert: Record<string, Cents | undefined>;
    days: DayPoint[];
  };
  users: {
    users: number;
    signups: number;
    active: number;
    new_buyers: number;
    exam: number;
    bought: number;
    with_access: number;
    dormant: number;
    days: DayPoint[];
  };
  exams: {
    exams: number;
    candidates: number;
    correct: number;
    answered: number;
    scores: number[];
    by_cert: Record<string, { sessions: number; candidates: number; correct: number; answered: number } | undefined>;
    sales_by_cert: Record<string, number | undefined>;
    days: DayPoint[];
  };
  retention: {
    signups: number;
    act1: Share;
    act7: Share;
    w1: Share;
    w4: Share;
    users: number;
    active_7d: number;
    vouchered: number;
    voucher_buyers: number;
    buyers: number;
    days_to_buy: number | null;
    answered: number;
    exam: number;
    voucher: number;
    bought: number;
    cohorts: { week: string; size: number; act_base: number; act: number; ret_base: number; ret: number; exam: number; bought: number }[];
  };
}

export const rangeArgs = (range: DateRange) => ({ from: range.from.toISOString(), to: range.to.toISOString() });

/** Figures of a tab; the last ones seen are shown while fresh ones load. */
export function useAdminStats<K extends keyof AdminStatsByTab>(tab: K, range?: DateRange) {
  type Stats = AdminStatsByTab[K];
  const { from, to } = range ? rangeArgs(range) : { from: undefined, to: undefined };
  const key = `stats:${tab}:${from}:${to}`;
  const [stats, setStats] = useState<Stats | undefined>(() => readCache<Stats>(key));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!supabase) return;
    let current = true;
    const known = readCache<Stats>(key);
    if (known) setStats(known);
    supabase
      .rpc("admin_stats", { p_tab: tab, p_from: from, p_to: to, p_tz: Intl.DateTimeFormat().resolvedOptions().timeZone })
      .then(({ data, error: e }) => {
        if (!current) return;
        setError(e?.message ?? null);
        if (e) return;
        writeCache(key, data);
        setStats(data as Stats);
      });
    return () => {
      current = false;
    };
  }, [key, tab, from, to]);

  return { stats, error };
}

/** The curve of a period, by day, week or month depending on its length. */
export const dayBuckets = (days: DayPoint[], range: DateRange) =>
  timeBuckets(days, (d) => `${d.day}T12:00:00`, (d) => d.value, range, (d) => d.n);
