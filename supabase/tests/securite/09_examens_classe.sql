-- Examens de classe (66) : sujet et corrige reserves a l'admin, copie ouverte aux seuls membres de la
-- classe, note visible seulement une fois la copie rendue, plus rien de modifiable apres la remise.
DO $$
DECLARE
  a uuid := pg_temp.t_membre('Alice');
  b uuid := pg_temp.t_membre('Bob');
  adm uuid := pg_temp.t_membre('Admin');
  email text := pg_temp.t_admin_email();
  cls uuid; ex uuid; ca uuid; copie uuid; v text;
BEGIN
  PERFORM pg_temp.t_forcer(format($q$
    INSERT INTO classes (name, join_code) VALUES ('Exam test', 'TESTEXAM1');
    INSERT INTO class_members (class_id, user_id) SELECT id, %L FROM classes WHERE join_code = 'TESTEXAM1';
    INSERT INTO assessments (title, content, answer_key) VALUES ('Sujet test securite',
      '{"intro":["consigne"],"parts":[{"title":"P1","points":77,"blocks":[{"title":"B","questions":[{"id":"q1","text":"visible","points":13},{"id":"q2","text":"masquee","points":88,"hide_points":true}]}]}]}', '{"q1":{"answer":"CORRIGE_SECRET"}}');
  $q$, a));
  SELECT id INTO cls FROM classes WHERE join_code = 'TESTEXAM1';
  SELECT id INTO ex FROM assessments WHERE title = 'Sujet test securite';

  PERFORM pg_temp.t_attendu('avant partage : aucun examen pour Alice',
    pg_temp.t_valeur(a, format('SELECT count(*) FROM public.my_class_assessments(%L)', cls)) = '0', NULL);
  PERFORM pg_temp.t_refuse('un membre ne partage pas un examen', a,
    format('INSERT INTO class_assessments (class_id, assessment_id, duration_minutes) VALUES (%L, %L, 90)', cls, ex), 'row-level security');
  PERFORM pg_temp.t_passe('l''admin partage l''examen', adm,
    format('INSERT INTO class_assessments (class_id, assessment_id, duration_minutes) VALUES (%L, %L, 90)', cls, ex), email);
  SELECT id INTO ca FROM class_assessments WHERE class_id = cls;

  -- 1. Sujet et corrige jamais lisibles en direct.
  PERFORM pg_temp.t_attendu('membre : tables d''examen invisibles',
    pg_temp.t_vues(a, 'assessments') = '0' AND pg_temp.t_vues(a, 'class_assessments') = '0', NULL);
  v := pg_temp.t_valeur(a, format('SELECT public.open_assessment(%L)::text', ca));
  PERFORM pg_temp.t_attendu('avant de commencer : consignes sans les questions', v LIKE '%consigne%' AND v NOT LIKE '%parts%', v);
  PERFORM pg_temp.t_refuse('Bob, hors de la classe, n''ouvre pas l''examen', b,
    format('SELECT public.open_assessment(%L, true)', ca), 'not_found');
  v := pg_temp.t_valeur(b, format('SELECT count(*) FROM public.my_class_assessments(%L)', cls));
  PERFORM pg_temp.t_attendu('Bob ne voit pas les examens de la classe', v = '0', v);

  -- 2. Alice commence (deux appels = une seule copie) ; le corrige ne sort jamais.
  PERFORM pg_temp.t_forcer(format('INSERT INTO assessment_copies (class_assessment_id, user_id, grades, score, feedback) VALUES (%L, %L, ''{"q1":{"points":1}}'', 13, ''secret prof'')', ca, a));
  SELECT id INTO copie FROM assessment_copies WHERE class_assessment_id = ca;
  v := pg_temp.t_valeur(a, format('SELECT public.open_assessment(%L, true)::text', ca));
  PERFORM pg_temp.t_attendu('copie ouverte : questions presentes, corrige absent', v LIKE '%parts%' AND v NOT LIKE '%CORRIGE_SECRET%' AND v NOT LIKE '%answer_key%', v);
  PERFORM pg_temp.t_attendu('note et commentaire caches avant le retour', v NOT LIKE '%secret prof%' AND v NOT LIKE '%score%', v);
  PERFORM pg_temp.t_attendu('Alice ne lit pas la table des copies', pg_temp.t_vues(a, 'assessment_copies') = '0', NULL);
  v := pg_temp.t_touchees(a, 'UPDATE assessment_copies SET score = 20');
  PERFORM pg_temp.t_attendu('Alice ne change pas sa note', v = '0', v);

  v := pg_temp.t_valeur(a, format('SELECT public.open_assessment(%L)::text', ca));
  PERFORM pg_temp.t_attendu('points : visibles sauf la question masquee', v LIKE '%"points": 13%' AND v NOT LIKE '%"points": 88%' AND v NOT LIKE '%"points": 77%' AND v LIKE '%masquee%', v);
  PERFORM pg_temp.t_passe('l''admin cache les points a la classe', adm, format('UPDATE class_assessments SET show_points = false WHERE id = %L', ca), email);
  v := pg_temp.t_valeur(a, format('SELECT public.open_assessment(%L)::text', ca));
  PERFORM pg_temp.t_attendu('points caches : aucun point dans les donnees envoyees', v NOT LIKE '%"points"%' AND v LIKE '%"max_points": null%', v);

  -- 3. Enregistrement et remise.
  PERFORM pg_temp.t_refuse('Bob n''ecrit pas dans la copie d''Alice', b,
    format('SELECT public.save_assessment_copy(%L, ''{}'', false)', copie), 'not_found');
  PERFORM pg_temp.t_attendu('fichiers : Alice ecrit dans sa copie, pas Bob',
    pg_temp.t_valeur(a, format('SELECT public.can_use_copy_file(%L, true)', copie || '/x.png')) IN ('t', 'true')
    AND pg_temp.t_valeur(b, format('SELECT public.can_use_copy_file(%L, true)', copie || '/x.png')) IN ('f', 'false')
    AND pg_temp.t_valeur(b, format('SELECT public.can_use_copy_file(%L, false)', copie || '/x.png')) IN ('f', 'false'), NULL);
  PERFORM pg_temp.t_passe('Alice depose une capture dans sa copie', a,
    format('INSERT INTO storage.objects (bucket_id, name) VALUES (''copies'', %L)', copie || '/q/x.png'));
  PERFORM pg_temp.t_refuse('Bob ne depose rien dans la copie d''Alice', b,
    format('INSERT INTO storage.objects (bucket_id, name) VALUES (''copies'', %L)', copie || '/q/y.png'), 'row-level security');
  PERFORM pg_temp.t_attendu('la capture est lisible par Alice et l''admin, pas par Bob',
    pg_temp.t_vues(a, 'storage.objects WHERE bucket_id = ''copies''') = '1'
    AND pg_temp.t_vues(adm, 'storage.objects WHERE bucket_id = ''copies''', email) >= '1'
    AND pg_temp.t_vues(b, 'storage.objects WHERE bucket_id = ''copies''') = '0', NULL);
  PERFORM pg_temp.t_passe('Alice rend sa copie', a,
    format('SELECT public.save_assessment_copy(%L, ''{"values":{"q1":2}}'', true)', copie));
  PERFORM pg_temp.t_refuse('plus de modification apres la remise', a,
    format('SELECT public.save_assessment_copy(%L, ''{}'', false)', copie), 'already_submitted');
  v := pg_temp.t_valeur(a, format('SELECT public.can_use_copy_file(%L, true)', copie || '/x.png'));
  PERFORM pg_temp.t_attendu('plus de fichier apres la remise', v IN ('f', 'false'), v);

  -- 4. Retour de la copie.
  PERFORM pg_temp.t_passe('l''admin rend la copie corrigee', adm,
    format('UPDATE assessment_copies SET returned_at = now() WHERE id = %L', copie), email);
  v := pg_temp.t_valeur(a, format('SELECT public.open_assessment(%L)::text', ca));
  PERFORM pg_temp.t_attendu('Alice voit note, points et commentaire apres le retour', v LIKE '%secret prof%' AND v LIKE '%score%' AND v LIKE '%"points": 88%', v);

  -- 5. Temps ecoule : nouvelles reponses refusees, remise de l'existant possible.
  PERFORM pg_temp.t_forcer(format('UPDATE assessment_copies SET submitted_at = NULL, started_at = now() - interval ''3 hours'' WHERE id = %L', copie));
  PERFORM pg_temp.t_refuse('temps ecoule : enregistrement refuse', a,
    format('SELECT public.save_assessment_copy(%L, ''{"values":{"q1":9}}'', false)', copie), 'time_over');
  PERFORM pg_temp.t_passe('temps ecoule : remise acceptee', a,
    format('SELECT public.save_assessment_copy(%L, ''{"values":{"q1":9}}'', true)', copie));
  PERFORM pg_temp.t_attendu('... sans prendre les reponses tardives',
    (SELECT answers -> 'values' ->> 'q1' FROM assessment_copies WHERE id = copie) = '2', NULL);
  v := pg_temp.t_anon(format('SELECT public.open_assessment(%L)::text', ca));
  PERFORM pg_temp.t_attendu('un visiteur non connecte n''ouvre rien', v ILIKE 'ERREUR%', v);
END $$;
