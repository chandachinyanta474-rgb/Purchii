drop policy if exists "Buyers review delivered purchases" on public.reviews;
create policy "Buyers submit verified reviews for moderation"
on public.reviews for insert to authenticated
with check (
  buyer_id = (select auth.uid())
  and status = 'pending_review'
  and exists (
    select 1 from public.orders o
    join public.order_items oi on oi.order_id = o.id
    where o.buyer_id = (select auth.uid())
      and o.status = 'delivered'
      and oi.id = reviews.order_item_id
      and oi.product_id = reviews.product_id
  )
);
create unique index if not exists reviews_one_per_order_item
on public.reviews (buyer_id, order_item_id)
where order_item_id is not null;

create or replace function public.review_customer_review(p_review_id uuid,p_decision text)
returns void language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null or not public.is_marketplace_admin() then raise exception 'Administrator access is required'; end if;
  if p_decision not in ('publish','reject') then raise exception 'Decision must be publish or reject'; end if;
  update public.reviews set status = case when p_decision = 'publish' then 'published' else 'rejected' end
  where id = p_review_id and status = 'pending_review';
  if not found then raise exception 'Review not found or no longer awaiting moderation'; end if;
end;
$$;
revoke all on function public.review_customer_review(uuid,text) from public, anon;
grant execute on function public.review_customer_review(uuid,text) to authenticated;
