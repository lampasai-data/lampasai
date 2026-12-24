-- Course progress on the account (Git, Linux… courses, src/pages/CourseViewer.tsx):
-- where the learner stopped, the steps seen and the best score of each chapter
-- quiz, so a course resumes on any device. One row per learner and course.
-- The course content itself still ships with the site (free with an account);
-- only the learner's own progress lives here.

create table if not exists public.course_progress (
  user_id uuid not null references auth.users (id) on delete cascade,
  course_slug text not null check (course_slug ~ '^[a-z0-9-]{1,40}$'),
  last_step text check (char_length(last_step) <= 80),
  seen text[] not null default '{}' check (cardinality(seen) <= 500),
  quiz_results jsonb not null default '{}'::jsonb check (jsonb_typeof(quiz_results) = 'object' and pg_column_size(quiz_results) < 20000),
  updated_at timestamptz not null default now(),
  primary key (user_id, course_slug)
);

alter table public.course_progress enable row level security;

-- A learner reads and writes their own rows only. Nobody signed out.
revoke all on public.course_progress from anon;

drop policy if exists course_progress_select_own on public.course_progress;
create policy course_progress_select_own on public.course_progress
  for select to authenticated using (user_id = auth.uid());

drop policy if exists course_progress_insert_own on public.course_progress;
create policy course_progress_insert_own on public.course_progress
  for insert to authenticated with check (user_id = auth.uid());

drop policy if exists course_progress_update_own on public.course_progress;
create policy course_progress_update_own on public.course_progress
  for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

-- updated_at follows every write, whatever the client sends.
create or replace function public.fn_course_progress_touch()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
revoke execute on function public.fn_course_progress_touch() from public, anon, authenticated;

drop trigger if exists trg_course_progress_touch on public.course_progress;
create trigger trg_course_progress_touch
  before insert or update on public.course_progress
  for each row execute function public.fn_course_progress_touch();
