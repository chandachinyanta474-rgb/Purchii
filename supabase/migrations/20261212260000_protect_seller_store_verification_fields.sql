create or replace function public.prevent_seller_store_verification_changes()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.owner_id = auth.uid() and not public.is_marketplace_admin() then
    if new.owner_id is distinct from old.owner_id
       or new.status is distinct from old.status
       or new.verified_at is distinct from old.verified_at
       or new.seller_type is distinct from old.seller_type
       or new.id is distinct from old.id
       or new.created_at is distinct from old.created_at then
      raise exception 'Store ownership and verification fields can only be changed by PURCHII administrators';
    end if;
  end if;
  return new;
end;
$$;

revoke all on function public.prevent_seller_store_verification_changes() from public, anon, authenticated;
drop trigger if exists protect_seller_store_verification_fields on public.stores;
create trigger protect_seller_store_verification_fields
before update on public.stores
for each row execute function public.prevent_seller_store_verification_changes();
