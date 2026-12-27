-- Dashboard "Formations" tab, computed in the database: the browser receives
-- totals and one page of rows, never the whole table, however many learners.
--
-- Courses ship with the site, not in the database, so the page describes them
-- in p_courses: [{"slug": "git", "steps": ["id", …], "quizzes": ["id", …],
-- "lab": "tp-git"}, …]. p_scope: 'all', 'self' (people in no class), 'class'
-- (members of any class, or of p_class when given).

-- One row per person and course. Internal: called by the two functions below,
-- which check the admin first.
create or replace function public.fn_course_follows(p_courses jsonb, p_scope text, p_class uuid)
returns table (
  user_id uuid, course text, status text, progress integer, quizzes boolean[],
  in_class boolean, lab_started boolean, started_at timestamptz, last_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  with c as (
    select x.slug, x.lab,
           array(select jsonb_array_elements_text(x.steps)) as steps,
           array(select jsonb_array_elements_text(x.quizzes)) as quiz_ids
    from jsonb_to_recordset(p_courses) as x(slug text, lab text, steps jsonb, quizzes jsonb)
  ), base as (
    select p.user_id, p.course_slug, p.started_at, p.updated_at, c.steps, c.lab,
           exists (select 1 from class_members m where m.user_id = p.user_id) as in_class,
           (select count(*) from unnest(c.steps) s where s = any (p.seen)) as seen_count,
           q.passed, q.any_try, q.score, q.total
    from course_progress p
    join c on c.slug = p.course_slug
    cross join lateral (
      -- Same rules as the site (lib/courses.ts): a quiz is passed with 2/3 of
      -- right answers. Results come from the browser: anything that is not a
      -- number counts as no attempt.
      select coalesce(array_agg(r.total > 0 and r.score * 3 >= r.total * 2 order by r.ord), '{}') as passed,
             coalesce(bool_or(r.total > 0), false) as any_try,
             coalesce(sum(r.score), 0) as score, coalesce(sum(r.total), 0) as total
      from (
        select i.ord,
               case when jsonb_typeof(p.quiz_results -> i.id -> 'score') = 'number' then (p.quiz_results -> i.id ->> 'score')::numeric else 0 end as score,
               case when jsonb_typeof(p.quiz_results -> i.id -> 'total') = 'number' then (p.quiz_results -> i.id ->> 'total')::numeric else 0 end as total
        from unnest(c.quiz_ids) with ordinality as i(id, ord)
      ) r
    ) q
    -- The admin's own tests would distort the figures.
    where p.user_id is distinct from auth.uid()
      and case p_scope
            when 'self' then not exists (select 1 from class_members m where m.user_id = p.user_id)
            when 'class' then exists (select 1 from class_members m where m.user_id = p.user_id and (p_class is null or m.class_id = p_class))
            else true
          end
  )
  select b.user_id, b.course_slug,
         case
           when cardinality(b.passed) > 0 and not (false = any (b.passed)) and b.score * 5 >= b.total * 4 then 'done'
           -- The first step is the presentation page: seeing it isn't starting.
           when b.seen_count <= 1 and not b.any_try then 'opened'
           when b.updated_at >= now() - interval '7 days' then 'active'
           else 'paused'
         end,
         case when b.seen_count <= 1 and not b.any_try then 0
              else round(b.seen_count * 100.0 / greatest(cardinality(b.steps), 1))::integer end,
         b.passed, b.in_class,
         exists (select 1 from course_progress l where l.user_id = b.user_id and l.course_slug = b.lab and cardinality(l.seen) > 0),
         b.started_at, b.updated_at
  from base b;
$$;
revoke all on function public.fn_course_follows(jsonb, text, uuid) from public, anon, authenticated;

-- Totals, openings per day, and for each course how many got past each quiz.
create or replace function public.admin_course_stats(p_courses jsonb, p_scope text default 'all', p_class uuid default null)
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
  return (
    with f as materialized (select * from public.fn_course_follows(p_courses, p_scope, p_class))
    select jsonb_build_object(
      'people', (select count(distinct user_id) from f),
      'in_class', (select count(distinct user_id) from f where in_class),
      'active', (select count(distinct user_id) from f where status = 'active'),
      -- One course paused and another under way: learning, not paused.
      'paused', (select count(distinct user_id) from f where status = 'paused' and user_id not in (select user_id from f where status = 'active')),
      'started', (select count(*) from f where status <> 'opened'),
      'done', (select count(*) from f where status = 'done'),
      'labs', (select count(*) from f where lab_started),
      'days', (select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'n', d.n) order by d.day), '[]'::jsonb)
               from (select (started_at at time zone 'Europe/Paris')::date as day, count(*) as n from f group by 1) d),
      'courses', (select coalesce(jsonb_object_agg(k.course, jsonb_build_object(
                    'opened', k.opened, 'started', k.started, 'done', k.done,
                    'quizzes', (select coalesce(jsonb_agg(z.n order by z.ord), '[]'::jsonb)
                                from (select q.ord, count(*) filter (where q.ok) as n
                                      from f f2 cross join lateral unnest(f2.quizzes) with ordinality as q(ok, ord)
                                      where f2.course = k.course group by q.ord) z))), '{}'::jsonb)
                  from (select course, count(*) as opened, count(*) filter (where status <> 'opened') as started,
                               count(*) filter (where status = 'done') as done
                        from f group by course) k)
    )
  );
