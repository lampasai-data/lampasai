-- Contenu des formations (73) : jamais sans compte, jamais la table en direct, et les reponses
-- ne voyagent pas avec la lecon.
DO $$
DECLARE
  a uuid := pg_temp.t_membre('Alice');
  appel text; v text;
BEGIN
  PERFORM pg_temp.t_attendu('les formations sont publiees (3 formations et 3 TP, 2 langues)',
    (SELECT count(*) FROM course_content) >= 12, (SELECT count(*)::text FROM course_content));
  FOREACH appel IN ARRAY ARRAY[
    'SELECT count(*) FROM public.course_content',
    'SELECT public.course_content(''git'', ''fr'')',
    'SELECT public.course_answer(''git'', ''fr'', ''quiz-pourquoi'', 0)'
  ] LOOP
    v := pg_temp.t_anon(appel);
    PERFORM pg_temp.t_attendu('visiteur refuse : ' || appel, v ILIKE '%denied%', left(v, 80));
  END LOOP;
  PERFORM pg_temp.t_refuse('un membre ne lit pas la table en direct', a, 'SELECT * FROM public.course_content', 'permission denied');
  PERFORM pg_temp.t_refuse('un membre ne la modifie pas', a, 'UPDATE public.course_content SET content = ''{}''', 'permission denied');
  PERFORM pg_temp.t_refuse('la regle d''acces n''est pas appelable', a, 'SELECT public.fn_course_open(''git'')', 'permission denied');
  v := pg_temp.t_valeur(a, 'SELECT public.course_content(''git'', ''fr'') ->> ''slug''');
  PERFORM pg_temp.t_attendu('un membre recoit la formation', v = 'git', left(v, 80));
  v := pg_temp.t_valeur(a, 'SELECT public.course_answer(''git'', ''fr'', ''quiz-pourquoi'', 0) ? ''answer''');
  PERFORM pg_temp.t_attendu('... et la reponse d''une question', v = 'true', left(v, 80));
  SELECT string_agg(slug || ':' || lang, ', ') INTO v FROM course_content
   WHERE jsonb_path_exists(content, '$.chapters[*].steps[*].questions[*] ? (exists(@.answer) || exists(@.explanation))')
      OR jsonb_path_exists(content, '$.exercises[*].tasks[*] ? (exists(@.solution) || exists(@.answer) || exists(@.note))');
  PERFORM pg_temp.t_attendu('aucune reponse de quiz ni corrige dans la lecon envoyee', v IS NULL, v);
END $$;
