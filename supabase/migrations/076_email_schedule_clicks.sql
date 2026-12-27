-- Admin e-mails: sending at a chosen time, and counting clicks.
-- Purely additive: every existing campaign keeps status 'sent'.

-- ---------------------------------------------------------------------------
-- 1. Scheduled sending
-- ---------------------------------------------------------------------------
-- 'sending' is a claim: the row is taken once, so nobody gets the mail twice.
alter table public.admin_email_campaigns
  add column if not exists status text not null default 'sent'
    check (status in ('scheduled', 'sending', 'sent', 'failed', 'cancelled')),
  add column if not exists scheduled_at timestamptz,
  add column if not exists sent_at timestamptz,
  -- People picked by hand (segment 'selection'), kept until the sending.
  add column if not exists recipient_ids uuid[] not null default '{}';

-- A scheduled e-mail put in the trash is cancelled: restoring it later must
-- not send it.
create or replace function public.trg_cancel_trashed_campaign()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  if new.trashed_at is not null and new.status = 'scheduled' then
    new.status := 'cancelled';
  end if;
  return new;
end;
$$;

-- Only the trigger runs it.
revoke all on function public.trg_cancel_trashed_campaign() from public, anon, authenticated;

drop trigger if exists cancel_trashed_campaign on public.admin_email_campaigns;
create trigger cancel_trashed_campaign
  before update on public.admin_email_campaigns
  for each row execute function public.trg_cancel_trashed_campaign();

-- Every minute, calls the sending function only when something is due. Same
-- shared secret as the daily expiry sweep (021_expiry_reminders.sql).
select cron.schedule(
  'scheduled-email-sweep',
  '* * * * *',
  $$
  select net.http_post(
    url := 'https://kklgxcehotrxsczvyles.supabase.co/functions/v1/send-scheduled-emails',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'X-Reminder-Secret', (select decrypted_secret from vault.decrypted_secrets where name = 'expiry_reminder_secret')
    ),
    body := '{}'::jsonb
  )
  where exists (
    select 1 from public.admin_email_campaigns
    where status = 'scheduled' and scheduled_at <= now() and trashed_at is null
  );
  $$
);

-- ---------------------------------------------------------------------------
-- 2. Clicks
-- ---------------------------------------------------------------------------
-- Each copy of an e-mail carries a random token in its links to the site. The
-- token is not tied to a person anywhere: only totals can be read.
create table if not exists public.email_link_tokens (
  token uuid primary key default gen_random_uuid(),
  campaign_id uuid not null references public.admin_email_campaigns (id) on delete cascade
);
create index if not exists email_link_tokens_campaign on public.email_link_tokens (campaign_id);

create table if not exists public.email_link_clicks (
  token uuid not null references public.email_link_tokens (token) on delete cascade,
  path text not null check (length(path) <= 200),
  clicked_at timestamptz not null default now(),
  primary key (token, path)
);
-- No policy: read and written only through the two functions below.
alter table public.email_link_tokens enable row level security;
alter table public.email_link_clicks enable row level security;
revoke all on public.email_link_tokens, public.email_link_clicks from anon, authenticated;

-- Called by the site when a page is opened from an e-mail. An unknown token is
-- ignored, and one copy records at most 20 pages.
create or replace function public.record_email_click(p_token uuid, p_path text)
returns void
language sql
security definer
set search_path = public, pg_temp
as $$
  insert into public.email_link_clicks (token, path)
  select t.token, left(p_path, 200)
  from public.email_link_tokens t
  where t.token = p_token
    and p_path like '/%'
    and (select count(*) from public.email_link_clicks c where c.token = t.token) < 20
  on conflict do nothing;
$$;
revoke all on function public.record_email_click(uuid, text) from public;
grant execute on function public.record_email_click(uuid, text) to anon, authenticated;

create or replace function public.admin_email_clicks()
returns table (campaign_id uuid, people bigint, pages jsonb)
language plpgsql
stable
security definer
set search_path = public, pg_temp
as $$
begin
  if (auth.jwt() ->> 'email') is distinct from 'mbairo.allatessem@gmail.com' then
    raise exception 'Admin only';
  end if;
  return query
    select t.campaign_id,
           count(distinct c.token),
           coalesce(
             (select jsonb_object_agg(x.path, x.n)
              from (select k.path, count(*) n
                    from public.email_link_clicks k
                    join public.email_link_tokens kt on kt.token = k.token
                    where kt.campaign_id = t.campaign_id
                    group by k.path) x),
             '{}'::jsonb)
    from public.email_link_tokens t
    left join public.email_link_clicks c on c.token = t.token
    group by t.campaign_id;
end;
$$;
revoke all on function public.admin_email_clicks() from public, anon;
grant execute on function public.admin_email_clicks() to authenticated;
