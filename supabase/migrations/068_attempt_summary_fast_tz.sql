-- Tableau de bord : le fuseau envoye par le navigateur etait verifie dans pg_timezone_names, que
-- Postgres reconstruit en lisant tous les fichiers de fuseaux (500 a 900 ms a chaque appel). On essaie
-- simplement de s'en servir ; un fuseau inconnu retombe sur UTC, comme avant. Le reste ne change pas.
CREATE OR REPLACE FUNCTION public.get_my_attempt_summary(p_tz text DEFAULT 'UTC'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO 'public'
AS $function$
declare
  v_tz text := coalesce(p_tz, 'UTC');
begin
  begin
    perform now() at time zone v_tz;
  exception when others then
    v_tz := 'UTC';
  end;
  return (
  with a as (
      select at.is_correct,
             at.answered_at,
             q.domain,
             c.slug,
             to_char(at.answered_at at time zone v_tz, 'YYYY-MM-DD') as day
      from public.attempts at
      left join public.quiz_questions q on q.id = at.question_id
      left join public.certifications c on c.id = q.certification_id
      where at.user_id = auth.uid()
    ),
    -- A new run starts after a gap of more than 20 minutes (same rule the
    -- dashboard has always used for "last session").
    flagged as (
      select slug, is_correct, answered_at,
             case when answered_at - lag(answered_at) over (partition by slug order by answered_at) > interval '20 minutes'
                  then 1 else 0 end as is_new
      from a
      where slug is not null
    ),
    runs as (
      select slug, is_correct,
             sum(is_new) over (partition by slug order by answered_at rows between unbounded preceding and current row) as run_no
      from flagged
    ),
    last_run as (
      select slug,
             count(*) filter (where run_no = (select max(r2.run_no) from runs r2 where r2.slug = runs.slug)) as answered,
             count(*) filter (where run_no = (select max(r2.run_no) from runs r2 where r2.slug = runs.slug) and is_correct) as correct
      from runs
      group by slug
    ),
    per_cert as (
      select slug,
             count(*) as answered,
             count(*) filter (where is_correct) as correct,
             array_agg(distinct day order by day) as days
      from a
      where slug is not null
      group by slug
    ),
    per_domain as (
      select slug, domain, count(*) as answered, count(*) filter (where is_correct) as correct
      from a
      where slug is not null and domain is not null
      group by slug, domain
    )
    select jsonb_build_object(
      'answered_total', (select count(*) from a),
      'correct_total', (select count(*) filter (where is_correct) from a),
      'days', coalesce((select jsonb_agg(d order by d) from (select distinct day as d from a) x), '[]'::jsonb),
      'certs', coalesce((
        select jsonb_agg(jsonb_build_object(
          'slug', pc.slug,
          'answered', pc.answered,
          'correct', pc.correct,
          'days', to_jsonb(pc.days),
          'last_run_answered', coalesce(lr.answered, 0),
          'last_run_correct', coalesce(lr.correct, 0),
          'domains', coalesce((
            select jsonb_agg(jsonb_build_object('key', pd.domain, 'answered', pd.answered, 'correct', pd.correct))
            from per_domain pd where pd.slug = pc.slug
          ), '[]'::jsonb)
        ))
        from per_cert pc left join last_run lr on lr.slug = pc.slug
      ), '[]'::jsonb)
    )
  );
end;
$function$;
