-- Optional public dealership/storefront profile details. These fields do not affect seller approval.
alter table public.stores
  add column if not exists brand_specialties text[] not null default '{}',
  add column if not exists service_areas text[] not null default '{}',
  add column if not exists business_hours text,
  add column if not exists year_established smallint,
  add column if not exists viewing_by_appointment boolean not null default true;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'stores_brand_specialties_limit_check') then
    alter table public.stores add constraint stores_brand_specialties_limit_check check (cardinality(brand_specialties) <= 20);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'stores_service_areas_limit_check') then
    alter table public.stores add constraint stores_service_areas_limit_check check (cardinality(service_areas) <= 20);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'stores_business_hours_length_check') then
    alter table public.stores add constraint stores_business_hours_length_check check (business_hours is null or char_length(business_hours) <= 160);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'stores_year_established_check') then
    alter table public.stores add constraint stores_year_established_check check (year_established is null or year_established between 1900 and 2100);
  end if;
end $$;

comment on column public.stores.brand_specialties is 'Seller-provided public product or vehicle makes/brands offered.';
comment on column public.stores.service_areas is 'Seller-provided public towns or provinces served.';
comment on column public.stores.business_hours is 'Seller-provided public opening hours; not a guaranteed availability feed.';
comment on column public.stores.year_established is 'Optional seller-provided year the business began operating.';
comment on column public.stores.viewing_by_appointment is 'Whether customers should arrange an appointment before visiting or viewing.';

grant select (brand_specialties, service_areas, business_hours, year_established, viewing_by_appointment) on table public.stores to anon, authenticated;
grant update (brand_specialties, service_areas, business_hours, year_established, viewing_by_appointment) on table public.stores to authenticated;
