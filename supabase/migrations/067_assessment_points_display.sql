-- Points of a class exam can be kept from the students: for the whole exam in
-- a given class (show_points = false), or for one question ("hide_points" in
-- its content). They are removed here, on the server, so they can't be found
-- in the page's data. A returned copy always shows its points.

alter table public.class_assessments add column if not exists show_points boolean not null default true;

create or replace function public.fn_exam_parts(p_parts jsonb, p_show boolean)
returns jsonb
language sql
immutable
set search_path = public
as $$
  select coalesce(jsonb_agg(
    (part - 'points') || jsonb_build_object('blocks', (
      select coalesce(jsonb_agg(
        block || jsonb_build_object('questions', (
          select coalesce(jsonb_agg(
            case when p_show and coalesce(q ->> 'hide_points', 'false') <> 'true' then q else q - 'points' end
            order by qn), '[]'::jsonb)
            from jsonb_array_elements(coalesce(block -> 'questions', '[]'::jsonb)) with ordinality as x(q, qn)))
        order by bn), '[]'::jsonb)
        from jsonb_array_elements(coalesce(part -> 'blocks', '[]'::jsonb)) with ordinality as y(block, bn)))
    order by pn), '[]'::jsonb)
    from jsonb_array_elements(coalesce(p_parts, '[]'::jsonb)) with ordinality as z(part, pn);
$$;
revoke all on function public.fn_exam_parts(jsonb, boolean) from public, anon, authenticated;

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
  select ca.id, a.title, a.description, ca.duration_minutes,
         case when ca.show_points or c.returned_at is not null then a.max_points end,
         ca.closes_at, c.started_at,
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
    'duration_minutes', v_ca.duration_minutes,
    'max_points', case when v_ca.show_points or v_copy.returned_at is not null then v_a.max_points end,
    'closes_at', v_ca.closes_at, 'intro', coalesce(v_a.content -> 'intro', '[]'::jsonb), 'now', now());
  if v_copy.id is null then
    return v_out;
  end if;
  return v_out || jsonb_build_object(
    'parts', case when v_copy.returned_at is not null then v_a.content -> 'parts'
                  else public.fn_exam_parts(v_a.content -> 'parts', v_ca.show_points) end,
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
