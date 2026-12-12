-- Private seller verification documents. Identity and business evidence must never be publicly readable.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('seller-documents', 'seller-documents', false, 10485760, array['application/pdf','image/jpeg','image/png'])
on conflict (id) do nothing;

create table public.seller_application_documents (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.seller_applications(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  document_type text not null check (document_type in ('nrc','pacra','proof_of_address','dealership_authority','other')),
  file_name text not null,
  storage_path text not null unique,
  review_status text not null default 'pending' check (review_status in ('pending','approved','rejected')),
  review_notes text,
  reviewed_at timestamptz,
  reviewed_by uuid references public.profiles(id),
  created_at timestamptz not null default now(),
  constraint seller_document_path_owner check (split_part(storage_path, '/', 1) = user_id::text)
);
alter table public.seller_application_documents enable row level security;

create policy "Applicants view their own verification documents"
on public.seller_application_documents for select to authenticated
using (user_id = (select auth.uid()) or public.is_marketplace_admin());

create policy "Applicants upload their own verification documents"
on public.seller_application_documents for insert to authenticated
with check (
  user_id = (select auth.uid())
  and review_status = 'pending'
  and reviewed_at is null
  and reviewed_by is null
  and exists (
    select 1 from public.seller_applications a
    where a.id = application_id and a.user_id = (select auth.uid())
      and a.document_status in ('not_submitted','under_review')
  )
);

create policy "Applicants remove pending verification documents"
on public.seller_application_documents for delete to authenticated
using (user_id = (select auth.uid()) and review_status = 'pending');

create policy "Admins manage seller verification documents"
on public.seller_application_documents for all to authenticated
using (public.is_marketplace_admin())
with check (public.is_marketplace_admin());

grant select, insert, delete on public.seller_application_documents to authenticated;

create policy "Applicants upload private verification files"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'seller-documents'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1 from public.seller_applications a
    where a.id::text = (storage.foldername(name))[2]
      and a.user_id = (select auth.uid())
      and a.document_status in ('not_submitted','under_review')
  )
);

create policy "Applicants and admins read private verification files"
on storage.objects for select to authenticated
using (
  bucket_id = 'seller-documents'
  and (
    (storage.foldername(name))[1] = (select auth.uid())::text
    or public.is_marketplace_admin()
  )
);

create policy "Applicants remove their own pending verification files"
on storage.objects for delete to authenticated
using (
  bucket_id = 'seller-documents'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and exists (
    select 1 from public.seller_application_documents d
    where d.storage_path = name and d.user_id = (select auth.uid())
      and d.review_status = 'pending'
  )
);
