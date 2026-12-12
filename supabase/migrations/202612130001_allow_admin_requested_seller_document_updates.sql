-- Allow an active seller to replace an already-approved verification document only
-- after an administrator explicitly requests an updated copy with a correction note.
-- The old rejected document remains as the authorisation record until the replacement
-- has been uploaded and recorded.

drop policy if exists "Applicants upload their own verification documents" on public.seller_application_documents;
create policy "Applicants upload their own verification documents"
on public.seller_application_documents for insert to authenticated
with check (
  user_id = (select auth.uid())
  and review_status = 'pending'
  and reviewed_at is null
  and reviewed_by is null
  and exists (
    select 1
    from public.seller_applications a
    where a.id = application_id
      and a.user_id = (select auth.uid())
      and (
        a.document_status in ('not_submitted','under_review')
        or (
          a.document_status = 'approved'
          and exists (
            select 1
            from public.seller_application_documents prior
            where prior.application_id = a.id
              and prior.user_id = (select auth.uid())
              and prior.document_type = seller_application_documents.document_type
              and prior.review_status = 'rejected'
          )
          and not exists (
            select 1
            from public.seller_application_documents pending
            where pending.application_id = a.id
              and pending.user_id = (select auth.uid())
              and pending.document_type = seller_application_documents.document_type
              and pending.review_status = 'pending'
          )
        )
      )
  )
);

drop policy if exists "Applicants upload private verification files" on storage.objects;
create policy "Applicants upload private verification files"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'seller-documents'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1
    from public.seller_applications a
    where a.id::text = (storage.foldername(name))[2]
      and a.user_id = (select auth.uid())
      and (
        a.document_status in ('not_submitted','under_review')
        or (
          a.document_status = 'approved'
          and exists (
            select 1
            from public.seller_application_documents prior
            where prior.application_id = a.id
              and prior.user_id = (select auth.uid())
              and prior.review_status = 'rejected'
              and (storage.foldername(name))[3] like prior.document_type || '-%'
          )
          and not exists (
            select 1
            from public.seller_application_documents pending
            where pending.application_id = a.id
              and pending.user_id = (select auth.uid())
              and pending.review_status = 'pending'
              and (storage.foldername(name))[3] like pending.document_type || '-%'
          )
        )
      )
  )
);
