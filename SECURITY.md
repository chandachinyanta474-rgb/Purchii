# Purchii security notes

## Dependency security

- Node.js 24 is the supported deployment runtime.
- Dependency changes are checked with `npm audit`.
- The branch security workflow blocks a clean build if any npm advisory remains.
- Keep `package-lock.json` committed and use `npm ci` for reproducible installs.

## Database access

- Row Level Security is enabled on all owner-store tables.
- Only users explicitly listed in `public.store_admins` can manage catalogue, supplier, and private product-cost records.
- Legacy multi-vendor marketplace RPCs are not exposed to browser-authenticated users. Re-enable access only after a feature and its authorization checks have been reviewed.

## Supabase Auth plan limitation

Supabase leaked-password protection (Have I Been Pwned checks) is available on Pro and above, not the Free plan. On Free, configure the strongest available password length/complexity requirements and enable CAPTCHA/rate limiting where appropriate. Revisit the leaked-password toggle if the project moves to Pro.
