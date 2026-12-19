# Rozi Roti (روزی روٹی)

**Local skills. Honest earnings.** | **ہنر مقامی، روزگار کے مواقع**

Rozi Roti is a bilingual (English LTR / Urdu RTL), location-first, two-sided local-services marketplace prototype connecting customers (`Hire ID`) with independent service providers (`Work ID`).

## Authoritative Specification

See [`docs/product-spec.md`](./docs/product-spec.md) for the complete product and engineering specification, and [`docs/build-status.md`](./docs/build-status.md) for current implementation progress and verification status.

## Tech Stack (Zero-Budget Architecture)

- **Frontend:** React 19, Vite, TypeScript, Tailwind CSS v4, React Router, TanStack Query
- **Forms & Validation:** React Hook Form + Zod
- **Internationalization:** `i18next` + `react-i18next` (`en` / `ur` with `LTR` / `RTL` direction switching)
- **Backend (Phase 2+):** Supabase (Postgres, Auth, PostGIS, Row Level Security)
- **Hosting Target:** Cloudflare Pages (static SPA)
- **Tooling:** `oxlint`, TypeScript `tsc -b`, Vitest + Testing Library

## Local Setup

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env.local` and supply your dedicated non-production Supabase public browser values (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`). Never commit `.env.local` or add any `service_role` secret key.
3. Run development server and checks:
   ```bash
   npm run dev
   npm run typecheck
   npm run lint
   npm run test
   npm run build
   ```
