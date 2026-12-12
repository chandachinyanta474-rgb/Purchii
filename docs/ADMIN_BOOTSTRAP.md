# First PURCHII administrator bootstrap

The admin console is intentionally closed by default. Do not add a public admin sign-up code, URL parameter, or browser-side role switch.

## One-time owner setup
1. Create your own PURCHII account through the normal sign-up page after the development preview is available.
2. Confirm the account email and sign in once so Supabase creates the corresponding `profiles` row.
3. In the PURCHII Supabase project only, open the SQL Editor using the trusted project owner account.
4. Replace `OWNER_EMAIL_HERE` below with the exact email address of the account you just created, then run the statement:

```sql
update public.profiles p
set role = 'admin', updated_at = now()
from auth.users u
where p.id = u.id
  and lower(u.email) = lower('OWNER_EMAIL_HERE');
```

5. Confirm exactly one row was updated. Sign out and sign back in, then open `/admin`.
6. Keep this owner account protected with a strong unique password and MFA where available. Add additional administrators only after verifying their identity and need.

## Important controls
- The browser role cannot be changed by a normal authenticated user. Profile column grants prevent users from updating `profiles.role`.
- Seller approval changes the seller role only through the admin-only `approve_seller_application` database function.
- Product publication, seller document review and customer review moderation are also server-side admin-only functions.
- Never put the Supabase service-role key in Vite environment variables or browser code.
- Do not run this bootstrap against NIRA/ZIN or any project other than the dedicated PURCHII Supabase project.

## Authentication redirect configuration
Add the exact development preview origin and the eventual production origin to Supabase Auth's allowed redirect URLs before testing email confirmation and password reset. Keep production URLs disabled until the owner approves launch.
