-- Admin area, computed in the database: the browser receives totals and one
-- page of rows, never whole tables (which PostgREST cuts at 1000 rows anyway).
--   admin_counts()  the menu badges and the alerts
--   admin_stats()   the figures of each dashboard tab
--   admin_list()    one page of any admin table: search, filters, sort
-- Read-only. The fn_* helpers are internal: the three functions above check
-- the admin first and are the only ones the site can call.

create or replace function public.fn_norm(p text)
returns text
language sql
immutable
set search_path = public
as $$
  select regexp_replace(normalize(lower(coalesce(p, '')), NFD), '[̀-ͯ]', '', 'g');
$$;
revoke all on function public.fn_norm(text) from public, anon, authenticated;

-- Price and fee of each sale as Gumroad reports them, in USD cents. Their
-- ratio holds in any currency, so it also gives an estimate of the euro net.
create or replace function public.fn_sale_fees()
returns table (sale_id text, price numeric, fee numeric)
language sql
stable
security definer
set search_path = public
as $$
  select distinct on (s.sale_id) s.sale_id, s.price::numeric, s.fee::numeric
  from (
    select l.gumroad_sale_id as sale_id, l.received_at,
           coalesce(l.payload -> 'api_sale' ->> 'price', l.payload ->> 'price') as price,
           coalesce(l.payload -> 'api_sale' ->> 'gumroad_fee', l.payload ->> 'gumroad_fee') as fee
    from gumroad_webhook_logs l
    where l.verification_result = 'verified' and l.gumroad_sale_id is not null
  ) s
  where case when s.price ~ '^\d+(\.\d+)?$' and s.fee ~ '^\d+(\.\d+)?$'
             then s.price::numeric > 0 and s.fee::numeric <= s.price::numeric else false end
  order by s.sale_id, s.received_at desc;
$$;
revoke all on function public.fn_sale_fees() from public, anon, authenticated;

-- Every purchase with its net. A voucher is a purchase row that isn't a sale.
create or replace function public.fn_admin_purchases()
returns table (
  id uuid, user_id uuid, certification_id uuid, source text, status text, amount integer, currency text,
  created_at timestamptz, expires_at timestamptz, is_sale boolean, is_active boolean,
  net numeric, usd numeric, usd_fee numeric
)
language sql
stable
security definer
set search_path = public
as $$
  select p.id, p.user_id, p.certification_id, p.source, p.status, p.amount_cents, lower(coalesce(p.currency, 'eur')),
         p.created_at, p.expires_at,
         p.status = 'paid' and p.source is distinct from 'voucher',
         p.status = 'paid' and p.expires_at > now(),
         round(p.amount_cents * (1 - f.fee / f.price)), f.price, f.fee
  from certification_purchases p
  left join fn_sale_fees() f on f.sale_id = p.gumroad_sale_id;
$$;
revoke all on function public.fn_admin_purchases() from public, anon, authenticated;

