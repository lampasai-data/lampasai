-- Labs and written exams for classes (065).
--
-- Labs ("pratico-pratique") ship with the site like the courses: a class only
-- lists which ones it was given.
--
-- Written exams live here and ONLY here: the repository is public, so neither
-- the questions nor the answer key may be committed. The admin shares an exam
-- with a class; from then on its members can start it, answer online with
-- screenshots, and hand in one copy each. The admin grades the copy, and the
-- student sees grades and comments once it is returned.
--
-- Named "assessments" to stay clear of exam_results / exam_vouchers, which
-- belong to the certification practice exams.

alter table public.classes
  add column if not exists lab_slugs text[] not null default '{}' check (cardinality(lab_slugs) <= 20);

create table if not exists public.assessments (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 2 and 120),
  description text,
  duration_minutes integer not null default 90 check (duration_minutes between 5 and 600),
  max_points numeric(5,2) not null default 20,
  content jsonb not null,
  answer_key jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.class_assessments (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references public.classes (id) on delete cascade,
  assessment_id uuid not null references public.assessments (id) on delete restrict,
  duration_minutes integer not null check (duration_minutes between 5 and 600),
  closes_at timestamptz,
  shared_at timestamptz not null default now(),
  unique (class_id, assessment_id)
);

-- on delete restrict: withdrawing an exam can never erase students' copies.
create table if not exists public.assessment_copies (
  id uuid primary key default gen_random_uuid(),
  class_assessment_id uuid not null references public.class_assessments (id) on delete restrict,
  user_id uuid not null references auth.users (id) on delete cascade,
  answers jsonb not null default '{}'::jsonb,
  started_at timestamptz not null default now(),
  saved_at timestamptz,
  submitted_at timestamptz,
  grades jsonb not null default '{}'::jsonb,
  score numeric(5,2),
  feedback text check (char_length(feedback) <= 5000),
  returned_at timestamptz,
  unique (class_assessment_id, user_id)
);
create index if not exists assessment_copies_user_idx on public.assessment_copies (user_id);

alter table public.assessments enable row level security;
alter table public.class_assessments enable row level security;
alter table public.assessment_copies enable row level security;
revoke all on public.assessments, public.class_assessments, public.assessment_copies from anon;

-- Direct access is for the admin only. Students go through the functions
-- below, which never expose the answer key nor a grade not yet returned.
drop policy if exists assessments_admin_all on public.assessments;
create policy assessments_admin_all on public.assessments
  for all to authenticated using (public.am_i_admin()) with check (public.am_i_admin());

drop policy if exists class_assessments_admin_all on public.class_assessments;
create policy class_assessments_admin_all on public.class_assessments
  for all to authenticated using (public.am_i_admin()) with check (public.am_i_admin());

drop policy if exists assessment_copies_admin_read on public.assessment_copies;
create policy assessment_copies_admin_read on public.assessment_copies
  for select to authenticated using (public.am_i_admin());

drop policy if exists assessment_copies_admin_grade on public.assessment_copies;
create policy assessment_copies_admin_grade on public.assessment_copies
  for update to authenticated using (public.am_i_admin()) with check (public.am_i_admin());

-- When a copy stops accepting answers: its own time, or the closing date if sooner.
create or replace function public.fn_copy_ends(p_started timestamptz, p_minutes integer, p_closes timestamptz)
returns timestamptz
language sql
immutable
set search_path = public
as $$
  select least(p_started + make_interval(mins => p_minutes), p_closes);
$$;
revoke all on function public.fn_copy_ends(timestamptz, integer, timestamptz) from public, anon, authenticated;

-- Exams shared with a class, for one of its members, with the state of their copy.
create or replace function public.my_class_assessments(p_class_id uuid)
returns table (
  id uuid, title text, description text, duration_minutes integer, max_points numeric,
  closes_at timestamptz, started_at timestamptz, ends_at timestamptz, submitted_at timestamptz,
  returned_at timestamptz, score numeric)
language sql
stable
security definer
set search_path = public
as $$
  select ca.id, a.title, a.description, ca.duration_minutes, a.max_points, ca.closes_at,
         c.started_at,
         case when c.id is not null then public.fn_copy_ends(c.started_at, ca.duration_minutes, ca.closes_at) end,
         c.submitted_at, c.returned_at,
         case when c.returned_at is not null then c.score end
    from public.class_assessments ca
    join public.assessments a on a.id = ca.assessment_id
    left join public.assessment_copies c on c.class_assessment_id = ca.id and c.user_id = auth.uid()
   where ca.class_id = p_class_id
     and exists (select 1 from public.class_members m where m.class_id = ca.class_id and m.user_id = auth.uid())
   order by ca.shared_at;
$$;
revoke all on function public.my_class_assessments(uuid) from public, anon;
grant execute on function public.my_class_assessments(uuid) to authenticated;

