# Rozi Roti — Build Status

**Last updated:** 2026-12-20
**Status:** Approved Electric Blue / Lime / Porcelain Bilingual Experience Complete and Verified

---

## Implementation Summary

- **Approved Visual System:** Electric Blue (`#3044EE`), Electric Lime (`#DBF86D`), Porcelain White (`#F6F6F1`), Primary Ink (`#161822`), Muted Text (`#757781`), Neutral Border (`#DCDDD5`), Pure White (`#FFFFFF`), with natural wheat colors preserved exclusively on the bitten-roti emblem (`BittenRotiMark.tsx`, `RoziRotiLogo.tsx`).
- **Locally Bundled Typography:** `@fontsource/space-grotesk`, `@fontsource/inter`, and `@fontsource/noto-sans-arabic` imported in `src/main.tsx`.
- **Signature Opening & Scroll-Driven Navigation:**
  - Frame-0 `#000000` surface (`index.html`), circular contraction to `[data-hero-roti="true"]` on `#3044EE`, centered `rozi roti.` composition that rests at `100svh` until scroll (`CinematicOpening.tsx`).
  - Scroll-progress FLIP geometry (`HomePage.tsx`) scales and docks the centered wordmark into `[data-nav-wordmark="true"]` inside the sticky rounded floating white navigation bar (`SiteHeader.tsx`), immediately revealing `Good people. Nearby.`, `What do you need?`, `Explore by service.`, `People near you.`, `Your skills. Your rozi.`, and editorial footer (`SiteFooter.tsx`).
- **Full Bilingual English LTR & Urdu RTL:** `src/i18n/index.ts`, `en.json`, `ur.json` with persistent `EN / اردو` toggle across navigation, landing, marketplace, auth, dashboards, booking workflow, worker portal, chat, and legal pages while keeping the Latin wordmark `dir="ltr"`.
- **Preserved Backend & Schema:** `supabase/migrations/001_schema.sql`, `002_rls_and_functions.sql`, `003_seed.sql`, `src/services/demoStore.ts`, `src/context/AppContext.tsx`.

## Verified Functionality

- **Automated Checks:** Verified via `npm run typecheck`, `npm run lint`, `npm run test` (2 files, 10 tests covering marketplace filtering, bilingual localization, authorization boundaries, and full 10-step customer -> worker -> quotation -> booking -> chat -> completion -> review -> admin E2E flow), and `npm run build`.
- **Playwright Real-Browser Verification (`Chromium` headless):**
  - Inspected all 17 captured states: `#000000` initial frame, black circular contraction, centered giant wordmark resting at scroll 0, mid-scroll FLIP transformation, docked floating navbar, asymmetric hiring composition, horizontal service categories, nearby professional cards, Urdu RTL desktop (`dir="rtl"`, wordmark on right), Urdu RTL mobile (`390×844`), sign-in, worker onboarding, customer dashboard, worker dashboard, booking detail workflow (`bk-demo-completed-1`), desktop chat, and mobile chat.
  - Verified `0` console/page errors and `0` horizontal overflow (`scrollWidth === innerWidth`) across `320px`, `360px`, `390px`, `430px`, `768px`, `1024px`, `1440px`, and `1920px`.

## Remaining Limitations & External Setup

- **External Supabase credentials not configured:** Running in explicitly labeled local Demo Mode (`localStorage` + cross-tab storage sync) rather than a hosted multi-user Supabase instance. Supply `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `.env.local` and apply `supabase/migrations/*.sql` to connect live Supabase Auth, PostgreSQL, Realtime, and Storage.
- **GitHub remote:** Verify `git remote -v` / push availability before external deployment.
