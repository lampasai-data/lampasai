-- When an account is deleted, the e-mail kept with its voucher uses goes too.
--
-- The row itself stays (user_id becomes null, see 059), so the voucher keeps
-- counting that use. A trigger rather than a change in the functions: it
-- covers every way of deleting an account (profile page, admin, dashboard).
--
-- Safe for existing users: accounts, accesses and voucher counts are untouched.
create or replace function public.forget_voucher_email()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.redeemed_by_email := null;
  return new;
end;
$$;

revoke all on function public.forget_voucher_email() from public, anon, authenticated;

drop trigger if exists forget_voucher_email on public.exam_voucher_redemptions;
create trigger forget_voucher_email
  before update of user_id on public.exam_voucher_redemptions
  for each row
  when (new.user_id is null)
  execute function public.forget_voucher_email();

-- Accounts already deleted.
update public.exam_voucher_redemptions
set redeemed_by_email = null
where user_id is null and redeemed_by_email is not null;