-- One row per account, with all that the Users page, the alerts and the
-- dashboard need to know about it.
create or replace function public.fn_admin_people()
returns table (
  id uuid, email text, first_name text, language text, avatar_url text, plan text, created_at timestamptz, is_admin boolean,
  status text, origin text, certs text, access_end timestamptz, buyer boolean, had_voucher boolean, has_access boolean,
  first_sale timestamptz, exams bigint, last_exam timestamptz,
  answers bigint, correct bigint, first_answer timestamptz, last_answer timestamptz,
  segments text[]
)
language sql
stable
security definer
set search_path = public
as $$
  with pu as (
    select x.user_id,
           bool_or(x.status = 'paid') as any_paid,
           bool_or(x.is_active) as active,
           bool_or(x.is_active and x.is_sale) as active_sale,
           bool_or(x.is_active and x.source = 'voucher') as active_voucher,
           bool_or(x.is_sale) as buyer,
           bool_or(x.source is distinct from 'voucher') as ever_bought,
           bool_or(x.source = 'voucher') as had_voucher,
           bool_or(x.status = 'refunded') as refunded,
           max(x.expires_at) filter (where x.is_active) as active_end,
           max(x.expires_at) filter (where x.status = 'paid') as paid_end,
           max(x.expires_at) filter (where x.is_sale) as sale_end,
           max(x.created_at) filter (where x.is_sale and x.is_active) as newest_active_sale,
           min(x.created_at) filter (where x.is_sale) as first_sale,
           string_agg(distinct x.certification_id::text, ',') filter (where x.is_active) as certs
    from (select p.*, p.status = 'paid' and p.source is distinct from 'voucher' as is_sale,
                 p.status = 'paid' and p.expires_at > now() as is_active
          from certification_purchases p) x
    group by x.user_id
  ), ex as (
    select e.user_id, count(*) as n, max(e.completed_at) as last_at from exam_results e group by e.user_id
  ), an as (
    select a.user_id, count(*) as n, count(*) filter (where a.is_correct) as ok,
           min(a.answered_at) as first_at, max(a.answered_at) as last_at
    from attempts a group by a.user_id
  )
  select p.id, p.email, p.first_name, p.language, p.avatar_url, p.plan, p.created_at, p.id is not distinct from auth.uid(),
         case when pu.active then 'active' when pu.any_paid then 'expired' else 'none' end,
         case when pu.active_sale and pu.active_voucher then 'both' when pu.active_sale then 'paid'
              when pu.active_voucher then 'voucher' else 'none' end,
         coalesce(pu.certs, ''),
         coalesce(pu.active_end, pu.paid_end),
         coalesce(pu.buyer, false), coalesce(pu.had_voucher, false), coalesce(pu.active, false), pu.first_sale,
         coalesce(ex.n, 0), ex.last_at, coalesce(an.n, 0), coalesce(an.ok, 0), an.first_at, an.last_at,
         -- The admin's own test account is in no segment. "seen" is the last
         -- sign of life: an exam or a practice answer.
         case when p.id is not distinct from auth.uid() then '{}'::text[] else array_remove(array[
           case when pu.active_sale and pu.sale_end < now() + interval '14 days' then 'expiring_soon' end,
           case when pu.active_sale and pu.newest_active_sale < now() - interval '3 days'
                 and s.seen < now() - interval '7 days' then 'paid_inactive' end,
           case when pu.buyer and not pu.active_sale and pu.sale_end > now() - interval '30 days' then 'recently_expired' end,
           case when not coalesce(pu.buyer, false) and s.seen > now() - interval '14 days' then 'hot_leads' end,
           case when pu.refunded then 'refunded' end,
           case when pu.user_id is null and ex.n is null and an.n is null
                 and p.created_at < now() - interval '3 days' then 'dormant_signups' end,
           -- Safe to delete: never bought, no access running, a month without
           -- a sign of life. The delete function checks the first two again.
           case when not coalesce(pu.ever_bought, false) and not coalesce(pu.active, false)
                 and p.created_at < now() - interval '30 days' and s.seen < now() - interval '30 days' then 'cleanup' end
         ], null) end
  from profiles p
  left join pu on pu.user_id = p.id
  left join ex on ex.user_id = p.id
  left join an on an.user_id = p.id
  cross join lateral (select coalesce(greatest(ex.last_at, an.last_at), '-infinity'::timestamptz) as seen) s;
$$;
revoke all on function public.fn_admin_people() from public, anon, authenticated;

-- Badges and alerts.
create or replace function public.admin_counts()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.am_i_admin() then
    raise exception 'forbidden';
  end if;
  return jsonb_build_object(
    'segments', (select coalesce(jsonb_object_agg(s.segment, s.n), '{}'::jsonb)
                 from (select x.segment, count(*) as n from fn_admin_people() p cross join lateral unnest(p.segments) as x(segment) group by 1) s),
    -- Younger than a day: probably just waiting for the buyer to sign up.
    'gumroad_pending', (select count(*) from pending_gumroad_purchases where resolved_at is null and created_at < now() - interval '24 hours'),
    -- Real errors of the week: a sale received twice is harmless.
    'gumroad_errors', (select count(*) from gumroad_webhook_logs
                       where received_at >= now() - interval '7 days'
                         and match_result is distinct from 'duplicate'
                         and strpos(coalesce(error_message, ''), 'certification_purchases_gumroad_sale_id_key') = 0
                         and (match_result like 'error%' or verification_result in ('error', 'failed')))
  );
end;
$$;
revoke all on function public.admin_counts() from public, anon;
grant execute on function public.admin_counts() to authenticated;

