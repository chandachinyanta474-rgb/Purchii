drop policy if exists "Applicants remove pending verification documents" on public.seller_application_documents;
create policy "Applicants remove unapproved verification documents"
on public.seller_application_documents for delete to authenticated
using (user_id = (select auth.uid()) and review_status in ('pending','rejected'));

drop policy if exists "Applicants remove their own pending verification files" on storage.objects;
create policy "Applicants remove their own unapproved verification files"
on storage.objects for delete to authenticated
using (
  bucket_id = 'seller-documents'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1 from public.seller_application_documents d
    where d.storage_path = name and d.user_id = (select auth.uid())
      and d.review_status in ('pending','rejected')
  )
);
