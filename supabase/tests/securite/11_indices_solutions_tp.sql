-- Pratico-pratique (74) : l'admin masque indices et solutions exercice par exercice, pour
-- une classe ou pour tout le monde ; le serveur refuse alors de les envoyer a un membre, meme par un appel direct.
DO $$
DECLARE
  m uuid := pg_temp.t_membre('Membre');
  adm uuid := pg_temp.t_membre('Admin');
  email text := pg_temp.t_admin_email();
  autre uuid := pg_temp.t_membre('HorsClasse');
  classe uuid; v text;
  sol text := 'SELECT public.course_answer(''tp-git'', ''fr'', ''%s'', 0) IS NOT NULL';
  ind text := 'SELECT jsonb_path_exists(public.course_content(''tp-git'', ''fr''), ''$.exercises[%s].tasks[*].hint'')';
BEGIN
  DELETE FROM lab_locks;
  PERFORM pg_temp.t_attendu('visiteur refuse : etat des TP', pg_temp.t_anon('SELECT public.lab_locks_of(''tp-git'')') ILIKE '%denied%', NULL);
  PERFORM pg_temp.t_refuse('un membre ne lit pas la table en direct', m, 'SELECT * FROM public.lab_locks', 'permission denied');
  PERFORM pg_temp.t_refuse('un membre ne la modifie pas', m, 'DELETE FROM public.lab_locks', 'permission denied');
  PERFORM pg_temp.t_attendu('sans masque, solution et indice visibles', pg_temp.t_valeur(m, format(sol, 'g1')) = 'true' AND pg_temp.t_valeur(m, format(ind, 0)) = 'true', NULL);

  v := pg_temp.t_valeur(adm, 'SELECT public.admin_set_lab_lock(''tp-git'', ARRAY[0], ''solution'', true)', email);
  PERFORM pg_temp.t_attendu('l''admin masque les solutions de l''exercice 1', v LIKE '%"solution": true%', v);
  PERFORM pg_temp.t_attendu('membre : solution de l''exercice 1 refusee', pg_temp.t_valeur(m, format(sol, 'g1')) = 'false', NULL);
  PERFORM pg_temp.t_attendu('membre : solution de l''exercice 2 toujours la', pg_temp.t_valeur(m, format(sol, 'g4')) = 'true', NULL);
  PERFORM pg_temp.t_attendu('membre : indice de l''exercice 1 toujours la', pg_temp.t_valeur(m, format(ind, 0)) = 'true', NULL);
  PERFORM pg_temp.t_attendu('admin : solution toujours visible', pg_temp.t_valeur(adm, format(sol, 'g1'), email) = 'true', NULL);

  PERFORM pg_temp.t_valeur(adm, 'SELECT public.admin_set_lab_lock(''tp-git'', ARRAY[0], ''hint'', true)', email);
  PERFORM pg_temp.t_attendu('membre : indices de l''exercice 1 retires', pg_temp.t_valeur(m, format(ind, 0)) = 'false', NULL);
  PERFORM pg_temp.t_attendu('membre : indices de l''exercice 2 toujours la', pg_temp.t_valeur(m, format(ind, 1)) = 'true', NULL);
  PERFORM pg_temp.t_attendu('membre : le TP garde tous ses exercices et leurs taches',
    pg_temp.t_valeur(m, 'SELECT jsonb_path_query_array(public.course_content(''tp-git'', ''fr''), ''$.exercises[*].tasks[*].id'')::text')
      = (SELECT jsonb_path_query_array(content, '$.exercises[*].tasks[*].id')::text FROM course_content WHERE slug = 'tp-git' AND lang = 'fr'), NULL);
  PERFORM pg_temp.t_attendu('membre : quiz et formations inchanges', pg_temp.t_valeur(m, 'SELECT public.course_answer(''git'', ''fr'', ''quiz-pourquoi'', 0) ? ''answer''') = 'true', NULL);

  v := pg_temp.t_valeur(adm, 'SELECT public.admin_set_lab_lock(''tp-git'', ARRAY[99, -1], ''hint'', true)', email);
  PERFORM pg_temp.t_attendu('un exercice inexistant est ignore', v NOT LIKE '%99%', v);
  PERFORM pg_temp.t_valeur(adm, 'SELECT public.admin_set_lab_lock(''tp-git'', ARRAY[0], ''hint'', false)', email);
  PERFORM pg_temp.t_valeur(adm, 'SELECT public.admin_set_lab_lock(''tp-git'', ARRAY[0], ''solution'', false)', email);
  PERFORM pg_temp.t_attendu('tout est reaffiche', pg_temp.t_valeur(m, format(sol, 'g1')) = 'true' AND pg_temp.t_valeur(m, format(ind, 0)) = 'true'
    AND NOT EXISTS (SELECT 1 FROM lab_locks), NULL);

  -- Pour une seule classe.
  INSERT INTO classes (name, join_code) VALUES ('Classe test', 'TESTTP74') RETURNING id INTO classe;
  INSERT INTO class_members (class_id, user_id) VALUES (classe, m);
  PERFORM pg_temp.t_valeur(adm, format('SELECT public.admin_set_lab_lock(''tp-git'', ARRAY[0], ''solution'', true, %L)', classe), email);
  PERFORM pg_temp.t_valeur(adm, format('SELECT public.admin_set_lab_lock(''tp-git'', ARRAY[0], ''hint'', true, %L)', classe), email);
  PERFORM pg_temp.t_attendu('classe : son membre n''a ni solution ni indice', pg_temp.t_valeur(m, format(sol, 'g1')) = 'false' AND pg_temp.t_valeur(m, format(ind, 0)) = 'false', NULL);
  PERFORM pg_temp.t_attendu('classe : les autres comptes ne changent pas', pg_temp.t_valeur(autre, format(sol, 'g1')) = 'true' AND pg_temp.t_valeur(autre, format(ind, 0)) = 'true'
    AND pg_temp.t_valeur(autre, 'SELECT public.lab_locks_of(''tp-git'')') = '[]', NULL);
  PERFORM pg_temp.t_valeur(adm, 'SELECT public.admin_set_lab_lock(''tp-git'', ARRAY[0], ''solution'', true)', email);
  PERFORM pg_temp.t_valeur(adm, format('SELECT public.admin_set_lab_lock(''tp-git'', ARRAY[0], ''solution'', false, %L)', classe), email);
  PERFORM pg_temp.t_attendu('masque pour tous : vaut aussi pour la classe', pg_temp.t_valeur(m, format(sol, 'g1')) = 'false' AND pg_temp.t_valeur(autre, format(sol, 'g1')) = 'false', NULL);
  PERFORM pg_temp.t_valeur(adm, 'SELECT public.admin_set_lab_lock(''tp-git'', ARRAY[0], ''solution'', false)', email);
  UPDATE classes SET archived = true WHERE id = classe;
  PERFORM pg_temp.t_attendu('classe archivee : plus rien de masque', pg_temp.t_valeur(m, format(ind, 0)) = 'true', NULL);
  DELETE FROM classes WHERE id = classe;
  PERFORM pg_temp.t_attendu('classe supprimee : ses reglages partent avec', NOT EXISTS (SELECT 1 FROM lab_locks), NULL);
END $$;
