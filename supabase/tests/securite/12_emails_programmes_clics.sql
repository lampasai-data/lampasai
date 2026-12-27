-- E-mails de l'admin (76) : envoi programme et compte des clics.
-- Le lien d'un e-mail porte un jeton au hasard : un visiteur peut seulement signaler SON clic,
-- jamais lire les jetons, et l'admin ne voit que des totaux.
DO $$
DECLARE
  m uuid := pg_temp.t_membre('Membre');
  adm uuid := pg_temp.t_membre('Admin');
  email text := pg_temp.t_admin_email();
  c uuid; j uuid := gen_random_uuid(); j2 uuid := gen_random_uuid(); v text;
BEGIN
  INSERT INTO admin_email_campaigns (type, subject, message, segment, status, scheduled_at)
  VALUES ('service', 'Test', 'Test', 'all', 'scheduled', now() + interval '1 day') RETURNING id INTO c;
  INSERT INTO email_link_tokens (token, campaign_id) VALUES (j, c), (j2, c);

  PERFORM pg_temp.t_attendu('visiteur : jetons illisibles', pg_temp.t_anon('SELECT count(*) FROM public.email_link_tokens') ILIKE '%denied%', NULL);
  PERFORM pg_temp.t_attendu('visiteur : clics illisibles', pg_temp.t_anon('SELECT count(*) FROM public.email_link_clicks') ILIKE '%denied%', NULL);
  PERFORM pg_temp.t_attendu('visiteur : totaux refuses', pg_temp.t_anon('SELECT count(*) FROM public.admin_email_clicks()') ILIKE '%denied%', NULL);
  PERFORM pg_temp.t_refuse('membre : jetons illisibles', m, 'SELECT * FROM public.email_link_tokens', 'permission denied');
  PERFORM pg_temp.t_refuse('membre : pas de faux clic en direct', m, format('INSERT INTO public.email_link_clicks (token, path) VALUES (%L, ''/x'')', j), 'permission denied');

  PERFORM pg_temp.t_anon(format('SELECT public.record_email_click(%L, ''/academy'')', gen_random_uuid()));
  PERFORM pg_temp.t_attendu('jeton inconnu ignore', NOT EXISTS (SELECT 1 FROM email_link_clicks k JOIN email_link_tokens t USING (token) WHERE t.campaign_id = c), NULL);
  PERFORM pg_temp.t_anon(format('SELECT public.record_email_click(%L, ''/academy'')', j));
  PERFORM pg_temp.t_anon(format('SELECT public.record_email_click(%L, ''/academy'')', j));
  PERFORM pg_temp.t_attendu('deux clics du meme lien comptent une fois', (SELECT count(*) FROM email_link_clicks WHERE token = j) = 1, NULL);
  FOR i IN 1..30 LOOP
    PERFORM pg_temp.t_anon(format('SELECT public.record_email_click(%L, ''/p%s'')', j, i));
  END LOOP;
  PERFORM pg_temp.t_attendu('un jeton enregistre 20 pages au plus', (SELECT count(*) FROM email_link_clicks WHERE token = j) = 20, NULL);
  v := pg_temp.t_valeur(adm, format('SELECT people FROM public.admin_email_clicks() WHERE campaign_id = %L', c), email);
  PERFORM pg_temp.t_attendu('admin : une seule personne comptee', v = '1', v);

  PERFORM pg_temp.t_attendu('membre : ne voit aucun e-mail programme', pg_temp.t_vues(m, 'public.admin_email_campaigns') = '0', NULL);
  PERFORM pg_temp.t_attendu('membre : n''en modifie aucun',
    pg_temp.t_touchees(m, 'UPDATE public.admin_email_campaigns SET scheduled_at = now()') = '0', NULL);
  PERFORM pg_temp.t_valeur(adm, format('UPDATE public.admin_email_campaigns SET trashed_at = now() WHERE id = %L RETURNING status', c), email);
  PERFORM pg_temp.t_attendu('un e-mail programme mis a la corbeille est annule', (SELECT status FROM admin_email_campaigns WHERE id = c) = 'cancelled', NULL);
END $$;