-- Figures of a dashboard tab. p_tz is the time zone of the person looking:
-- days and weeks are theirs. "days" feeds the curves, grouped by the page.
create or replace function public.admin_stats(p_tab text, p_from timestamptz default '-infinity', p_to timestamptz default 'infinity', p_tz text default 'Europe/Paris')
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.am_i_admin() then
    raise exception 'forbidden';
  end if;

  if p_tab = 'overview' then
    return (
      with u as materialized (select * from fn_admin_people()),
           s as materialized (select * from fn_admin_purchases())
      select jsonb_build_object(
        'users', (select count(*) from u),
        'active_access', (select count(*) from s where is_active),
        'revenue', (select coalesce(jsonb_object_agg(c.currency, c.cents), '{}'::jsonb)
                    from (select currency, sum(amount) as cents from s where is_sale group by 1) c),
        'net_eur', (select coalesce(sum(net), 0) from s where is_sale and currency = 'eur'),
        'net_eur_unknown', (select count(*) from s where is_sale and currency = 'eur' and net is null),
        'revenue_usd', (select coalesce(sum(usd), 0) from s where is_sale),
        'net_usd', (select coalesce(sum(usd - usd_fee), 0) from s where is_sale),
        'net_usd_unknown', (select count(*) from s where is_sale and usd is null),
        'sales_7d', (select count(*) from s where is_sale and created_at > now() - interval '7 days'),
        'exams_7d', (select count(*) from exam_results where completed_at > now() - interval '7 days'),
        'funnel', (select jsonb_build_object('signups', count(*), 'answered', count(*) filter (where answers > 0),
                          'exam', count(*) filter (where exams > 0), 'bought', count(*) filter (where buyer),
                          'active', count(*) filter (where has_access))
                   from u where not is_admin)
      )
    );

  elsif p_tab = 'sales' then
    return (
      with a as materialized (select * from fn_admin_purchases()),
           s as materialized (select * from a where is_sale and created_at between p_from and p_to),
           e as materialized (select * from s where currency = 'eur')
      select jsonb_build_object(
        'revenue', (select coalesce(jsonb_object_agg(c.currency, c.cents), '{}'::jsonb)
                    from (select currency, sum(amount) as cents from s group by 1) c),
        'sales', (select count(*) from s),
        'sales_eur', (select count(*) from e),
        'net', (select coalesce(sum(net), 0) from e),
        'fees', (select coalesce(sum(amount - net), 0) from e),
        'unknown_fees', (select count(*) from e where net is null),
        'vouchers', (select count(*) from a where status = 'paid' and source = 'voucher' and created_at between p_from and p_to),
        'active_access', (select count(*) from a where is_active),
        'by_source', (select coalesce(jsonb_object_agg(coalesce(g.source, ''), jsonb_build_object('cents', g.cents, 'n', g.n)), '{}'::jsonb)
                      from (select source, sum(amount) as cents, count(*) as n from e group by 1) g),
        'by_cert', (select coalesce(jsonb_object_agg(g.certification_id, jsonb_build_object('cents', g.cents, 'n', g.n)), '{}'::jsonb)
                    from (select certification_id, sum(amount) as cents, count(*) as n from e group by 1) g),
        'days', (select coalesce(jsonb_agg(jsonb_build_object('day', g.day, 'value', g.cents, 'n', g.n) order by g.day), '[]'::jsonb)
                 from (select (created_at at time zone p_tz)::date as day, sum(amount) as cents, count(*) as n from e group by 1) g)
      )
    );

  elsif p_tab = 'users' then
    return (
      with u as materialized (select * from fn_admin_people()),
           n as materialized (select * from u where created_at between p_from and p_to)
      select jsonb_build_object(
        'users', (select count(*) from u),
        'signups', (select count(*) from n),
        'active', (select count(distinct user_id) from exam_results where completed_at between p_from and p_to),
        'new_buyers', (select count(distinct user_id) from fn_admin_purchases() where is_sale and created_at between p_from and p_to),
        'exam', (select count(*) from n where exams > 0),
        'bought', (select count(*) from n where buyer),
        'with_access', (select count(*) from n where has_access),
        'dormant', (select count(*) from n where 'dormant_signups' = any (segments)),
        'days', (select coalesce(jsonb_agg(jsonb_build_object('day', g.day, 'value', g.n, 'n', g.n) order by g.day), '[]'::jsonb)
                 from (select (created_at at time zone p_tz)::date as day, count(*) as n from n group by 1) g)
      )
    );

  elsif p_tab = 'exams' then
    return (
      with r as materialized (select * from exam_results where completed_at between p_from and p_to)
      select jsonb_build_object(
        'exams', (select count(*) from r),
        'candidates', (select count(distinct user_id) from r),
        'correct', (select coalesce(sum(correct_count), 0) from r),
        'answered', (select coalesce(sum(total_count), 0) from r),
        -- Under 50, 50 to 70, 70 to 85, 85 and more.
        'scores', (select jsonb_build_array(count(*) filter (where z.s < 50), count(*) filter (where z.s >= 50 and z.s < 70),
                          count(*) filter (where z.s >= 70 and z.s < 85), count(*) filter (where z.s >= 85))
                   from (select case when total_count > 0 then correct_count * 100.0 / total_count else 0 end as s from r) z),
        'by_cert', (select coalesce(jsonb_object_agg(g.certification_id, to_jsonb(g) - 'certification_id'), '{}'::jsonb)
                    from (select certification_id, count(*) as sessions, count(distinct user_id) as candidates,
                                 sum(correct_count) as correct, sum(total_count) as answered from r group by 1) g),
        'sales_by_cert', (select coalesce(jsonb_object_agg(g.certification_id, g.n), '{}'::jsonb)
                          from (select certification_id, count(*) as n from fn_admin_purchases()
                                where is_sale and created_at between p_from and p_to group by 1) g),
        'days', (select coalesce(jsonb_agg(jsonb_build_object('day', g.day, 'value', g.n, 'n', g.n) order by g.day), '[]'::jsonb)
                 from (select (completed_at at time zone p_tz)::date as day, count(*) as n from r group by 1) g)
      )
    );

  elsif p_tab = 'retention' then
    return (
      with u as materialized (
        select p.*, now() - p.created_at as age, (p.created_at at time zone p_tz)::date as signed_day,
               p.created_at between p_from and p_to as in_period
        from fn_admin_people() p where not p.is_admin
      ), n as materialized (
        select u.*, date_trunc('week', u.signed_day)::date as week,
               -- First answer within a day / a week of signing up.
               coalesce(first_answer - created_at <= interval '1 day', false) as act1,
               coalesce(first_answer - created_at <= interval '7 days', false) as act7,
               coalesce(d.w1, false) as w1, coalesce(d.w4, false) as w4
        from u
        -- Any answer on days 7 to 13 (week 1) or 28 to 34 (week 4).
        left join lateral (
          select bool_or(x.i between 7 and 13) as w1, bool_or(x.i between 28 and 34) as w4
          from (select (a.answered_at at time zone 'UTC')::date - u.signed_day as i from attempts a where a.user_id = u.id) x
        ) d on true
        where u.in_period
      )
      select jsonb_build_object(
        'signups', (select count(*) from n),
        -- Only accounts old enough for the window to have passed: [yes, out of].
        'act1', (select jsonb_build_array(count(*) filter (where act1), count(*)) from n where age >= interval '1 day'),
        'act7', (select jsonb_build_array(count(*) filter (where act7), count(*)) from n where age >= interval '7 days'),
        'w1', (select jsonb_build_array(count(*) filter (where w1), count(*)) from n where answers > 0 and age >= interval '14 days'),
        'w4', (select jsonb_build_array(count(*) filter (where w4), count(*)) from n where answers > 0 and age >= interval '35 days'),
        'users', (select count(*) from u),
        'active_7d', (select count(*) from u where last_answer > now() - interval '7 days'),
        'vouchered', (select count(*) from u where had_voucher),
        'voucher_buyers', (select count(*) from u where had_voucher and buyer),
        'buyers', (select count(*) from u where buyer),
        'days_to_buy', (select percentile_cont(0.5) within group (order by greatest(0, round(extract(epoch from first_sale - created_at) / 86400))::float8)
                        from u where buyer),
        'answered', (select count(*) from n where answers > 0),
        'exam', (select count(*) from n where exams > 0),
        'voucher', (select count(*) from n where had_voucher),
        'bought', (select count(*) from n where buyer),
        'cohorts', (select coalesce(jsonb_agg(to_jsonb(g) order by g.week desc), '[]'::jsonb)
                    from (select week, count(*) as size,
                                 count(*) filter (where age >= interval '7 days') as act_base,
                                 count(*) filter (where age >= interval '7 days' and act7) as act,
                                 count(*) filter (where age >= interval '14 days' and answers > 0) as ret_base,
                                 count(*) filter (where age >= interval '14 days' and answers > 0 and w1) as ret,
                                 count(*) filter (where exams > 0) as exam,
                                 count(*) filter (where buyer) as bought
                          from n group by week) g)
      )
    );
  end if;
  raise exception 'unknown tab %', p_tab;
