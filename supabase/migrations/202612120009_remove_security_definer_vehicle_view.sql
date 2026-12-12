-- This view was not used by the application and bypassed the base table's RLS.
-- Public catalogue pages must never read private vehicle verification records.
drop view if exists public.public_vehicle_verification_status;
