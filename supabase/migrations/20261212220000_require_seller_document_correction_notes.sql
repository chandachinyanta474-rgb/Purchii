create or replace function public.review_seller_application_document(p_document_id uuid, p_decision text, p_notes text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_document public.seller_application_documents%rowtype;
begin
  if auth.uid() is null or not public.is_marketplace_admin() then
    raise exception 'Administrator access is required';
  end if;
  if p_decision not in ('approve','reject') then
    raise exception 'Decision must be approve or reject';
  end if;
  if p_decision = 'reject' and nullif(btrim(coalesce(p_notes,'')), '') is null then
    raise exception 'A correction reason is required when rejecting a seller document';
  end if;

  select * into v_document
  from public.seller_application_documents
  where id = p_document_id
  for update;
  if not found then
    raise exception 'Verification document not found';
  end if;

  update public.seller_application_documents
  set review_status = case when p_decision = 'approve' then 'approved' else 'rejected' end,
      review_notes = nullif(btrim(coalesce(p_notes,'')), ''),
      reviewed_at = now(),
      reviewed_by = auth.uid()
  where id = p_document_id;

  if p_decision = 'reject' then
    update public.seller_applications
    set document_status = 'under_review', updated_at = now()
    where id = v_document.application_id and document_status <> 'approved';
  elsif
    exists (
      select 1 from public.seller_application_documents d
      where d.application_id = v_document.application_id
        and d.review_status <> 'approved'
    ) is false
    and exists (
      select 1 from public.seller_application_documents d
      where d.application_id = v_document.application_id and d.document_type = 'nrc' and d.review_status = 'approved'
    )
    and exists (
      select 1 from public.seller_application_documents d
      where d.application_id = v_document.application_id and d.document_type = 'proof_of_address' and d.review_status = 'approved'
    )
  then
    update public.seller_applications
    set document_status = 'submitted', updated_at = now()
    where id = v_document.application_id and document_status <> 'approved';
  end if;
end;
$$;

create or replace function public.notify_seller_of_document_correction()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.review_status = 'rejected'
     and new.review_status is distinct from old.review_status
     and new.user_id is not null then
    insert into public.notifications(recipient_id, title, body, notification_type, target_path)
    values (
      new.user_id,
      'Seller document needs correction',
      left(coalesce(new.review_notes, 'A document needs to be replaced.'), 240),
      'seller_document_correction',
      '/sell/onboarding'
    );
  end if;
  return new;
end;
$$;

revoke all on function public.notify_seller_of_document_correction() from public, anon, authenticated;
drop trigger if exists seller_document_correction_notification on public.seller_application_documents;
create trigger seller_document_correction_notification
after update of review_status on public.seller_application_documents
for each row execute function public.notify_seller_of_document_correction();
