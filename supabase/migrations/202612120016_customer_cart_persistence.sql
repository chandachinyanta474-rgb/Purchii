-- Signed-in customers can keep their carts across devices.
-- Guests continue using a browser-local cart until they sign in.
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
create policy "Customers manage their own cart items"
on public.cart_items for all to authenticated
using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid())
  and exists (
    select 1 from public.products p
    where p.id = product_id and p.status = 'published'
      and p.quantity_available > 0
  )
);
grant select,insert,update,delete on public.cart_items to authenticated;
