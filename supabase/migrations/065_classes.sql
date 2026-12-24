-- Classes: a teacher (the admin) groups learners, gives the group courses and
-- certification preps, and follows their progress. Learners join with a code
-- (shown as a QR code in class); joining opens the class's certification
-- preps the same way a voucher does (free access, source 'voucher', no PDF),
-- and never shortens an access a learner already has (a paid one included).

create table if not exists public.classes (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(btrim(name)) between 2 and 80),
  join_code text not null unique check (join_code ~ '^[A-Z0-9]{6,12}$'),
  course_slugs text[] not null default '{}' check (cardinality(course_slugs) <= 20),
  certification_ids uuid[] not null default '{}' check (cardinality(certification_ids) <= 20),
  -- End of the access the class gives to certification preps (90 days from joining when empty).
  access_until timestamptz,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.class_members (
  class_id uuid not null references public.classes (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (class_id, user_id)
);
create index if not exists class_members_user_idx on public.class_members (user_id);

alter table public.classes enable row level security;
alter table public.class_members enable row level security;
revoke all on public.classes, public.class_members from anon;

-- The admin manages classes; a member reads the classes they belong to.
drop policy if exists classes_admin_all on public.classes;
create policy classes_admin_all on public.classes
  for all to authenticated using (public.am_i_admin()) with check (public.am_i_admin());

drop policy if exists classes_member_read on public.classes;
create policy classes_member_read on public.classes
  for select to authenticated
  using (exists (select 1 from public.class_members m where m.class_id = classes.id and m.user_id = auth.uid()));

-- Memberships: the admin reads and removes them, a member reads their own.
-- Joining only goes through join_class() below.
drop policy if exists class_members_admin_read on public.class_members;
create policy class_members_admin_read on public.class_members
  for select to authenticated using (public.am_i_admin());

drop policy if exists class_members_admin_delete on public.class_members;
create policy class_members_admin_delete on public.class_members
  for delete to authenticated using (public.am_i_admin());

drop policy if exists class_members_own_read on public.class_members;
create policy class_members_own_read on public.class_members
  for select to authenticated using (user_id = auth.uid());

-- The admin follows learners' course progress (migration 064).
drop policy if exists course_progress_admin_read on public.course_progress;
create policy course_progress_admin_read on public.course_progress
  for select to authenticated using (public.am_i_admin());

-- Opens a class's certification preps to one member. Internal: called by
-- join_class() and admin_class_refresh_access() only.
create or replace function public.fn_class_grant(p_class_id uuid, p_user_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_class public.classes%rowtype;
  v_until timestamptz;
  v_cert uuid;
begin
  select * into v_class from public.classes where id = p_class_id;
  if not found then
    return;
  end if;
  v_until := coalesce(v_class.access_until, now() + interval '90 days');
  if v_until <= now() then
    return;
  end if;
  foreach v_cert in array v_class.certification_ids loop
    -- Nothing to add when an access at least as long is already there.
    if not exists (
      select 1 from public.certification_purchases p
       where p.user_id = p_user_id and p.certification_id = v_cert
         and p.status = 'paid' and p.expires_at >= v_until
    ) and exists (select 1 from public.certifications c where c.id = v_cert) then
      insert into public.certification_purchases
        (user_id, certification_id, source, amount_cents, status, pdf_allowed, expires_at)
      values (p_user_id, v_cert, 'voucher', 0, 'paid', false, v_until);
    end if;
  end loop;
end;
$$;
revoke all on function public.fn_class_grant(uuid, uuid) from public, anon, authenticated;

-- A signed-in learner joins a class with its code. Returns the class, or no
-- row when the code is unknown, the class archived or its access over.
create or replace function public.join_class(p_code text)
returns table (class_id uuid, name text, course_slugs text[], certification_ids uuid[], access_until timestamptz)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_class public.classes%rowtype;
begin
  if v_uid is null then
    raise exception 'not_authenticated';
  end if;
  select * into v_class from public.classes c
   where c.join_code = upper(btrim(coalesce(p_code, '')))
     and not c.archived
     and (c.access_until is null or c.access_until > now());
  if not found then
    return;
  end if;
  insert into public.class_members (class_id, user_id) values (v_class.id, v_uid)
    on conflict do nothing;
  perform public.fn_class_grant(v_class.id, v_uid);
  return query select v_class.id, v_class.name, v_class.course_slugs, v_class.certification_ids, v_class.access_until;
end;
$$;
revoke all on function public.join_class(text) from public, anon;
grant execute on function public.join_class(text) to authenticated;

-- After the admin adds a certification to a class, opens it to the members
-- already in it. Returns how many members were processed.
create or replace function public.admin_class_refresh_access(p_class_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user uuid;
  v_count integer := 0;
begin
  if not public.am_i_admin() then
    raise exception 'forbidden';
  end if;
  for v_user in select m.user_id from public.class_members m where m.class_id = p_class_id loop
    perform public.fn_class_grant(p_class_id, v_user);
    v_count := v_count + 1;
  end loop;
  return v_count;
end;
$$;
revoke all on function public.admin_class_refresh_access(uuid) from public, anon;
grant execute on function public.admin_class_refresh_access(uuid) to authenticated;
