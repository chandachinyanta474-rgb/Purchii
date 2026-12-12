# First PURCHII administrator bootstrap

The admin console is intentionally closed by default. Do not add a public admin sign-up code, URL parameter, or browser-side role switch.

## One-time owner setup
1. Create your own PURCHII account through the normal sign-up page after the protected development preview is available.
2. Confirm the account email and sign in once so Supabase creates the corresponding `profiles` row.
3. In the dedicated PURCHII Supabase project only, open the SQL Editor using the trusted project owner account.
4. Replace `OWNER_EMAIL_HERE` below with the exact email address of the account you created. Run this one-time bootstrap block:

```sql
do $$
declare
  v_user_id uuid;
begin
  select id into v_user_id
  from auth.users
  where lower(email) = lower('OWNER_EMAIL_HERE');

  if v_user_id is null then
    raise exception 'No PURCHII account was found for that email address';
  end if;

  -- The guard prevents ordinary users changing their role. Disable it only
  -- inside this owner-controlled bootstrap transaction.
  execute 'alter table public.profiles disable trigger profiles_role_guard';

  update auth.users
  set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb)
    || jsonb_build_object('role', 'admin')
  where id = v_user_id;

  if not found then
    raise exception 'Could not set the trusted admin app_metadata claim';
  end if;

  update public.profiles
  set role = 'admin', updated_at = now()
  where id = v_user_id;

  if not found then
    raise exception 'The PURCHII profile row was not found';
  end if;

  execute 'alter table public.profiles enable trigger profiles_role_guard';
end $$;
```

5. Confirm the account has `profiles.role = 'admin'` and `auth.users.raw_app_meta_data.role = 'admin'`. Sign out and sign back in so the new app-metadata claim is included in the session JWT, then open `/admin`.
6. Keep this owner account protected with a strong unique password and MFA where available. Add additional administrators only after verifying their identity and need.

## Important controls
- The admin predicate reads the trusted `role` claim from Supabase `app_metadata`; a normal user cannot edit that claim from the browser.
- The profile role guard and column grants prevent users from promoting themselves. The one-time bootstrap above temporarily disables the guard only as the trusted database owner.
- Seller approval changes the seller role only through the admin-only `approve_seller_application` database function.
- Product publication, seller document review, homepage content changes and customer review moderation are server-side admin-only functions.
- Never put the Supabase service-role key in Vite environment variables or browser code.
- Do not run this bootstrap against NIRA/ZIN or any project other than the dedicated PURCHII Supabase project.

## Authentication redirect configuration
Add the exact protected development preview origin and the eventual production origin to Supabase Auth's allowed redirect URLs before testing email confirmation and password reset. Keep production URLs disabled until the owner approves launch.
