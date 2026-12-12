-- Preserve guest vehicle enquiries through a strict RLS insert policy.
-- Do not expose a SECURITY DEFINER guest insert endpoint; the browser writes through RLS.
alter table public.vehicle_enquiries add column if not exists seller_response text;
drop policy if exists "Buyers and assigned sellers view vehicle enquiries" on public.vehicle_enquiries;
drop policy if exists "Guests and buyers submit enquiries for live vehicles" on public.vehicle_enquiries;
create policy "Guests and buyers submit enquiries for live vehicles"
on public.vehicle_enquiries for insert to anon,authenticated
with check (
  vehicle_enquiries.buyer_id is not distinct from (select auth.uid())
  and exists (
    select 1 from public.products p
    join public.stores s on s.id=p.store_id
    join public.vehicle_details v on v.product_id=p.id
    where p.id=vehicle_enquiries.product_id
      and p.store_id=vehicle_enquiries.store_id
      and p.category='Cars & Vehicles' and p.status='published'
      and p.quantity_available > 0 and s.status='active'
  )
);
grant insert on table public.vehicle_enquiries to anon,authenticated;
grant select on table public.vehicle_enquiries to authenticated;
drop function if exists public.create_vehicle_enquiry(uuid,text,text,text,text,timestamptz);

create or replace function public.update_vehicle_enquiry(
  p_enquiry_id uuid,
  p_status text,
  p_preferred_viewing_at timestamptz default null,
  p_seller_response text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_enquiry public.vehicle_enquiries%rowtype;
begin
  if auth.uid() is null then raise exception 'Sign in before updating an enquiry'; end if;
  if p_status not in ('contacted','appointment_scheduled','closed') then
    raise exception 'Invalid enquiry status';
  end if;
  select * into v_enquiry from public.vehicle_enquiries where id=p_enquiry_id for update;
  if not found then raise exception 'Vehicle enquiry not found'; end if;
  if not public.is_marketplace_admin()
     and not exists (select 1 from public.stores s where s.id=v_enquiry.store_id and s.owner_id=auth.uid() and s.status='active') then
    raise exception 'You cannot update another seller''s enquiry';
  end if;
  if p_status='appointment_scheduled' and p_preferred_viewing_at is null then
    raise exception 'A viewing appointment time is required';
  end if;
  update public.vehicle_enquiries
  set status=p_status,
      preferred_viewing_at=coalesce(p_preferred_viewing_at,preferred_viewing_at),
      seller_response=coalesce(nullif(trim(coalesce(p_seller_response,'')),''),seller_response),
      updated_at=now()
  where id=p_enquiry_id;
end;
$$;
revoke all on function public.update_vehicle_enquiry(uuid,text,timestamptz,text) from public,anon;
grant execute on function public.update_vehicle_enquiry(uuid,text,timestamptz,text) to authenticated;
drop function if exists public.update_vehicle_enquiry_status(uuid,text);
