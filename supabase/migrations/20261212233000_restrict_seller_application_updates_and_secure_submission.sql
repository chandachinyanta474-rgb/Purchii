-- Applicants can create and edit only the fields they own. Submission state and review metadata are server-controlled.
revoke insert, update on table public.seller_applications from authenticated;
grant insert (
  user_id,
  seller_type,
  proposed_store_name,
  contact_phone,
  contact_email,
  town,
  province,
  business_description,
  document_status
) on table public.seller_applications to authenticated;
grant update (
  seller_type,
  proposed_store_name,
  contact_phone,
  contact_email,
  town,
  province,
  business_description,
  payout_preference
) on table public.seller_applications to authenticated;

drop policy if exists "Applicants submit their own completed application" on public.seller_applications;
drop policy if exists "Applicants update their own application details" on public.seller_applications;
create policy "Applicants update their own application details"
on public.seller_applications
for update to authenticated
using (
  user_id = (select auth.uid())
  and document_status in ('not_submitted','under_review')
)
with check (
  user_id = (select auth.uid())
  and document_status in ('not_submitted','under_review')
);

create or replace function public.submit_seller_application(
  p_application_id uuid,
  p_seller_type text,
  p_proposed_store_name text,
  p_contact_phone text,
  p_contact_email text,
  p_town text,
  p_province text,
  p_business_description text,
  p_payout_preference text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_application public.seller_applications%rowtype;
begin
  if auth.uid() is null then
    raise exception 'Sign in before submitting a seller application';
  end if;
  if p_seller_type not in ('individual','business','dealership') then
    raise exception 'Choose a valid seller type';
  end if;
  if p_payout_preference not in ('Airtel Money','MTN MoMo','Bank transfer') then
    raise exception 'Choose a valid payout preference';
  end if;
  if length(btrim(coalesce(p_proposed_store_name,''))) < 2
     or length(btrim(coalesce(p_contact_phone,''))) < 5
     or length(btrim(coalesce(p_town,''))) < 2
     or length(btrim(coalesce(p_province,''))) < 2 then
    raise exception 'Complete your store name, phone number and location';
  end if;

  select * into v_application
  from public.seller_applications
  where id = p_application_id
    and user_id = auth.uid()
  for update;
  if not found then
    raise exception 'Seller application not found or not owned by your account';
  end if;
  if v_application.document_status not in ('not_submitted','under_review') then
    raise exception 'This application is already submitted or approved and cannot be edited';
  end if;

  if not exists (
    select 1 from public.seller_application_documents d
    where d.application_id = p_application_id
      and d.document_type = 'nrc'
      and d.review_status in ('pending','approved')
  ) or not exists (
    select 1 from public.seller_application_documents d
    where d.application_id = p_application_id
      and d.document_type = 'proof_of_address'
      and d.review_status in ('pending','approved')
  ) then
    raise exception 'Upload your NRC and proof of address before submitting';
  end if;

  if p_seller_type = 'business' and not exists (
    select 1 from public.seller_application_documents d
    where d.application_id = p_application_id
      and d.document_type = 'pacra'
      and d.review_status in ('pending','approved')
  ) then
    raise exception 'Upload your PACRA certificate before submitting as a registered business';
  end if;

  if p_seller_type = 'dealership' and not exists (
    select 1 from public.seller_application_documents d
    where d.application_id = p_application_id
      and d.document_type = 'dealership_authority'
      and d.review_status in ('pending','approved')
  ) then
    raise exception 'Upload dealership or seller authority before submitting as a dealership';
  end if;

  if exists (
    select 1 from public.seller_application_documents d
    where d.application_id = p_application_id
      and d.review_status = 'rejected'
  ) then
    raise exception 'Replace every rejected document before resubmitting';
  end if;

  update public.seller_applications
  set seller_type = p_seller_type,
      proposed_store_name = btrim(p_proposed_store_name),
      contact_phone = btrim(p_contact_phone),
      contact_email = nullif(btrim(coalesce(p_contact_email,'')), ''),
      town = btrim(p_town),
      province = btrim(p_province),
      business_description = nullif(btrim(coalesce(p_business_description,'')), ''),
      payout_preference = p_payout_preference,
      document_status = 'submitted',
      updated_at = now()
  where id = p_application_id;
end;
$$;

revoke all on function public.submit_seller_application(uuid,text,text,text,text,text,text,text,text) from public, anon;
grant execute on function public.submit_seller_application(uuid,text,text,text,text,text,text,text,text) to authenticated;