end;
$$;
revoke all on function public.admin_stats(text, timestamptz, timestamptz, text) from public, anon;
grant execute on function public.admin_stats(text, timestamptz, timestamptz, text) to authenticated;

-- All the rows of an admin table, one JSON object each ("id" + its columns).
create or replace function public.fn_admin_rows(p_list text, p_args jsonb)
returns setof jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_from timestamptz := coalesce((p_args ->> 'from')::timestamptz, '-infinity');
  v_to timestamptz := coalesce((p_args ->> 'to')::timestamptz, 'infinity');
  v_ids uuid[] := case when p_args ? 'ids' then array(select jsonb_array_elements_text(p_args -> 'ids'))::uuid[] end;
begin
  case p_list
  when 'users' then
    return query
      select jsonb_build_object('id', p.id, 'email', p.email, 'first_name', p.first_name, 'language', p.language,
               'avatar_url', p.avatar_url, 'plan', p.plan, 'created_at', p.created_at, 'is_admin', p.is_admin, 'status', p.status,
               'origin', p.origin, 'certs', p.certs, 'access_end', p.access_end, 'exams', p.exams, 'last_exam', p.last_exam,
               'answers', p.answers, 'correct', p.correct, 'last_login', s.last_sign_in_at,
               'days', floor(extract(epoch from now() - p.created_at) / 86400),
               'codes', (select string_agg(v.code, ' ' order by r.redeemed_at) from exam_voucher_redemptions r
                         join exam_vouchers v on v.id = r.voucher_id where r.user_id = p.id))
      from fn_admin_people() p
      left join auth.users s on s.id = p.id
      where (p_args ->> 'segment' is null or p_args ->> 'segment' = any (p.segments))
        and p.created_at between v_from and v_to;

  -- Names only, to show who an id is or to look someone up.
  when 'people' then
    return query
      select jsonb_build_object('id', p.id, 'first_name', p.first_name, 'email', p.email, 'language', p.language)
      from profiles p where v_ids is null or p.id = any (v_ids);

  when 'recipients' then
    return query
      select jsonb_build_object('id', p.id, 'first_name', p.first_name, 'email', p.email, 'language', p.language)
      from fn_email_recipients(p_args ->> 'segment', coalesce(v_ids, '{}'), p_args ->> 'type', p_args ->> 'language') r
      join profiles p on p.id = r.user_id;

  when 'user_purchases' then
    return query
      select to_jsonb(x) from (select id, certification_id, source, created_at, expires_at from certification_purchases
                               where user_id = (p_args ->> 'user')::uuid and status = 'paid') x;

  when 'user_exams' then
    return query
      select to_jsonb(x) from (select id, certification_id, correct_count, total_count, completed_at from exam_results
                               where user_id = (p_args ->> 'user')::uuid) x;

  when 'sales' then
    return query
      select jsonb_build_object('id', s.id, 'first_name', p.first_name, 'email', p.email, 'buyer', concat_ws(' ', p.first_name, p.email),
               'certification_id', s.certification_id, 'source', s.source, 'status', s.status, 'amount', s.amount,
               'currency', s.currency, 'net', case when s.source is distinct from 'voucher' then s.net end, 'usd', s.usd,
               'created_at', s.created_at, 'expires_at', s.expires_at)
      from fn_admin_purchases() s
      left join profiles p on p.id = s.user_id
      where s.created_at between v_from and v_to
        and (s.is_sale or not coalesce((p_args ->> 'sales_only')::boolean, false));

  -- Free access ending within a week, without a paid one: the moment to write.
  when 'nudge' then
    return query
      select jsonb_build_object('id', p.id, 'first_name', p.first_name, 'email', p.email, 'user', concat_ws(' ', p.first_name, p.email),
               'certification_id', v.certification_id, 'voucher_end', v.expires_at, 'answers', p.answers, 'last_answer', p.last_answer)
      from fn_admin_people() p
      cross join lateral (select c.certification_id, c.expires_at from certification_purchases c
                          where c.user_id = p.id and c.source = 'voucher' and c.status = 'paid' and c.expires_at > now()
                          order by c.expires_at limit 1) v
      where not p.is_admin and p.origin = 'voucher' and v.expires_at <= now() + interval '7 days';

  when 'top' then
    return query
      select jsonb_build_object('id', r.user_id, 'name', coalesce(p.first_name, p.email, '-'), 'points', sum(r.points), 'exams', count(*),
               'avg', case when sum(r.total_count) > 0 then round(sum(r.correct_count) * 100.0 / sum(r.total_count)) end)
      from exam_results r left join profiles p on p.id = r.user_id
      where r.completed_at between v_from and v_to
      group by r.user_id, p.first_name, p.email;

  when 'journal' then
    return query
      select to_jsonb(l) || jsonb_build_object(
               'target', concat_ws(' ', l.target_type, l.target_label),
               'account', (select case when p.first_name is null then p.email else p.first_name || ' (' || p.email || ')' end
                           from profiles p where p.id::text = l.detail ->> 'user_id'))
      from admin_audit_log l;

  when 'feedback' then
    return query
      select to_jsonb(f) || jsonb_build_object('first_name', p.first_name, 'email', p.email, 'user', concat_ws(' ', p.first_name, p.email))
      from user_feedback f left join profiles p on p.id = f.user_id
      where (f.handled_at is not null) = (p_args ->> 'view' = 'done');

  when 'signals' then
    return query
      select to_jsonb(x) from (
        select id, detected_at, type, severity, details, handled_at, handled_by, note, archived_at from security_signals s
        where case p_args ->> 'view' when 'open' then s.handled_at is null
                when 'history' then s.handled_at is not null and s.archived_at is null
                else s.archived_at is not null end) x;

  when 'unsubscribed' then
    return query
      select jsonb_build_object('id', u.user_id, 'first_name', p.first_name, 'email', p.email, 'created_at', u.created_at)
      from email_unsubscribes u left join profiles p on p.id = u.user_id;

  -- Without the routine sweeps that found nothing. A sale received twice is
  -- harmless: "duplicate", not an error.
  when 'gumroad_logs' then
    return query
      select jsonb_build_object('id', l.id, 'received_at', l.received_at, 'verification_result', l.verification_result,
               'result', case when d.dup then 'duplicate' else l.match_result end,
               'gumroad_sale_id', l.gumroad_sale_id, 'error_message', case when not d.dup then l.error_message end)
      from gumroad_webhook_logs l
      cross join lateral (select l.match_result = 'duplicate'
                            or strpos(coalesce(l.error_message, ''), 'certification_purchases_gumroad_sale_id_key') > 0 as dup) d
      where not (l.verification_result in ('reconcile', 'reconcile-admin')
                 and l.match_result ~ '^processed:0,skipped:\d+$' and coalesce(l.error_message, '') = '');

  when 'vouchers' then
    return query
      select jsonb_build_object('id', v.id, 'code', v.code, 'certification_id', v.certification_id, 'expires_at', v.expires_at,
               'created_at', v.created_at, 'max_redemptions', v.max_redemptions, 'access_days', coalesce(v.access_days, 30),
               'kind', case when v.max_redemptions > 1 then 'shared' else 'unique' end, 'used', r.n, 'people', coalesce(r.names, ''),
               'status', case when r.n >= v.max_redemptions then 'exhausted' when v.expires_at < now() then 'expired' else 'available' end)
      from exam_vouchers v
      cross join lateral (
        select count(*) as n, string_agg(coalesce(p.first_name, p.email, x.user_id::text, '-'), ', ' order by x.redeemed_at) as names
        from exam_voucher_redemptions x left join profiles p on p.id = x.user_id where x.voucher_id = v.id) r
      where v_ids is null or v.id = any (v_ids);

  when 'voucher_people' then
    return query
      select jsonb_build_object('id', x.id, 'first_name', p.first_name, 'email', p.email, 'redeemed_at', x.redeemed_at)
      from exam_voucher_redemptions x left join profiles p on p.id = x.user_id
      where x.voucher_id = (p_args ->> 'voucher')::uuid;

  else
    raise exception 'unknown list %', p_list;
  end case;
