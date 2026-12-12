alter table public.seller_applications
add column if not exists payout_preference text
check (payout_preference is null or payout_preference in ('Airtel Money','MTN MoMo','Bank transfer'));

create policy "Applicants submit their own completed application"
on public.seller_applications for update to authenticated
using (user_id = (select auth.uid()) and document_status = 'not_submitted')
with check (user_id = (select auth.uid()) and document_status = 'submitted');
