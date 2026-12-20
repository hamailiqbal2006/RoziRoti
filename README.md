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
npm run test:db
npm run build
# Optional local Chromium smoke test (demo mode only)
npx playwright install chromium
npm run test:browser
```

---

## Environment Configuration & Supabase Setup

The application now connects by default to the dedicated Rozi Roti Supabase project (`https://tltdkmiclolowwxfesyz.supabase.co`). No local environment file is needed. To use a different Supabase project, copy `.env.example` to `.env.local` and explicitly override both public browser credentials:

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
4. `supabase/migrations/20261219224752_live_marketplace.sql`
5. `supabase/migrations/20261219225239_marketplace_media.sql`

All five migrations have been applied to the dedicated hosted Rozi Roti project. For any new environment, apply them to a **dedicated Rozi Roti project**, not another application's database. New accounts are provisioned by an auth trigger; administrator access must be granted by a trusted database operator, never through public signup metadata.

Once configured, the live provider uses Supabase Auth, transactional RPCs, scoped database snapshots, Realtime (with periodic reconciliation), private attachment Storage and signed URLs. It does not fall back to demo data if a server request fails. Enable email confirmation and configure the deployed site's URL and approved sign-in/reset-password redirect URLs in Supabase Auth.

`npm run test:db` applies the migrations in isolated PGlite PostgreSQL with simulated auth identities and Storage tables. It checks access control and the booking lifecycle, but does not replace live Supabase email, Storage, Realtime or deployment testing.

GPS uses browser permission and approximate matching to seven supported Pakistani cities; users can choose city and area manually. It is not a nationwide address or reverse-geocoding service.

### Demo Mode Behavior

When `VITE_ROZIROTI_DEMO=1` is set in `.env.local` (or the application is running automated tests), the application runs in an **explicitly labeled Demo Mode** backed by browser `localStorage` with cross-tab synchronization so the full customer -> worker -> chat -> review -> admin journey can be demonstrated locally. Sample profiles are clearly labeled `DEMO PROFILE`.

---

## Deployment

1. Push the verified repository to GitHub.
2. Connect the repository to Cloudflare Pages / Vercel / static host:
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Environment variables:** `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` (when connecting live Supabase).
3. Ensure nested SPA routes fall back to `index.html`.


### Registration and location update

The bilingual three-step registration and worker setup use a rolling roti progress indicator. CNIC verification is a future feature only; no identity number or image is collected. The manually curated Pakistan location catalog covers provinces and regions with city/district choices and selected neighborhoods; new entries without validated coordinates use manual selection only. This is not a complete gazetteer of every Pakistani locality.

For branded confirmation mail, set the Confirm signup subject to `Confirm your Rozi Roti account | روزی روٹی` and paste `supabase/templates/confirmation.html` into the project's Authentication email templates. The sender display name/address requires a configured custom SMTP provider; use a verified sender and set the name to Rozi Roti. Do not put SMTP credentials in this repository. The hosted settings must be configured separately.

### Conversation-first hiring

A request creates a pending job record and opens private chat; no address, appointment or image upload is required. Discuss the schedule, price and address privately. Only the worker can approve after replying, which reserves that worker until completion/cancellation. PostgreSQL serializes request/approval changes against the worker row and enforces a unique active job per worker. Completed customers can leave one 1–5 star review with optional feedback. Available workers are ranked by review average, review count, then experience. A worker may choose a whole-city service-area marker, including unlisted neighborhoods (customers can select Other / unlisted area); this is manual coverage, not a claim of precise GPS geocoding. Four provinces and the capital/other regions are grouped separately.

### Work agreement lifecycle (V3)

A request is not a hire. Workers accept to discuss, propose a work scope, exact location, date/time, duration and price; the customer confirms the terms. The confirmed agreement reserves the worker; only the worker can start and complete it. One active/reserved job per worker is enforced in PostgreSQL. The Messages page exposes these controls and supports voice notes (private bucket with signed URLs). Customers can rate completed bookings once.

Account settings are at `/settings`, including reversible deactivation and requesting account deletion. Deletion requests require manual fulfilment; no CNIC or police-clearance documents are collected.

**Current work flow (V4):** request → accept and discuss → worker starts work → worker marks work done → customer rates. No separate agreement form. Existing accepted agreement history is retained. Job actions are visible in chat, and availability is enforced in the database.

**V5 feedback:** Shared branded confirmation dialogs replace native browser prompts. On completion, the customer automatically receives a required 1–5-star review prompt (comment optional). The database prevents new requests until completed work is rated; help and account settings remain accessible.
