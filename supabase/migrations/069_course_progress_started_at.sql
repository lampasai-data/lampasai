-- When a learner first opened a course, for the admin dashboard ("Formations"
-- tab): course_progress only kept the last visit (updated_at). Set by the
-- trigger, never by the browser, and never changed afterwards. Rows that
-- already exist get their last visit, the closest date known.

alter table public.course_progress add column if not exists started_at timestamptz;

alter table public.course_progress disable trigger trg_course_progress_touch;
update public.course_progress set started_at = updated_at where started_at is null;
alter table public.course_progress enable trigger trg_course_progress_touch;

alter table public.course_progress alter column started_at set default now();
alter table public.course_progress alter column started_at set not null;

create or replace function public.fn_course_progress_touch()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at := now();
  new.started_at := case when tg_op = 'UPDATE' then old.started_at else now() end;
  return new;
end;
$$;
revoke execute on function public.fn_course_progress_touch() from public, anon, authenticated;
