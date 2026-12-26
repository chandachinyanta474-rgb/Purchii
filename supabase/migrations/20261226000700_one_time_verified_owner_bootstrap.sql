-- One-time Purchii owner bootstrap. Only the verified, pre-approved owner email can claim
-- the first admin slot; the function becomes unusable once an admin exists.
create or replace function public.bootstrap_purchii_owner()
returns boolean
language plpgsql
security definer
set search_path = public, auth, pg_temp
as $$
declare
  current_user_id uuid := auth.uid();
  current_email text;
  confirmed_at timestamptz;
begin
  if current_user_id is null then
    raise exception 'Authentication required' using errcode = '42501';
  end if;

  select lower(email), email_confirmed_at
    into current_email, confirmed_at
    from auth.users
    where id = current_user_id;

  if current_email is distinct from 'ambrosechanda474@gmail.com' or confirmed_at is null then
    raise exception 'Only the verified designated Purchii owner can claim initial access'
      using errcode = '42501';
  end if;

  if exists (select 1 from public.store_admins) then
    if exists (select 1 from public.store_admins where user_id = current_user_id) then
      return true;
    end if;
    raise exception 'Initial owner setup has already been completed'
      using errcode = '42501';
  end if;

  insert into public.store_admins(user_id) values (current_user_id)
  on conflict (user_id) do nothing;

  return exists (select 1 from public.store_admins where user_id = current_user_id);
end;
$$;

revoke all on function public.bootstrap_purchii_owner() from public, anon;
grant execute on function public.bootstrap_purchii_owner() to authenticated;
