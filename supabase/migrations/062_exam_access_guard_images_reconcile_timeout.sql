-- Three fixes found during the December 2026 audit.
--
-- 1. Exam results now require exam access.
--    The quiz is graded in the browser and the result is inserted from there.
--    049 bounded the score (no impossible totals), but did not check that the
--    person had exam mode at all: a free account could insert a plausible
--    result through the API and show up on the leaderboard. Exam questions
--    themselves were already safe (RLS on quiz_questions hides exam_only rows).
--    A result is now accepted only from someone with the Pro plan, or a paid
--    certification_purchases row (Gumroad, Stripe or voucher) for that
--    certification. Access may have expired up to 24 hours before the result
--    arrives: a long exam started in time and finished after expiry is
--    legitimate (two such runs exist in prod, 35 min and ~2 h after expiry).
--    Checked before applying: every existing exam result passes this rule.
--    A refused row is dropped silently and opens an exam_score_rejected
--    signal, like the other reasons.
--
-- 2. The Gumroad reconcile sweep gave up after pg_net's default 5 s timeout
--    (2026-12-22 18:00: "Timeout of 5000 ms reached"), so whether the sweep
--    finished could not be confirmed. It now waits up to 60 s.
--
-- 3. Exhibit images. quiz_questions had no image column, so the 14 PL-300
--    questions built around an exhibit (public/quiz-exhibits/) were served
--    without it. Adds the column and sets it on those 14 rows (matched on
--    their English text, one exact match each).

-- 1 -------------------------------------------------------------------------

create or replace function public.fn_exam_result_guard()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $function$
declare
  v_bank int;
  v_max_points bigint;
  v_today int;
  v_has_access boolean;
  v_reason text;
begin
  -- Writing under someone else's id is refused by the insert policy anyway;
  -- stop here so such a row cannot open a signal in that person's name.
  if auth.uid() is not null and new.user_id is distinct from auth.uid() then
    raise exception 'exam result must belong to the caller' using errcode = '42501';
  end if;

  new.completed_at := now();

  with sub as (
    select greatest(1,
      coalesce(cardinality(correct_indexes), 0),
      coalesce(cardinality(correct_order), 0),
      coalesce(case when jsonb_typeof(targets) = 'array' then jsonb_array_length(targets) end, 0),
      coalesce(case when jsonb_typeof(targets_en) = 'array' then jsonb_array_length(targets_en) end, 0),
      coalesce(case when jsonb_typeof(blanks) = 'array' then jsonb_array_length(blanks) end, 0),
      coalesce(case when jsonb_typeof(blanks_en) = 'array' then jsonb_array_length(blanks_en) end, 0)
    ) as n
    from public.quiz_questions
    where certification_id = new.certification_id
  )
  select (select count(*) from sub),
         5 * (select coalesce(sum(n), 0) from (select n from sub order by n desc limit new.total_count) best)
  into v_bank, v_max_points;

  select count(*) into v_today
  from public.exam_results
  where user_id = new.user_id
    and certification_id = new.certification_id
    and completed_at > now() - interval '24 hours';

  select exists (
           select 1 from public.profiles
           where id = new.user_id and plan = 'pro'
         )
      or exists (
           select 1 from public.certification_purchases
           where user_id = new.user_id
             and certification_id = new.certification_id
             and status = 'paid'
             and expires_at >= now() - interval '24 hours'
         )
  into v_has_access;

  v_reason := case
    when not v_has_access then 'no_exam_access'
    when new.correct_count > new.total_count then 'correct_over_total'
    when new.total_count > v_bank then 'more_questions_than_bank'
    when new.points > v_max_points then 'points_over_max'
    when v_today >= 50 then 'too_many_today'
  end;

  if v_reason is null then
    return new;
  end if;

  insert into public.security_signals (type, severity, dedupe_key, details)
  values (
    'exam_score_rejected',
    'to_check',
    new.user_id::text || ':' || to_char(now(), 'YYYY-MM-DD'),
    jsonb_build_object(
      'user_id', new.user_id,
      'email', (select email from public.profiles where id = new.user_id),
      'certification', (select slug from public.certifications where id = new.certification_id),
      'reason', v_reason,
      'correct_count', new.correct_count,
      'total_count', new.total_count,
      'points', new.points,
      'max_points', v_max_points,
      'attempts', 1
    )
  )
  on conflict (type, dedupe_key) where handled_at is null
  do update set details = excluded.details || jsonb_build_object(
    'attempts', coalesce((security_signals.details ->> 'attempts')::int, 1) + 1
  );

  return null;
end;
$function$;

-- 2 -------------------------------------------------------------------------

select cron.alter_job(
  job_id := (select jobid from cron.job where jobname = 'gumroad-reconcile-sweep'),
  command := $cmd$
  select net.http_post(
    url := 'https://kklgxcehotrxsczvyles.supabase.co/functions/v1/gumroad-reconcile',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'X-Reconcile-Secret', (select decrypted_secret from vault.decrypted_secrets where name = 'gumroad_reconcile_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 60000
  );
  $cmd$
);

-- 3 -------------------------------------------------------------------------

alter table public.quiz_questions add column if not exists image text;

update public.quiz_questions q
set image = v.image
from (values
  ('6a0bc5a2-50ee-4441-95da-6f807932455c'::uuid, '/quiz-exhibits/pl300-img-2.jpg'),
  ('b6308d4c-e038-4195-86d4-4f01a44ce9e7'::uuid, '/quiz-exhibits/pl300-img-5.jpg'),
  ('e7fc9667-2e87-41e3-b3df-19890ea476f1'::uuid, '/quiz-exhibits/pl300-img-23.jpg'),
  ('4b9350f1-dcfa-47ec-b38c-044c00e3b8f5'::uuid, '/quiz-exhibits/pl300-img-24.jpg'),
  ('d60ddab8-727a-48d7-8f82-957b54d77c1c'::uuid, '/quiz-exhibits/pl300-img-25.jpg'),
  ('115dccad-de6b-4597-850d-fc6d8a28b148'::uuid, '/quiz-exhibits/pl300-img-26.jpg'),
  ('f2c8d5a8-c497-460f-9a6f-721cc1487502'::uuid, '/quiz-exhibits/pl300-img-27.jpg'),
  ('cf323c93-8ded-4c85-af7b-b64472296e00'::uuid, '/quiz-exhibits/pl300-img-28.jpg'),
  ('1aad8824-0859-4401-bc8f-1a6b0b863ce6'::uuid, '/quiz-exhibits/pl300-img-29.jpg'),
  ('dae1e5f0-c0bb-44f7-98d5-e5bfb12d9bad'::uuid, '/quiz-exhibits/pl300-img-30.jpg'),
  ('71db94ad-eb2e-42d4-bd06-78955c1caea6'::uuid, '/quiz-exhibits/pl300-img-31.jpg'),
  ('8d9d0d0e-c5f9-4973-b066-0672d9e71aad'::uuid, '/quiz-exhibits/pl300-img-33.jpg'),
  ('46edcb50-37e2-4701-ac9e-950c14ad5dea'::uuid, '/quiz-exhibits/pl300-img-34.jpg'),
  ('6a89e8a2-dcc0-4105-a68d-717491559b0c'::uuid, '/quiz-exhibits/pl300-img-35.jpg')
) as v(id, image)
where q.id = v.id;
