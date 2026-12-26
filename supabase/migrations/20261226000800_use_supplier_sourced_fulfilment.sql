alter table public.store_products
  alter column fulfilment_type set default 'supplier_sourced';

update public.store_products
set fulfilment_type = 'supplier_sourced'
where fulfilment_type = 'dropship';
