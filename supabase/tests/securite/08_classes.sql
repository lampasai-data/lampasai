-- Classes (65) : seul l'admin cree et suit les classes ; un membre rejoint par le code
-- (fonction join_class), lit sa classe et recoit les acces de la classe, sans rien d'autre.
DO $$
DECLARE
  a uuid := pg_temp.t_membre('Alice');
  b uuid := pg_temp.t_membre('Bob');
  adm uuid := pg_temp.t_membre('Admin');
  email text := pg_temp.t_admin_email();
  cert uuid; cls uuid; v text;
BEGIN
  SELECT id INTO cert FROM certifications ORDER BY slug LIMIT 1;

  -- 1. Creation : refusee a un membre, ouverte a l'admin.
  PERFORM pg_temp.t_refuse('un membre ne cree pas de classe', a,
    'INSERT INTO classes (name, join_code) VALUES (''Pirate'', ''PIRATE01'')', 'row-level security');
  PERFORM pg_temp.t_passe('l''admin cree une classe', adm,
    format('INSERT INTO classes (name, join_code, course_slugs, certification_ids) VALUES (''M1 test'', ''TESTJOIN1'', ARRAY[''git''], ARRAY[%L]::uuid[])', cert), email);
  PERFORM pg_temp.t_passe('l''admin cree une classe archivee', adm,
    'INSERT INTO classes (name, join_code, archived) VALUES (''Ancienne'', ''TESTOLD01'', true)', email);

  -- 2. Rejoindre : par le code seulement.
  PERFORM pg_temp.t_attendu('avant d''avoir rejoint, Alice ne voit aucune classe', pg_temp.t_vues(a, 'classes') = '0', pg_temp.t_vues(a, 'classes'));
  v := pg_temp.t_valeur(a, 'SELECT count(*) FROM public.join_class(''testjoin1'')');
  PERFORM pg_temp.t_attendu('Alice rejoint avec le code (majuscules indifferentes)', v = '1', v);
  v := pg_temp.t_valeur(a, 'SELECT count(*) FROM public.join_class(''TESTJOIN1'')');
  PERFORM pg_temp.t_attendu('rejoindre deux fois ne cree pas de doublon', pg_temp.t_vues(a, 'class_members') = '1', pg_temp.t_vues(a, 'class_members'));
  PERFORM pg_temp.t_attendu('Alice voit sa classe', pg_temp.t_vues(a, 'classes') = '1', pg_temp.t_vues(a, 'classes'));
  PERFORM pg_temp.t_attendu('la classe ouvre sa certification a Alice (une seule fois)',
    pg_temp.t_vues(a, format('certification_purchases WHERE certification_id = %L', cert)) = '1',
    pg_temp.t_vues(a, format('certification_purchases WHERE certification_id = %L', cert)));
  v := pg_temp.t_valeur(b, 'SELECT count(*) FROM public.join_class(''TESTOLD01'')');
  PERFORM pg_temp.t_attendu('une classe archivee ne se rejoint pas', v = '0', v);
  v := pg_temp.t_valeur(b, 'SELECT count(*) FROM public.join_class(''NOPE0000'')');
  PERFORM pg_temp.t_attendu('un code inconnu ne donne rien', v = '0', v);
  PERFORM pg_temp.t_attendu('Bob ne voit ni la classe ni ses membres',
    pg_temp.t_vues(b, 'classes') = '0' AND pg_temp.t_vues(b, 'class_members') = '0', NULL);

  -- 3. Pas d'ecriture directe pour un membre.
  SELECT id INTO cls FROM classes WHERE join_code = 'TESTJOIN1';
  PERFORM pg_temp.t_refuse('Bob ne s''inscrit pas sans le code (insertion directe)', b,
    format('INSERT INTO class_members (class_id, user_id) VALUES (%L, %L)', cls, b), 'row-level security');
  v := pg_temp.t_touchees(a, 'UPDATE classes SET archived = true');
  PERFORM pg_temp.t_attendu('Alice ne modifie pas sa classe', v = '0', v);
  v := pg_temp.t_touchees(a, format('DELETE FROM class_members WHERE user_id = %L', a));
  PERFORM pg_temp.t_attendu('Alice ne supprime pas son inscription elle-meme', v = '0', v);

  -- 4. Fonctions : fn_class_grant fermee au site, la mise a jour des acces reservee a l'admin.
  PERFORM pg_temp.t_refuse('fn_class_grant fermee aux membres', a,
    format('SELECT public.fn_class_grant(gen_random_uuid(), %L)', a), 'permission denied');
  PERFORM pg_temp.t_refuse('un membre ne relance pas les acces d''une classe', a,
    'SELECT public.admin_class_refresh_access(gen_random_uuid())', 'forbidden');
  PERFORM pg_temp.t_passe('l''admin relance les acces d''une classe', adm,
    'SELECT public.admin_class_refresh_access(gen_random_uuid())', email);
  v := pg_temp.t_anon('SELECT count(*) FROM public.join_class(''TESTJOIN1'')');
  PERFORM pg_temp.t_attendu('un visiteur non connecte ne rejoint pas', v ILIKE 'ERREUR%', v);

  -- 5. Suivi : l'admin lit les membres et leur progression.
  PERFORM pg_temp.t_forcer(format('INSERT INTO course_progress (user_id, course_slug, seen) VALUES (%L, ''git'', ARRAY[''intro''])', a));
  PERFORM pg_temp.t_attendu('l''admin voit les membres de la classe', pg_temp.t_vues(adm, 'class_members', email) >= '1', pg_temp.t_vues(adm, 'class_members', email));
  PERFORM pg_temp.t_attendu('l''admin lit la progression d''Alice',
    pg_temp.t_vues(adm, format('course_progress WHERE user_id = %L', a), email) = '1', NULL);
END $$;