end;
$$;
revoke all on function public.admin_course_stats(jsonb, text, uuid) from public, anon;
grant execute on function public.admin_course_stats(jsonb, text, uuid) to authenticated;

-- One page of "who follows what": search on the name or e-mail, filters, sort.
create or replace function public.admin_course_followers(
  p_courses jsonb, p_scope text default 'all', p_class uuid default null,
  p_search text default '', p_course text default null, p_status text default null,
  p_sort text default 'last', p_desc boolean default true, p_limit integer default 10, p_offset integer default 0
)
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
  return (
    with r as materialized (
      select f.*, p.first_name, p.email
      from public.fn_course_follows(p_courses, p_scope, p_class) f
      left join profiles p on p.id = f.user_id
      where (p_course is null or f.course = p_course)
        and (p_status is null or f.status = p_status)
        and (coalesce(trim(p_search), '') = ''
             or strpos(lower(coalesce(p.first_name, '') || ' ' || coalesce(p.email, '')), lower(trim(p_search))) > 0)
    ), page as (
      select r.*, row_number() over (
        order by
          case when p_sort = 'name' and not p_desc then lower(first_name) end asc nulls last,
          case when p_sort = 'name' and p_desc then lower(first_name) end desc nulls last,
          case when p_sort = 'progress' and not p_desc then progress end asc,
          case when p_sort = 'progress' and p_desc then progress end desc nulls last,
          case when p_sort = 'first' and not p_desc then started_at end asc,
          case when p_sort = 'first' and p_desc then started_at end desc nulls last,
          case when p_sort = 'last' and not p_desc then last_at end asc,
          last_at desc, user_id, course
      ) as rn
      from r
    )
    select jsonb_build_object(
      'total', (select count(*) from r),
      'rows', (select coalesce(jsonb_agg(jsonb_build_object(
                 'userId', user_id, 'firstName', first_name, 'email', email, 'course', course, 'status', status,
                 'progress', progress, 'passed', (select count(*) from unnest(quizzes) ok where ok), 'quizzes', cardinality(quizzes),
                 'inClass', in_class, 'startedAt', started_at, 'lastAt', last_at) order by rn), '[]'::jsonb)
               from page where rn > greatest(p_offset, 0) and rn <= greatest(p_offset, 0) + least(greatest(p_limit, 1), 100))
    )
  );
end;
$$;
revoke all on function public.admin_course_followers(jsonb, text, uuid, text, text, text, text, boolean, integer, integer) from public, anon;
grant execute on function public.admin_course_followers(jsonb, text, uuid, text, text, text, text, boolean, integer, integer) to authenticated;
