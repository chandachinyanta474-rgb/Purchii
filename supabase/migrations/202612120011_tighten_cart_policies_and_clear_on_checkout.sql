-- Ensure the cart table exists before policies and checkout are installed.
create table if not exists public.cart_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  quantity integer not null check (quantity between 1 and 99),
  selected_variations jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, product_id, selected_variations)
);
create index if not exists cart_items_user_updated_idx on public.cart_items(user_id,updated_at desc);
alter table public.cart_items enable row level security;
grant select,insert,update,delete on public.cart_items to authenticated;

drop policy if exists "Customers manage their own cart items" on public.cart_items;
create policy "Customers read their own cart" on public.cart_items for select to authenticated
using (user_id = (select auth.uid()));
create policy "Customers add available non-vehicle products" on public.cart_items for insert to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.products p join public.stores s on s.id = p.store_id
    where p.id = product_id and p.status = 'published' and p.quantity_available > 0 and s.status = 'active'
      and p.category not in ('Cars & Vehicles','Cars','SUVs')
      and not exists (select 1 from public.vehicle_details vd where vd.product_id = p.id)
  )
);
create policy "Customers update their own cart" on public.cart_items for update to authenticated
using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.products p join public.stores s on s.id = p.store_id
    where p.id = product_id and p.status = 'published' and p.quantity_available > 0 and s.status = 'active'
      and p.category not in ('Cars & Vehicles','Cars','SUVs')
      and not exists (select 1 from public.vehicle_details vd where vd.product_id = p.id)
  )
);
create policy "Customers remove their own cart" on public.cart_items for delete to authenticated
using (user_id = (select auth.uid()));

create or replace function public.place_order(
  p_items jsonb,
  p_delivery_address jsonb,
  p_buyer_note text default null
)
returns table (order_id uuid, order_number text, total_zmw numeric)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_buyer_id uuid := auth.uid();
  v_order_id uuid;
  v_order_number text;
  v_subtotal numeric(14,2) := 0;
  v_item record;
  v_product public.products%rowtype;
