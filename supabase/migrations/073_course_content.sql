-- The courses' content (lessons, quizzes, labs) leaves the site's code and lives here.
--
-- The site only ships each course's outline (titles, presentation page: what a
-- signed-out visitor sees). Lessons are sent to a signed-in account, and the
-- answer of a quiz question or the solution of a lab task only when that very
-- question is answered or that solution opened: they are never part of the
-- lesson that is sent.
--
-- Rows are written by `node scripts/publish-courses.mjs` from src/data, never
-- by the site. When a course gets an access rule (payment, class), it goes in
-- fn_course_open(), the single place both functions ask.
--
-- Safe for existing users: purely additive, progress is untouched.
create table if not exists public.course_content (
  slug text not null check (slug ~ '^[a-z0-9-]{1,40}$'),
  lang text not null check (lang in ('fr', 'en')),
  content jsonb not null,
  answers jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (slug, lang)
);
alter table public.course_content enable row level security;
-- No policy and no grant: read only through the functions below.
revoke all on public.course_content from public, anon, authenticated;

-- Who may read a course or a lab: any account, today.
create or replace function public.fn_course_open(p_slug text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null;
$$;
revoke all on function public.fn_course_open(text) from public, anon, authenticated;

create or replace function public.course_content(p_slug text, p_lang text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select c.content from public.course_content c
   where c.slug = p_slug and c.lang = p_lang and public.fn_course_open(p_slug);
$$;
revoke all on function public.course_content(text, text) from public, anon;
grant execute on function public.course_content(text, text) to authenticated;

-- One answer: the p_index-th question of a quiz, or a lab task (p_index 0).
create or replace function public.course_answer(p_slug text, p_lang text, p_key text, p_index integer default 0)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select c.answers -> p_key -> p_index from public.course_content c
   where c.slug = p_slug and c.lang = p_lang and p_index >= 0 and public.fn_course_open(p_slug);
$$;
revoke all on function public.course_answer(text, text, text, integer) from public, anon;
grant execute on function public.course_answer(text, text, text, integer) to authenticated;
