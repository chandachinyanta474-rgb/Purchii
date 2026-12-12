create table public.vehicle_enquiries (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  store_id uuid not null references public.stores(id) on delete cascade,
  buyer_id uuid references public.profiles(id) on delete set null,
  buyer_name text not null,
  buyer_email text,
  buyer_phone text not null,
  message text not null,
  preferred_viewing_at timestamptz,
  status text not null default 'new' check (status in ('new','contacted','appointment_scheduled','closed')),
  seller_response text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint vehicle_enquiry_name_length check (length(trim(buyer_name)) between 2 and 120),
  constraint vehicle_enquiry_phone_length check (length(trim(buyer_phone)) between 7 and 40),
  constraint vehicle_enquiry_message_length check (length(trim(message)) between 10 and 3000)
);
create index vehicle_enquiries_store_status_idx on public.vehicle_enquiries(store_id,status,created_at desc);
create index vehicle_enquiries_buyer_idx on public.vehicle_enquiries(buyer_id,created_at desc);
alter table public.vehicle_enquiries enable row level security;
create policy "Buyers and sellers view their vehicle enquiries"
on public.vehicle_enquiries for select to authenticated
using (
  buyer_id = (select auth.uid())
  or exists (select 1 from public.stores s where s.id = store_id and s.owner_id = (select auth.uid()))
  or public.is_marketplace_admin()
);
create policy "Guests and buyers submit enquiries for live vehicles"
on public.vehicle_enquiries for insert to anon,authenticated
with check (
  buyer_id is not distinct from (select auth.uid())
  and exists (
    select 1 from public.products p
    join public.stores s on s.id = p.store_id
    join public.vehicle_details v on v.product_id = p.id
    where p.id = product_id and s.id = store_id
      and p.status = 'published' and s.status = 'active'
  )
);
grant select,insert on public.vehicle_enquiries to authenticated;
grant insert on public.vehicle_enquiries to anon;

create or replace function public.update_vehicle_enquiry(
  p_enquiry_id uuid,p_status text,p_preferred_viewing_at timestamptz default null,p_seller_response text default null
)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_enquiry public.vehicle_enquiries%rowtype;
begin
  if auth.uid() is null then raise exception 'Sign in before updating an enquiry'; end if;
  if p_status not in ('contacted','appointment_scheduled','closed') then raise exception 'Invalid enquiry status'; end if;
  select * into v_enquiry from public.vehicle_enquiries where id = p_enquiry_id for update;
  if not found then raise exception 'Vehicle enquiry not found'; end if;
  if not public.is_marketplace_admin()
     and not exists (select 1 from public.stores s where s.id = v_enquiry.store_id and s.owner_id = auth.uid()) then
    raise exception 'You cannot update another seller''s enquiry';
  end if;
  if p_status = 'appointment_scheduled' and p_preferred_viewing_at is null then
    raise exception 'A viewing appointment time is required';
  end if;
  update public.vehicle_enquiries
  set status = p_status,preferred_viewing_at = coalesce(p_preferred_viewing_at,preferred_viewing_at),
      seller_response = nullif(trim(coalesce(p_seller_response,'')),''),updated_at = now()
  where id = p_enquiry_id;
end;
$$;
revoke all on function public.update_vehicle_enquiry(uuid,text,timestamptz,text) from public,anon;
grant execute on function public.update_vehicle_enquiry(uuid,text,timestamptz,text) to authenticated;
