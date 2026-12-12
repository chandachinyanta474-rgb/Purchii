create or replace function public.notify_buyer_of_review_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_product_title text;
begin
  if new.status is not distinct from old.status or new.buyer_id is null then
    return new;
  end if;

  select title into v_product_title
  from public.products
  where id = new.product_id;

  insert into public.notifications(recipient_id,title,body,notification_type,target_path)
  values(
    new.buyer_id,
    'Your review was moderated',
    'Your review for ' || coalesce(v_product_title,'this product') || ' is now ' || replace(new.status,'_',' ') || '.',
    'review',
    '/account/reviews'
  );
  return new;
end;
$$;

revoke all on function public.notify_buyer_of_review_status() from public, anon, authenticated;
drop trigger if exists notify_buyer_review_status on public.reviews;
create trigger notify_buyer_review_status
after update of status on public.reviews
for each row execute function public.notify_buyer_of_review_status();
