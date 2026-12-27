-- Progression des cours (64) : chacun lit et ecrit sa propre progression, jamais celle d'un autre.
DO $$
DECLARE
  a uuid := pg_temp.t_membre('Alice');
  b uuid := pg_temp.t_membre('Bob');
  v text;
BEGIN
  PERFORM pg_temp.t_passe('Alice enregistre sa progression', a,
    format('INSERT INTO course_progress (user_id, course_slug, last_step, seen) VALUES (%L, ''git'', ''intro'', ARRAY[''intro''])', a));
  PERFORM pg_temp.t_attendu('... et la relit', pg_temp.t_vues(a, 'course_progress') = '1', pg_temp.t_vues(a, 'course_progress'));
  PERFORM pg_temp.t_attendu('Bob ne lit pas la progression d''Alice', pg_temp.t_vues(b, 'course_progress') = '0', pg_temp.t_vues(b, 'course_progress'));
  PERFORM pg_temp.t_refuse('Bob ne peut pas ecrire une progression au nom d''Alice', b,
    format('INSERT INTO course_progress (user_id, course_slug) VALUES (%L, ''linux'')', a), 'row-level security');
  v := pg_temp.t_touchees(b, format('UPDATE course_progress SET last_step = ''x'' WHERE user_id = %L', a));
  PERFORM pg_temp.t_attendu('Bob ne peut pas modifier la progression d''Alice', v = '0', v);
  v := pg_temp.t_touchees(a, format('UPDATE course_progress SET started_at = ''2000-01-01'' WHERE user_id = %L', a));
  SELECT count(*)::text INTO v FROM course_progress WHERE user_id = a AND started_at < '2020-01-01';
  PERFORM pg_temp.t_attendu('la date de premiere ouverture ne se falsifie pas (69)', v = '0', v);
  v := pg_temp.t_touchees(a, format('DELETE FROM course_progress WHERE user_id = %L', a));
  PERFORM pg_temp.t_attendu('pas de suppression depuis le site (aucune regle DELETE)', v = '0', v);
  v := pg_temp.t_anon('SELECT count(*) FROM public.course_progress');
  PERFORM pg_temp.t_attendu('un visiteur non connecte n''y a pas acces', v IS NULL OR v = '0' OR v ILIKE '%denied%', v);
END $$;
