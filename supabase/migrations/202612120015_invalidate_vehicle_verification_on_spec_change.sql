create or replace function public.invalidate_vehicle_verification_on_spec_change()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if row(old.make,old.model,old.year,old.mileage_km,old.transmission,old.fuel_type,old.body_type,old.engine_capacity,old.colour)
     is distinct from
     row(new.make,new.model,new.year,new.mileage_km,new.transmission,new.fuel_type,new.body_type,new.engine_capacity,new.colour) then
    update public.vehicle_verification_records
    set verification_status='under_review',ownership_checked_at=null,updated_at=now()
    where product_id=new.product_id and verification_status='verified';
    update public.vehicle_listing_documents
    set review_status='pending',review_notes='Vehicle specifications changed; re-review required.',reviewed_at=null,reviewed_by=null
    where product_id=new.product_id and review_status='approved';
  end if;
  return new;
end;
$$;
drop trigger if exists invalidate_vehicle_verification_on_spec_change on public.vehicle_details;
create trigger invalidate_vehicle_verification_on_spec_change
after update of make,model,year,mileage_km,transmission,fuel_type,body_type,engine_capacity,colour
on public.vehicle_details
for each row execute function public.invalidate_vehicle_verification_on_spec_change();
