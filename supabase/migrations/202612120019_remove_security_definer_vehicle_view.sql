-- The public view was unused and bypassed RLS on private vehicle verification records.
drop view if exists public.public_vehicle_verification_status;
