-- Vehicle enquiries are real leads, not local support-form notes.
-- Buyers submit through a validated RPC; the assigned seller can read and update status only.
create table if not exists public.vehicle_enquiries (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  store_id uuid not null references public.stores(id) on delete cascade,
  buyer_id uuid not null references public.profiles(id) on delete cascade,
  buyer_name text not null,
  buyer_phone text not null,
  buyer_email text,
  message text not null,
  preferred_viewing_at timestamptz,
  status text not null default 'new' check (status in ('new','contacted','viewing_scheduled','closed','spam')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists vehicle_enquiries_store_status_created_idx
on public.vehicle_enquiries(store_id,status,created_at desc);
alter table public.vehicle_enquiries enable row level security;
create policy "Buyers and assigned sellers view vehicle enquiries"
on public.vehicle_enquiries for select to authenticated
using (
  buyer_id = (select auth.uid())
  or exists (select 1 from public.stores s where s.id=store_id and s.owner_id=(select auth.uid()))
  or public.is_marketplace_admin()
);
grant select on public.vehicle_enquiries to authenticated;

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
  if auth.uid() is null then raise exception 'Sign in before sending a vehicle enquiry'; end if;
  if length(trim(coalesce(p_buyer_name,''))) < 2
     or length(regexp_replace(coalesce(p_buyer_phone,''),'[^0-9]','','g')) < 10
     or length(trim(coalesce(p_message,''))) < 5 then
    raise exception 'Provide your name, a valid phone number and an enquiry message';
  end if;
  select p.store_id into v_store_id
  from public.products p
  join public.stores s on s.id=p.store_id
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

create or replace function public.update_vehicle_enquiry_status(
  p_enquiry_id uuid,
  p_status text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then raise exception 'Sign in before updating a vehicle enquiry'; end if;
  if p_status not in ('new','contacted','viewing_scheduled','closed','spam') then
    raise exception 'Invalid enquiry status';
  end if;
  if not public.is_marketplace_admin() and not exists (
    select 1 from public.vehicle_enquiries e
    join public.stores s on s.id=e.store_id
    where e.id=p_enquiry_id and s.owner_id=auth.uid() and s.status='active'
  ) then
    raise exception 'You can only update enquiries assigned to your store';
  end if;
  update public.vehicle_enquiries
  set status=p_status,updated_at=now()
  where id=p_enquiry_id;
  if not found then raise exception 'Vehicle enquiry not found'; end if;
end;
$$;

revoke all on function public.create_vehicle_enquiry(uuid,text,text,text,text,timestamptz) from public,anon;
grant execute on function public.create_vehicle_enquiry(uuid,text,text,text,text,timestamptz) to authenticated;
revoke all on function public.update_vehicle_enquiry_status(uuid,text) from public,anon;
grant execute on function public.update_vehicle_enquiry_status(uuid,text) to authenticated;

alter table public.vehicle_enquiries add column if not exists seller_response text;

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
begin
  if auth.uid() is null then raise exception 'Sign in before updating a vehicle enquiry'; end if;
  if p_status not in ('contacted','viewing_scheduled','closed','spam') then
    raise exception 'Invalid enquiry status';
  end if;
  if p_status='viewing_scheduled' and p_preferred_viewing_at is null then
    raise exception 'A viewing date and time are required';
  end if;
  if not public.is_marketplace_admin() and not exists (
    select 1 from public.vehicle_enquiries e
    join public.stores s on s.id=e.store_id
    where e.id=p_enquiry_id and s.owner_id=auth.uid() and s.status='active'
  ) then
    raise exception 'You can only update enquiries assigned to your store';
  end if;
  update public.vehicle_enquiries
  set status=p_status,
      preferred_viewing_at=coalesce(p_preferred_viewing_at,preferred_viewing_at),
      seller_response=coalesce(nullif(trim(p_seller_response),''),seller_response),
      updated_at=now()
  where id=p_enquiry_id;
  if not found then raise exception 'Vehicle enquiry not found'; end if;
end;
$$;
revoke all on function public.update_vehicle_enquiry(uuid,text,timestamptz,text) from public,anon;
grant execute on function public.update_vehicle_enquiry(uuid,text,timestamptz,text) to authenticated;
