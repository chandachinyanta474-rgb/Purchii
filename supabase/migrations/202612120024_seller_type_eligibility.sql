-- Distinguish private individuals, registered businesses and dealerships.
alter table public.seller_applications
  add column if not exists seller_type text not null default 'individual'
  check (seller_type in ('individual','business','dealership'));
alter table public.stores
  add column if not exists seller_type text not null default 'individual'
  check (seller_type in ('individual','business','dealership'));

create or replace function public.approve_seller_application(
  p_application_id uuid,
  p_store_slug text
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_application public.seller_applications%rowtype;
  v_store_id uuid;
begin
  if auth.uid() is null or not public.is_marketplace_admin() then
    raise exception 'Administrator access is required';
  end if;
  if p_store_slug is null or length(p_store_slug) > 80
     or p_store_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then
    raise exception 'Provide a valid store URL slug';
  end if;
  select * into v_application from public.seller_applications
  where id=p_application_id for update;
  if not found then raise exception 'Seller application not found'; end if;
  if v_application.document_status <> 'submitted' then
    raise exception 'Seller application must be submitted before approval';
  end if;
  if not exists (
    select 1 from public.seller_application_documents d
    where d.application_id=v_application.id and d.user_id=v_application.user_id
      and d.document_type='nrc' and d.review_status='approved'
  ) or not exists (
    select 1 from public.seller_application_documents d
    where d.application_id=v_application.id and d.user_id=v_application.user_id
      and d.document_type='proof_of_address' and d.review_status='approved'
  ) or exists (
    select 1 from public.seller_application_documents d
    where d.application_id=v_application.id and d.user_id=v_application.user_id
      and d.review_status<>'approved'
  ) then
    raise exception 'All submitted seller documents, including NRC and proof of address, must be approved';
  end if;
  if v_application.seller_type='business' and not exists (
    select 1 from public.seller_application_documents d
    where d.application_id=v_application.id and d.user_id=v_application.user_id
      and d.document_type='pacra' and d.review_status='approved'
  ) then raise exception 'A registered business must provide an approved PACRA document'; end if;
  if v_application.seller_type='dealership' and not exists (
    select 1 from public.seller_application_documents d
    where d.application_id=v_application.id and d.user_id=v_application.user_id
      and d.document_type='dealership_authority' and d.review_status='approved'
  ) then raise exception 'A dealership must provide approved dealership authority'; end if;
  if exists (select 1 from public.stores where owner_id=v_application.user_id) then
    raise exception 'This applicant already has a seller store';
  end if;
  update public.profiles set role='seller',updated_at=now() where id=v_application.user_id;
  insert into public.stores(
    owner_id,name,slug,description,phone,email,town,province,seller_type,status,verified_at
  ) values (
    v_application.user_id,v_application.proposed_store_name,p_store_slug,
    v_application.business_description,v_application.contact_phone,v_application.contact_email,
    v_application.town,v_application.province,v_application.seller_type,'active',now()
  ) returning id into v_store_id;
  update public.seller_applications set document_status='approved',updated_at=now()
  where id=p_application_id;
  return v_store_id;
end;
$$;
revoke all on function public.approve_seller_application(uuid,text) from public,anon;
grant execute on function public.approve_seller_application(uuid,text) to authenticated;
