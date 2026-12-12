-- Use validated RPCs for vehicle leads. Guest enquiries are allowed, but clients cannot insert directly.
-- Existing migration 012 owns the vehicle_enquiries table and buyer/seller SELECT policy.
alter table public.vehicle_enquiries add column if not exists seller_response text;
drop policy if exists "Buyers and assigned sellers view vehicle enquiries" on public.vehicle_enquiries;
drop policy if exists "Guests and buyers submit enquiries for live vehicles" on public.vehicle_enquiries;
revoke insert on table public.vehicle_enquiries from anon,authenticated;
grant select on table public.vehicle_enquiries to authenticated;

create or replace function public.create_vehicle_enquiry(
  p_product_id uuid,
  p_buyer_name text,
  p_buyer_phone text,
  p_buyer_email text,
  p_message text,
  p_preferred_viewing_at timestamptz default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_store_id uuid;
  v_enquiry_id uuid;
begin
  if length(trim(coalesce(p_buyer_name,''))) not between 2 and 120
     or length(trim(coalesce(p_buyer_phone,''))) not between 7 and 40
     or length(trim(coalesce(p_message,''))) not between 10 and 3000 then
    raise exception 'Provide your name, a valid phone number and an enquiry message';
  end if;
  if nullif(trim(coalesce(p_buyer_email,'')),'') is not null
     and (length(trim(p_buyer_email)) > 254 or p_buyer_email !~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}$') then
    raise exception 'Provide a valid email address or leave it blank';
  end if;
  select p.store_id into v_store_id
  from public.products p
  join public.stores s on s.id=p.store_id
  join public.vehicle_details v on v.product_id=p.id
  where p.id=p_product_id and p.category='Cars & Vehicles'
    and p.status='published' and p.quantity_available > 0 and s.status='active';
  if not found then raise exception 'This vehicle listing is not available'; end if;
  insert into public.vehicle_enquiries(
    product_id,store_id,buyer_id,buyer_name,buyer_phone,buyer_email,message,preferred_viewing_at
  ) values (
    p_product_id,v_store_id,auth.uid(),trim(p_buyer_name),trim(p_buyer_phone),
    nullif(trim(coalesce(p_buyer_email,'')),''),trim(p_message),p_preferred_viewing_at
  ) returning id into v_enquiry_id;
  return v_enquiry_id;
end;
$$;
revoke all on function public.create_vehicle_enquiry(uuid,text,text,text,text,timestamptz) from public,anon;
grant execute on function public.create_vehicle_enquiry(uuid,text,text,text,text,timestamptz) to anon,authenticated;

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