end;
$$;
revoke all on function public.fn_admin_rows(text, jsonb) from public, anon, authenticated;

-- One page of an admin table. p_query (every key is optional):
--   search, search_in: text looked for in any of these columns
--   search_codes: {column: [codes]}  codes whose translated label matches the search
--   texts: {column: text}, choices: {column: [codes]}, ranges: {column: {from, to}}
--   sort, desc, limit (1000 at most), offset
--   facets: [columns]  distinct values of a column with their count
--   ids: true  the ids of every row found, instead of a page (to tick them all)
-- Column names only ever serve as JSON keys: nothing here is built as SQL text.
create or replace function public.admin_list(p_list text, p_args jsonb default '{}', p_query jsonb default '{}')
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_search text := fn_norm(trim(p_query ->> 'search'));
  v_sort text := p_query ->> 'sort';
  v_desc boolean := coalesce((p_query ->> 'desc')::boolean, false);
  v_limit integer := least(greatest(coalesce((p_query ->> 'limit')::integer, 10), 1), 1000);
  v_offset integer := greatest(coalesce((p_query ->> 'offset')::integer, 0), 0);
begin
  if not public.am_i_admin() then
    raise exception 'forbidden';
  end if;
  return (
    with b as materialized (
      select j from fn_admin_rows(p_list, coalesce(p_args, '{}')) as j
    ), f as materialized (
      select b.j from b
      where (v_search = ''
             or exists (select 1 from jsonb_array_elements_text(coalesce(p_query -> 'search_in', '[]')) k where strpos(fn_norm(b.j ->> k), v_search) > 0)
             or exists (select 1 from jsonb_each(coalesce(p_query -> 'search_codes', '{}')) c where c.value ? coalesce(b.j ->> c.key, '')))
        and not exists (select 1 from jsonb_each_text(coalesce(p_query -> 'texts', '{}')) t
                        where strpos(fn_norm(b.j ->> t.key), fn_norm(trim(t.value))) = 0)
        and not exists (select 1 from jsonb_each(coalesce(p_query -> 'choices', '{}')) c
                        where not c.value ? coalesce(b.j ->> c.key, ''))
        and not exists (select 1 from jsonb_each(coalesce(p_query -> 'ranges', '{}')) r
                        where (b.j ->> r.key) is null
                           or (b.j ->> r.key)::timestamptz < coalesce((r.value ->> 'from')::timestamptz, '-infinity')
                           or (b.j ->> r.key)::timestamptz > coalesce((r.value ->> 'to')::timestamptz, 'infinity'))
    ), o as (
      select f.j, row_number() over (
        order by k.empty,
          case when not v_desc then k.num end asc, case when v_desc then k.num end desc,
          case when not v_desc then k.txt end collate "C" asc, case when v_desc then k.txt end collate "C" desc,
          f.j ->> 'id') as rn
      from f cross join lateral (
        select v_sort is null or (f.j ->> v_sort) is null as empty,
               case when jsonb_typeof(f.j -> v_sort) = 'number' then (f.j ->> v_sort)::numeric end as num,
               case when jsonb_typeof(f.j -> v_sort) <> 'number' then fn_norm(f.j ->> v_sort) end as txt) k
    )
    select jsonb_build_object('all', (select count(*) from b), 'total', (select count(*) from f))
      || case when coalesce((p_query ->> 'ids')::boolean, false)
           then jsonb_build_object('ids', (select coalesce(jsonb_agg(f.j ->> 'id'), '[]'::jsonb) from f))
           else jsonb_build_object(
             'rows', (select coalesce(jsonb_agg(o.j order by o.rn), '[]'::jsonb) from o where o.rn > v_offset and o.rn <= v_offset + v_limit),
             'facets', (select coalesce(jsonb_object_agg(k, (
                          select coalesce(jsonb_agg(jsonb_build_object('v', g.v, 'n', g.n) order by g.v), '[]'::jsonb)
                          from (select coalesce(b.j ->> k, '') as v, count(*) as n from b group by 1) g)), '{}'::jsonb)
                        from jsonb_array_elements_text(coalesce(p_query -> 'facets', '[]')) k))
         end
  );
end;
$$;
revoke all on function public.admin_list(text, jsonb, jsonb) from public, anon;
grant execute on function public.admin_list(text, jsonb, jsonb) to authenticated;
