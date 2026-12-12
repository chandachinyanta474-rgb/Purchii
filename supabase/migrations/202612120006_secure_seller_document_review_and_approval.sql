create or replace function public.review_seller_application_document(
  p_document_id uuid,
  p_decision text,
  p_notes text default null
)
returns void language plpgsql security definer set search_path = ''
as $$
declare v_document public.seller_application_documents%rowtype;
begin
  if auth.uid() is null or not public.is_marketplace_admin() then raise exception 'Administrator access is required'; end if;
  if p_decision not in ('approve','reject') then raise exception 'Decision must be approve or reject'; end if;
  select * into v_document from public.seller_application_documents where id = p_document_id for update;
  if not found then raise exception 'Verification document not found'; end if;
  update public.seller_application_documents
  set review_status = case when p_decision = 'approve' then 'approved' else 'rejected' end,
      review_notes = nullif(trim(coalesce(p_notes,'')), ''), reviewed_at = now(), reviewed_by = auth.uid()
  where id = p_document_id;
  if p_decision = 'reject' then
    update public.seller_applications set document_status = 'under_review', updated_at = now()
    where id = v_document.application_id and document_status <> 'approved';
  elsif
    not exists (select 1 from public.seller_application_documents d where d.application_id = v_document.application_id and d.review_status <> 'approved')
    and exists (select 1 from public.seller_application_documents d where d.application_id = v_document.application_id and d.document_type = 'nrc' and d.review_status = 'approved')
    and exists (select 1 from public.seller_application_documents d where d.application_id = v_document.application_id and d.document_type = 'proof_of_address' and d.review_status = 'approved')
  then
    update public.seller_applications set document_status = 'submitted', updated_at = now()
    where id = v_document.application_id and document_status <> 'approved';
  end if;
end;
$$;
revoke all on function public.review_seller_application_document(uuid,text,text) from public, anon;
grant execute on function public.review_seller_application_document(uuid,text,text) to authenticated;

create or replace function public.approve_seller_application(p_application_id uuid,p_store_slug text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare v_application public.seller_applications%rowtype; v_store_id uuid;
begin
  if auth.uid() is null or not public.is_marketplace_admin() then raise exception 'Administrator access is required'; end if;
  if p_store_slug is null or length(p_store_slug) > 80 or p_store_slug !~ '^[a-z0-9]+(-[a-z0-9]+)*$' then raise exception 'Provide a valid store URL slug'; end if;
  select * into v_application from public.seller_applications where id = p_application_id for update;
  if not found then raise exception 'Seller application not found'; end if;
  if v_application.document_status <> 'submitted' then raise exception 'Application must be submitted and all required documents approved'; end if;
  if not exists (select 1 from public.seller_application_documents d where d.application_id = p_application_id and d.document_type = 'nrc' and d.review_status = 'approved')
     or not exists (select 1 from public.seller_application_documents d where d.application_id = p_application_id and d.document_type = 'proof_of_address' and d.review_status = 'approved')
     or exists (select 1 from public.seller_application_documents d where d.application_id = p_application_id and d.review_status <> 'approved') then
    raise exception 'All submitted seller documents must be approved before activating the store';
  end if;
  update public.profiles set role = 'seller', updated_at = now() where id = v_application.user_id;
  insert into public.stores(owner_id,name,slug,description,phone,email,town,province,status,verified_at)
  values(v_application.user_id,v_application.proposed_store_name,v_application.proposed_store_name,v_application.business_description,v_application.contact_phone,v_application.contact_email,v_application.town,v_application.province,'active',now())
  returning id into v_store_id;
  update public.seller_applications set document_status = 'approved', updated_at = now() where id = p_application_id;
  return v_store_id;
end;
$$;
revoke all on function public.approve_seller_application(uuid,text) from public, anon;
grant execute on function public.approve_seller_application(uuid,text) to authenticated;

drop policy if exists "Applicants submit their own completed application" on public.seller_applications;
create policy "Applicants submit their own completed application"
on public.seller_applications for update to authenticated
using (user_id = (select auth.uid()) and document_status in ('not_submitted','under_review'))
with check (user_id = (select auth.uid()) and document_status = 'submitted');
