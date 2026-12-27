-- An e-mail template can carry its button (text per language and link), so it
-- no longer has to be typed again at every sending.
alter table public.admin_email_templates
  add column if not exists cta_label text,
  add column if not exists cta_label_en text,
  add column if not exists cta_url text;
