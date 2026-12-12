# PURCHII

Zambia-focused online marketplace for everyday products and Cars & Vehicles.

## Development
- App: Vite + React + TypeScript
- Source of truth: GitHub repository
- Hosting and private previews: Vercel
- Planned data/auth/storage: dedicated PURCHII Supabase project

Use Node.js 20 or newer:
```bash
npm install
npm run dev
npm run typecheck
npm run lint
npm run build
```

## Branches
- `main`: release branch; do not merge or launch without owner approval.
- `development`: active development and private preview branch.

## Configuration
Copy `.env.example` to `.env.local` for local development. Only publishable/anon Supabase client settings belong in Vite variables. Never add a service-role key or database password to the frontend. The app stays disconnected until VITE_PURCHII_BACKEND_READY=true is set after the dedicated PURCHII project is confirmed, the migration is applied, and the required authentication, storage, checkout and admin flows are tested.

## Data integrity
Current catalogue and workspace screens include demo content. Demo records are not live seller stock, customer orders, payment records, ratings, or business metrics. Replace them with verified marketplace data before launch.

See [docs/DEVELOPMENT_PLAN.md](docs/DEVELOPMENT_PLAN.md) and the staged Supabase migration.
