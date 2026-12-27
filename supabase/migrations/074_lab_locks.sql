-- The admin can hide the hints or the solutions of a lab ("pratico-pratique"),
-- exercise by exercise, while a session is running, then show them again: for one
-- class, or for everyone.
--
-- A row exists only for an exercise with something hidden. It never applies to
-- the admin. The refusal is made here, not only on the page: a hidden solution
-- is not sent, and hidden hints are taken out of the lab.
--
-- Safe for existing users: no row, nothing changes.
create table if not exists public.lab_locks (
  slug text not null check (slug ~ '^tp-[a-z0-9-]{1,37}$'),
  exercise integer not null check (exercise between 0 and 49), -- position in the lab, from 0
  class_id uuid references public.classes (id) on delete cascade, -- null: everyone
  hint boolean not null default false,
  solution boolean not null default false,
  updated_at timestamptz not null default now(),
  unique nulls not distinct (slug, exercise, class_id)
);
create index if not exists lab_locks_class_id_idx on public.lab_locks (class_id);
alter table public.lab_locks enable row level security;
-- No policy and no grant: read and written only through the functions below.
revoke all on public.lab_locks from public, anon, authenticated;

-- What is hidden from the person asking: the rows for everyone and those of
-- their classes, put together. Nothing is hidden from the admin.
create or replace function public.fn_my_lab_locks(p_slug text)
returns table (exercise integer, hint boolean, solution boolean)
language sql
stable
security definer
set search_path = public
as $$
  select l.exercise, bool_or(l.hint), bool_or(l.solution)
    from public.lab_locks l
   where l.slug = p_slug and not public.am_i_admin()
     and (l.class_id is null or exists (
       select 1 from public.class_members m join public.classes c on c.id = m.class_id
        where m.class_id = l.class_id and m.user_id = auth.uid() and not c.archived))
   group by l.exercise;
$$;
revoke all on function public.fn_my_lab_locks(text) from public, anon, authenticated;

-- Asked regularly by the open page. The admin gets every row with its class.
create or replace function public.lab_locks_of(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select case when public.am_i_admin() then
    (select coalesce(jsonb_agg(jsonb_build_object('exercise', l.exercise, 'class', l.class_id, 'hint', l.hint, 'solution', l.solution) order by l.exercise), '[]'::jsonb)
       from public.lab_locks l where l.slug = p_slug)
  else
    (select coalesce(jsonb_agg(jsonb_build_object('exercise', l.exercise, 'hint', l.hint, 'solution', l.solution) order by l.exercise), '[]'::jsonb)
       from public.fn_my_lab_locks(p_slug) l)
  end
  where public.fn_course_open(p_slug);
$$;
revoke all on function public.lab_locks_of(text) from public, anon;
grant execute on function public.lab_locks_of(text) to authenticated;

-- Hides or shows the hints or the solutions of some exercises, for a class or
-- (p_class null) for everyone; returns the new state.
create or replace function public.admin_set_lab_lock(p_slug text, p_exercises integer[], p_kind text, p_hidden boolean, p_class uuid default null)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.am_i_admin() then
    raise exception 'forbidden';
  end if;
  if p_kind is null or p_kind not in ('hint', 'solution') or p_hidden is null then
    raise exception 'invalid';
  end if;
  insert into public.lab_locks as l (slug, exercise, class_id, hint, solution)
  select p_slug, e, p_class, p_kind = 'hint' and p_hidden, p_kind = 'solution' and p_hidden
    from (select distinct unnest(p_exercises) as e) x
   where exists (select 1 from public.course_content c
                  where c.slug = p_slug and e >= 0 and e < jsonb_array_length(c.content -> 'exercises'))
  on conflict (slug, exercise, class_id) do update
     set hint = case when p_kind = 'hint' then p_hidden else l.hint end,
         solution = case when p_kind = 'solution' then p_hidden else l.solution end,
         updated_at = now();
  delete from public.lab_locks where slug = p_slug and not hint and not solution;
  return public.lab_locks_of(p_slug);
end;
$$;
revoke all on function public.admin_set_lab_lock(text, integer[], text, boolean, uuid) from public, anon;
grant execute on function public.admin_set_lab_lock(text, integer[], text, boolean, uuid) to authenticated;

-- Same as in 073, without the hints hidden by the admin. "hintsHidden" tells the
-- page to ask for the lab again once they are shown.
create or replace function public.course_content(p_slug text, p_lang text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select case
    when not exists (select 1 from public.fn_my_lab_locks(p_slug) l where l.hint) then c.content
    else jsonb_set(c.content, '{exercises}', (
      select jsonb_agg(
        case when l.hint then
          jsonb_set(e.value, '{tasks}', (select jsonb_agg(t.value - 'hint' order by t.ordinality) from jsonb_array_elements(e.value -> 'tasks') with ordinality t))
            || '{"hintsHidden": true}'::jsonb
        else e.value end order by e.ordinality)
        from jsonb_array_elements(c.content -> 'exercises') with ordinality e
        left join public.fn_my_lab_locks(p_slug) l on l.exercise = e.ordinality - 1))
    end
    from public.course_content c
   where c.slug = p_slug and c.lang = p_lang and public.fn_course_open(p_slug);
$$;

-- Same as in 073, but nothing for a solution hidden by the admin.
create or replace function public.course_answer(p_slug text, p_lang text, p_key text, p_index integer default 0)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select c.answers -> p_key -> p_index from public.course_content c
   where c.slug = p_slug and c.lang = p_lang and p_index >= 0 and public.fn_course_open(p_slug)
     and not exists (
       select 1 from public.fn_my_lab_locks(p_slug) l
        where l.solution
          and c.content -> 'exercises' -> l.exercise -> 'tasks' @> jsonb_build_array(jsonb_build_object('id', p_key)));
$$;