-- Opens a shared exam. Before starting, only its presentation is returned:
-- the questions come with p_start, which creates the copy and starts the clock.
create or replace function public.open_assessment(p_id uuid, p_start boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_ca public.class_assessments%rowtype;
  v_a public.assessments%rowtype;
  v_copy public.assessment_copies%rowtype;
  v_out jsonb;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;
  select ca.* into v_ca from public.class_assessments ca
   where ca.id = p_id
     and exists (select 1 from public.class_members m where m.class_id = ca.class_id and m.user_id = v_uid);
  if not found then
    raise exception 'not_found';
  end if;
  select * into v_a from public.assessments where id = v_ca.assessment_id;
  select * into v_copy from public.assessment_copies where class_assessment_id = v_ca.id and user_id = v_uid;

  if v_copy.id is null and p_start then
    if v_ca.closes_at is not null and v_ca.closes_at <= now() then
      raise exception 'closed';
    end if;
    insert into public.assessment_copies (class_assessment_id, user_id) values (v_ca.id, v_uid)
      on conflict do nothing;
    select * into v_copy from public.assessment_copies where class_assessment_id = v_ca.id and user_id = v_uid;
  end if;

  v_out := jsonb_build_object(
    'id', v_ca.id, 'class_id', v_ca.class_id, 'title', v_a.title, 'description', v_a.description,
    'duration_minutes', v_ca.duration_minutes, 'max_points', v_a.max_points,
    'closes_at', v_ca.closes_at, 'intro', coalesce(v_a.content -> 'intro', '[]'::jsonb), 'now', now());
  if v_copy.id is null then
    return v_out;
  end if;
  return v_out || jsonb_build_object(
    'parts', v_a.content -> 'parts',
    'copy', jsonb_build_object(
      'id', v_copy.id, 'answers', v_copy.answers, 'started_at', v_copy.started_at,
      'ends_at', public.fn_copy_ends(v_copy.started_at, v_ca.duration_minutes, v_ca.closes_at),
      'submitted_at', v_copy.submitted_at, 'returned_at', v_copy.returned_at)
      || case when v_copy.returned_at is not null
           then jsonb_build_object('grades', v_copy.grades, 'score', v_copy.score, 'feedback', v_copy.feedback)
           else '{}'::jsonb end);
end;
$$;
revoke all on function public.open_assessment(uuid, boolean) from public, anon;
grant execute on function public.open_assessment(uuid, boolean) to authenticated;

-- Saves the caller's own copy while it is open, and hands it in with
-- p_submit. Two minutes of slack absorb a slow network at the bell; past
-- that, new answers are refused but the last saved ones can still be handed in.
create or replace function public.save_assessment_copy(p_copy_id uuid, p_answers jsonb, p_submit boolean default false)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_copy public.assessment_copies%rowtype;
  v_ends timestamptz;
  v_open boolean;
begin
  select * into v_copy from public.assessment_copies
   where id = p_copy_id and user_id = auth.uid() for update;
  if not found then
    raise exception 'not_found';
  end if;
  if v_copy.submitted_at is not null then
    raise exception 'already_submitted';
  end if;
  if p_answers is null or jsonb_typeof(p_answers) <> 'object' or pg_column_size(p_answers) > 200000 then
    raise exception 'invalid_answers';
  end if;
  select public.fn_copy_ends(v_copy.started_at, ca.duration_minutes, ca.closes_at) into v_ends
    from public.class_assessments ca where ca.id = v_copy.class_assessment_id;
  v_open := now() <= v_ends + interval '2 minutes';
  if not v_open and not p_submit then
    raise exception 'time_over';
  end if;
  update public.assessment_copies
     set answers = case when v_open then p_answers else answers end,
         saved_at = case when v_open then now() else saved_at end,
         submitted_at = case when p_submit then now() end
   where id = v_copy.id;
  return jsonb_build_object('saved', v_open, 'submitted', p_submit);
end;
$$;
revoke all on function public.save_assessment_copy(uuid, jsonb, boolean) from public, anon;
grant execute on function public.save_assessment_copy(uuid, jsonb, boolean) to authenticated;

-- Screenshots and archives: private bucket, one folder per copy.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('copies', 'copies', false, 5242880, array['image/png', 'image/jpeg', 'image/webp', 'application/gzip'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

-- p_write: the caller's own copy, still open. Otherwise: own copy, or the admin.
create or replace function public.can_use_copy_file(p_name text, p_write boolean)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select (not p_write and public.am_i_admin()) or exists (
    select 1 from public.assessment_copies c
      join public.class_assessments ca on ca.id = c.class_assessment_id
     where c.user_id = auth.uid()
       and c.id::text = split_part(p_name, '/', 1)
       and (not p_write or (
             c.submitted_at is null
             and now() <= public.fn_copy_ends(c.started_at, ca.duration_minutes, ca.closes_at) + interval '2 minutes'
             and (select count(*) from storage.objects o
                   where o.bucket_id = 'copies' and o.name like c.id::text || '/%') < 60)));
$$;
revoke all on function public.can_use_copy_file(text, boolean) from public, anon;
grant execute on function public.can_use_copy_file(text, boolean) to authenticated;

drop policy if exists copies_files_read on storage.objects;
create policy copies_files_read on storage.objects
  for select to authenticated using (bucket_id = 'copies' and public.can_use_copy_file(name, false));
drop policy if exists copies_files_add on storage.objects;
create policy copies_files_add on storage.objects
  for insert to authenticated with check (bucket_id = 'copies' and public.can_use_copy_file(name, true));
