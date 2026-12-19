# rozi roti.

**Good people. Nearby.**

Rozi Roti is a Pakistani location-based, fully bilingual (**English LTR / اردو RTL**) service marketplace connecting customers with skilled local professionals — electricians, mechanics, plumbers, AC technicians, carpenters, painters, cleaners, and appliance repair technicians.

---

## Creative & Architectural Highlights

- **Locked Brand Identity (`rozi roti.`):** Original horizontal wordmark where the first `"o"` in `"rozi"` is replaced by the scalable natural toasted-wheat bitten-roti emblem (`src/components/brand/BittenRotiMark.tsx`, `src/components/brand/RoziRotiLogo.tsx`, `public/favicon.svg`), always rendered `dir="ltr"` including in RTL Urdu layouts.
- **Approved Design System:** Electric Blue (`#3044EE`), Electric Lime (`#DBF86D`), Porcelain White (`#F6F6F1`), Primary Ink (`#161822`), Muted Text (`#757781`), Neutral Border (`#DCDDD5`), and Pure White (`#FFFFFF`), paired with locally hosted `@fontsource/space-grotesk`, `@fontsource/inter`, and `@fontsource/noto-sans-arabic`.
- **Signature Opening & Scroll-Driven Navigation Transformation (`CinematicOpening.tsx`, `HomePage.tsx`, `SiteHeader.tsx`):**
  - Renders pure `#000000` on frame 0 (`index.html`), contracts continuously into a circle revealing `#3044EE` Electric Blue around it, transforms into the bitten-roti emblem at `[data-hero-roti="true"]`, reveals the centered giant `rozi roti.` wordmark, and **stops** at `100svh` until the visitor scrolls.
  - Scroll progress smoothly scales and moves the giant wordmark into `[data-nav-wordmark="true"]` inside the sticky floating white pill navigation bar (`For professionals`, `EN | اردو`, `Sign in`) while revealing the asymmetric hiring composition (`Good people. Nearby.` + `What do you need?`).
- **Bilingual English LTR & Urdu RTL (`src/i18n/`):** Instant `EN / اردو` toggle persisted in `localStorage['roziroti.language']` that switches `document.documentElement.lang` and `dir` without resetting active searches, sessions, or form state.
- **Complete Marketplace, Worker, Chat & Admin Workflows:**
  - Guest browsing, Pakistani city & area matching + on-demand GPS lookup (`src/components/location/LocationModal.tsx`), category filtering (`Explore by service.`), availability/experience sorting, side-by-side comparison, and honest `DEMO PROFILE` labeling (`/marketplace`, `/pros/:id`).
  - Intended-action-preserving authentication (`/auth/sign-in`, `/auth/sign-up`, `/auth/forgot-password`, `/auth/reset-password`).
  - Service requests, worker quotations, quotation acceptance/decline, server-enforced booking lifecycle (`Requested -> Quoted -> Confirmed -> In progress -> Completed` / `Cancelled`), and completed-job reviews (`/request/new`, `/bookings/:id`).
  - Separate Worker website (`/worker`), 4-step progressive onboarding (`/worker/onboarding`), Worker Dashboard (`/worker/dashboard`), and Customer Dashboard (`/dashboard`).
  - Participant-restricted private chat with image attachment support, unread indicators, and Report/Block moderation (`/messages`).
  - Role-protected Admin Console (`/admin`) for category management, worker verification decisions, account suspension, and report resolution.

---

## Local Development

```bash
npm install
npm run dev
```

### Verification Commands

```bash
npm run typecheck
npm run lint
npm run test
npm run build
```

---

## Environment Configuration & Supabase Setup

Copy `.env.example` to `.env.local` and supply your Supabase project's public browser credentials:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-supabase-publishable-key
```

> **Security:** Never place `service_role` or admin secrets in `.env.local` or frontend source code.

### Database Migrations

Apply the SQL migrations in sequence against your Supabase PostgreSQL instance:

1. `supabase/migrations/001_schema.sql`
2. `supabase/migrations/002_rls_and_functions.sql`
3. `supabase/migrations/003_seed.sql`

### Demo Mode Behavior

When `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are not configured, the application runs in an **explicitly labeled Demo Mode** backed by browser `localStorage` with cross-tab synchronization so the full customer -> worker -> chat -> review -> admin journey can be demonstrated locally. Sample profiles are clearly labeled `DEMO PROFILE`.

---

## Deployment

1. Push the verified repository to GitHub.
2. Connect the repository to Cloudflare Pages / Vercel / static host:
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Environment variables:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (when connecting live Supabase).
3. Ensure nested SPA routes fall back to `index.html`.