begin
  if v_buyer_id is null then
    raise exception 'Sign in before placing an order';
  end if;

  if p_items is null or jsonb_typeof(p_items) <> 'array' then
    raise exception 'Order items must be provided as a JSON array';
  end if;
  if jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 30 then
    raise exception 'An order must contain between 1 and 30 product lines';
  end if;

  if p_delivery_address is null or jsonb_typeof(p_delivery_address) <> 'object' then
    raise exception 'A delivery address object is required';
  end if;
  if coalesce(trim(p_delivery_address->>'recipient_name'), '') = ''
     or coalesce(trim(p_delivery_address->>'phone'), '') = ''
     or coalesce(trim(p_delivery_address->>'address_line'), '') = ''
     or coalesce(trim(p_delivery_address->>'town'), '') = ''
     or coalesce(trim(p_delivery_address->>'province'), '') = '' then
    raise exception 'A complete delivery address is required';
  end if;

  if exists (
    select 1
    from jsonb_to_recordset(p_items) as x(product_id uuid, quantity integer, selected_variations jsonb)
    where x.product_id is null or x.quantity is null or x.quantity < 1 or x.quantity > 100
       or (x.selected_variations is not null and jsonb_typeof(x.selected_variations) <> 'object')
  ) then
    raise exception 'Each product quantity must be between 1 and 100';
  end if;

  if exists (
    select 1
    from jsonb_to_recordset(p_items) as x(product_id uuid, selected_variations jsonb)
    join public.products p on p.id = x.product_id
    cross join lateral jsonb_array_elements(coalesce(p.attributes->'variations', '[]'::jsonb)) v
    where coalesce(x.selected_variations, '{}'::jsonb) ->> (v->>'label') is null
  ) then
    raise exception 'Choose all required product options before checkout';
  end if;

  if exists (
    select 1
    from jsonb_to_recordset(p_items) as x(product_id uuid, selected_variations jsonb)
    join public.products p on p.id = x.product_id
    cross join lateral jsonb_each_text(coalesce(x.selected_variations, '{}'::jsonb)) chosen
    where not exists (
      select 1
      from jsonb_array_elements(coalesce(p.attributes->'variations', '[]'::jsonb)) v
      where v->>'label' = chosen.key
        and exists (
          select 1
          from jsonb_array_elements_text(coalesce(v->'options', '[]'::jsonb)) opt
          where opt = chosen.value
        )
    )
  ) then
    raise exception 'A selected product option is no longer available';
  end if;

  -- Aggregate duplicate product IDs so a cart cannot bypass stock checks by
  -- repeating the same product on multiple JSON lines.
  for v_item in
    select x.product_id, sum(x.quantity)::integer as quantity
    from jsonb_to_recordset(p_items) as x(product_id uuid, quantity integer)
    group by x.product_id
    order by x.product_id
  loop
    if v_item.product_id is null or v_item.quantity is null or v_item.quantity < 1 then
      raise exception 'Every order line requires a valid product and positive quantity';
    end if;

    select p.* into v_product
    from public.products p
    join public.stores s on s.id = p.store_id
    where p.id = v_item.product_id
      and p.status = 'published'
      and s.status = 'active'
      and p.category not in ('Cars & Vehicles','Cars','SUVs')
      and not exists (select 1 from public.vehicle_details vd where vd.product_id = p.id)
    for update of p;

    if not found then
      raise exception 'A product is no longer available';
    end if;
    if v_product.quantity_available < v_item.quantity then
      raise exception 'Insufficient stock for %', v_product.title;
    end if;

    v_subtotal := v_subtotal + (v_product.price_zmw * v_item.quantity);
  end loop;

  v_order_id := gen_random_uuid();
  v_order_number := 'PUR-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));

  insert into public.orders (
    id, order_number, buyer_id, status, subtotal_zmw, delivery_fee_zmw,
    total_zmw, payment_method, payment_status, delivery_address, buyer_note
  ) values (
    v_order_id, v_order_number, v_buyer_id, 'placed', v_subtotal, 0,
    v_subtotal, 'cash_on_delivery', 'pending', p_delivery_address,
    nullif(trim(coalesce(p_buyer_note, '')), '')
  );

  for v_item in
    select x.product_id, coalesce(x.selected_variations, '{}'::jsonb) as selected_variations, sum(x.quantity)::integer as quantity
    from jsonb_to_recordset(p_items) as x(product_id uuid, quantity integer, selected_variations jsonb)
    group by x.product_id, coalesce(x.selected_variations, '{}'::jsonb)
    order by x.product_id, coalesce(x.selected_variations, '{}'::jsonb)::text
  loop
    select p.* into v_product
    from public.products p
    join public.stores s on s.id = p.store_id
    where p.id = v_item.product_id
      and p.status = 'published'
      and s.status = 'active'
      and p.category not in ('Cars & Vehicles','Cars','SUVs')
      and not exists (select 1 from public.vehicle_details vd where vd.product_id = p.id)
    for update of p;

    insert into public.order_items (
      order_id, product_id, store_id, product_title, unit_price_zmw, quantity, selected_variations
    ) values (
      v_order_id, v_product.id, v_product.store_id, v_product.title,
      v_product.price_zmw, v_item.quantity, coalesce(v_item.selected_variations, '{}'::jsonb)
    );

    insert into public.order_sellers (order_id, store_id)
    values (v_order_id, v_product.store_id)
    on conflict do nothing;

    update public.products
    set quantity_available = quantity_available - v_item.quantity
    where id = v_product.id;
  end loop;

  delete from public.cart_items ci where ci.user_id = v_buyer_id and ci.product_id in (select x.product_id from jsonb_to_recordset(p_items) as x(product_id uuid));

  return query select v_order_id, v_order_number, v_subtotal;
end;
$$;

-- This privileged function is callable only by authenticated buyers. It validates
-- auth.uid() internally and never accepts client-supplied prices or seller IDs.

revoke all on function public.place_order(jsonb,jsonb,text) from public, anon;
grant execute on function public.place_order(jsonb,jsonb,text) to authenticated;
