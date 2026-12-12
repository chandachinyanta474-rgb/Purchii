revoke all on function public.create_vehicle_enquiry(uuid,text,text,text,text,timestamptz) from public,anon,authenticated;
revoke all on function public.invalidate_vehicle_verification_on_spec_change() from public,anon,authenticated;
drop index if exists public.vehicle_enquiries_store_status_idx;
