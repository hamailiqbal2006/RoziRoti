# Rozi Roti — Build Status

**Last updated:** 2026-12-20
**Current phase:** Phase 0 — Setup & Foundation (Complete)
**Next phase:** Phase 1 — Early Deployment & Design Foundation

---

## Completed Work (Phase 0)

- **Specification:** Stored authoritative specification in [`docs/product-spec.md`](./product-spec.md).
- **Project Initialization:** Scaffolded Vite + React 19 + TypeScript workspace (`package.json`, `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json`, `vite.config.ts`).
- **Dependencies & Tooling:** Installed `react-router-dom`, `@supabase/supabase-js`, `i18next`, `react-i18next`, `lucide-react`, `zod`, `react-hook-form`, `@hookform/resolvers`, `@tanstack/react-query`, `tailwindcss`, `@tailwindcss/vite`, and Vitest + Testing Library (`vitest`, `@testing-library/react`, `@testing-library/jest-dom`, `jsdom`).
- **Core Architecture:**
  - `src/app/` (`App.tsx`, `providers.tsx`, `router.tsx`) with React Query, i18n provider, React Router, and 404 fallback route.
  - `src/styles/globals.css` with Tailwind CSS v4 and Rozi Roti palette/typography CSS custom properties.
  - `src/i18n/` (`index.ts`, `locales/en.json`, `locales/ur.json`) with persistent `localStorage` language preference and live `lang`/`dir` switching (`en`/`ltr` <-> `ur`/`rtl`).
  - `src/lib/` (`constants.ts`, `supabase.ts`, `formatting.ts`, `validation.ts`) with canonical status/role enums, safe public env handling, PKR/distance/date formatting, and Zod schemas.
  - `src/tests/` (`setup.ts`, `phase0.test.tsx`) with unit and component tests.
- **Version Control & Secrets Hygiene:** Initialized Git repository on `main`, configured `.gitignore` to exclude `.env`, `.env.*`, `*.local`, `node_modules`, and `dist`, and added `.env.example` with public placeholder variables only.

## Verified Functionality

All Phase 0 checks passed after final edits:

- **`npm run typecheck`** (`tsc -b`): passed with 0 errors.
- **`npm run lint`** (`oxlint`): passed with 0 warnings and 0 errors across 12 files.
- **`npm run test`** (`vitest run`): 1 test file (`src/tests/phase0.test.tsx`), 5/5 tests passed:
  - English & Urdu PKR currency formatting (`formatPkr`)
  - Approximate distance formatting (`formatDistanceKm`)
  - Zod validation for positive integer PKR budgets (`budgetPkrSchema`) and coordinates (`coordinatesSchema`)
  - Canonical `USER_ROLES` and `JOB_STATUSES` constants
  - Live English LTR (`en`/`ltr`) <-> Urdu RTL (`ur`/`rtl`) language toggle without page reload
- **`npm run build`** (`tsc -b && vite build`): succeeded cleanly (141 modules transformed, output in `dist/`).

## Known Issues & Limitations

- **External infrastructure not yet provisioned:** Dedicated Supabase project, GitHub remote repository, and Cloudflare Pages project are external manual setup steps not yet connected.
- **Phase 0 UI scope:** Landing hero visuals, bitten-roti SVG mark, role selection/onboarding, and marketplace features are deferred to Phases 1–4 per plan.
- **No `.env.local` present:** App runs safely in unconfigured state (`isSupabaseConfigured === false`) without simulating backend data.

## Next Phase (Phase 1)

- Create original bitten-roti SVG mark and favicon (`public/favicon.svg`, `public/brand/`).
- Build design system components (`src/components/ui/`, `src/components/layout/`, `src/components/brand/`).
- Implement responsive editorial landing page, role selection cards, route shells, and mobile bottom nav / desktop sidebar in English LTR and Urdu RTL.
- Verify responsive layouts (390px mobile, 1440px desktop) and deploy startup shell to Cloudflare Pages early.
