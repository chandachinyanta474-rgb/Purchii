-- Sellers must not be able to self-assert vehicle ownership or registration verification.
-- Only administrators can create or update private verification records.
drop policy if exists "Store owners manage private vehicle verification"
on public.vehicle_verification_records;
