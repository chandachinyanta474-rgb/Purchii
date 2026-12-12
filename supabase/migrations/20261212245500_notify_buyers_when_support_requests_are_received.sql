create or replace function public.notify_buyer_of_support_request()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.user_id is not null then
    insert into public.notifications(recipient_id,title,body,notification_type,target_path)
    values(
      new.user_id,
      'Support request received',
      'PURCHII has received your request: ' || left(new.subject,160) || '. You can follow its status in support history.',
      'support',
      '/support'
    );
  end if;
  return new;
end;
$$;

revoke all on function public.notify_buyer_of_support_request() from public, anon, authenticated;
drop trigger if exists notify_buyer_support_request_insert on public.support_requests;
create trigger notify_buyer_support_request_insert
after insert on public.support_requests
for each row execute function public.notify_buyer_of_support_request();
