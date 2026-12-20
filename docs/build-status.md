# Rozi Roti — Build Status

**Last updated:** 2026-12-20
**Status:** Hosted Supabase provisioned and database workflow verified; actual email login, authenticated browser and final visual QA pending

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



## Live marketplace backend update

- Separate Supabase-backed provider for all marketplace operations; no browser-stored demo records in live mode.
- Authenticated, transactional database actions enforce account roles, worker coverage, quote acceptance, booking transitions, private chat, reports and booking-dependent reviews.
- Public worker media and participant-scoped private attachments; signed URLs for private data.
- Seven supported cities, approximate GPS matching and manual fallback; whole-control English/Urdu switch.
- Local checks: TypeScript, ESLint/oxlint, Vitest and production build; dedicated PGlite PostgreSQL permission and workflow tests.
- **Outstanding:** Provision a dedicated Supabase project, apply all migrations, set browser-safe environment variables and auth redirect configuration, test real email confirmation, multi-device sync, private Storage and Realtime; final opening-animation and visual polish are separate from backend verification. No other application database is used.

## Follow-up browser and authentication verification

- Chromium smoke test passed at 360, 390, 768, 1440 and 1920 pixels: opening retained scroll position zero, simulated GPS matched Rahim Yar Khan, the whole language control switched LTR/RTL, public/registration pages had no horizontal overflow or page errors. Tests used local demo mode, not a hosted database.
- Added a dedicated email-confirmation status screen and an authenticated-session redirect for live sign-in links, while preserving the guest hire intent within the same browser session. Live email delivery remains pending a dedicated Supabase project.
- Run the browser test with `npx playwright install chromium` followed by `npm run test:browser`; optionally select an existing compatible Chromium executable via `RR_CHROMIUM_PATH`.

## Hosted Supabase integration

- Dedicated project: rozi-roti, Mumbai (ap-south-1), project ref tltdkmiclolowwxfesyz, provisioned on the free plan.
- All five migrations applied and verified; 13 public tables have RLS enabled, eight categories seeded, security advisor reports no lints.
- Hosted transaction verified signup profile provisioning, guest directory, request/quotation, chat, access denial, acceptance, completion, review, blocking and suspension. Test records were rolled back; `scripts/verify-hosted-db.sql` repeats the test.
- Two storage buckets and four scoped storage policies are installed; thirteen tables are in the Realtime publication. Live file upload and multi-device Realtime delivery still need actual authenticated testing.
- Anonymous REST RPC returned the eight categories and an empty live worker directory with no sample accounts. Real password login using synthetic SQL-created test accounts returned invalid credentials; those temporary accounts were removed. Normal signup/email confirmation and password recovery still need end-to-end verification using real accounts.
- The frontend defaults to the dedicated hosted project using only its public publishable key. The local demo remains opt-in with VITE_ROZIROTI_DEMO=1. Neither existing Awaaz-e-Awam project was modified.
- Before deployment, configure Supabase Auth site URL and allowed redirect URLs, verify email delivery for intended recipients, and grant the administrator role only to the owner’s verified account.

- In the execution environment Chromium received ERR_EMPTY_RESPONSE connecting to the Supabase domain; direct HTTPS REST and CORS preflight succeeded. Browser live integration remains unverified.

## V3 workflow and account update — 2026-12-20

- The old combined approval/start workflow is replaced by Requested → Discussing → Quoted → Confirmed (reserved) → In progress → Completed. Acceptance only opens chat. Customer acceptance of structured scope, address, amount, date/time and duration reserves the worker; start and completion are separate worker actions. Rejected/cancelled are terminal; customer can request a changed proposal before confirmation. PostgreSQL serializes reservation and enforces a partial unique index on active worker bookings.
- Request location can include a private custom address/landmark; the assigned worker sees it after accepting. New requests have separate conversation IDs; blocking is enforced across a participant pair. Status events create system messages and unread notifications in the hosted database. Private voice recordings (90 seconds, 4 MiB) use a participant-scoped Storage bucket; the local demo has a smaller 1 MB voice limit.
- Account settings support profile details, password-reset link, language, reversible deactivation and admin-visible deletion requests. Permanent erasure is **not automated**; the administrator must process requests and associated storage/retention obligations. Deactivation/deletion requests require closed work and requests. CNIC and police clearance are clearly marked as coming in a later update and no documents are collected.
- Full-bleed worker section, category grid, tighter homepage headline, reserved badges, redesigned agreement controls in messages, responsive chat panel and bilingual verification/settings. Existing roti brand preserved.
- Migration `v3_agreement_lifecycle` applied to the dedicated hosted project and the hosted transactional verification returned PASS; all synthetic test records rolled back; 2 pre-existing profiles preserved. PGlite tests cover failed premature start, refusal of chat prior to acceptance, structured proposal/revision, conflicting reservation, participant media, completion, review uniqueness, deactivation and suspension.
- Remaining launch checks: real-browser visual/animation QA, actual microphone recording and cross-device audio and realtime delivery, deletion request fulfilment, production email sender/redirects, and full translation/accessibility review. No separate production hosting deployment was performed in this pass.

### Simplified chat and job lifecycle (V4)
- Accept request opens discussion; only an explicit worker Start work action marks the worker busy. Work done completes the request and releases availability. New work agreements/quotes are no longer required or offered; historical accepted agreements remain intact.
- Chat shows job controls and location directly, with inbox search and filters, inline voice recording, custom audio playback, and photo preview/caption/lightbox.
- Voice recording stops at 90 seconds and waits for explicit send. Failed sends can be retried.

### V5 — Branded dialogs and required reviews
- Shared accessible, bilingual dialog replaces all browser confirm/alert/prompt calls. Job start, completion, cancellation, rejection, account lifecycle, verification notices and chat block/report use the Rozi Roti dialog design.
- Customer sees a rating dialog automatically whenever a completed booking is not rated; ratings are mandatory (1–5, any score), comments are optional. Pending reviews persist and are shown again on return. Help/account settings remain accessible even with a pending review.
- Hosted request insert guard and demo validation prevent new requests until every prior completed booking is rated. No change to availability/reservation logic or existing reviews.
- Typecheck, lint, 13 application tests, production build, isolated database and rollback-only hosted workflow checks passed. Hosted security advisor currently reports leaked-password protection disabled; no new warning from this migration.
- Final manual browser/mobile check of dialogs and realtime review arrival is still required; prior build size warning remains.

## Launch polish (short requests, profiles, accessibility)
- Short job descriptions are accepted from three characters; client validation and microphone explanations use branded UI.
- English, Urdu and Roman Urdu keyword matching is local and deterministic; it does not call an external AI API.
- Workers can edit their hosted public profile, portfolio and optional public shop location. Google Maps links use the supplied shop address or coordinates.
- Optional text-first communication preferences are shared with chat participants, not public directory listings.
- Dedicated bilingual privacy, terms, FAQ, help and contact pages; configure VITE_SUPPORT_EMAIL to enable email contact. Legal documents require operator review before public launch.
- Cloudflare Pages SPA routing and baseline security headers provided. The browser publishable Supabase key is public by design; never expose secret/service-role keys.
- Typecheck, lint, 20 application tests, isolated DB workflow test, hosted rollback workflow test and production build passed. Real-browser/mobile visual QA remains pending (Chromium missing in test environment).

## Profile and listing refinement
- Single account settings screen; customer dashboard duplicate removed. Form validation, save progress and success/error feedback are adjacent to the save button.
- Account profile writes and public worker writes distinguish confirmed database writes from refresh failures.
- Shared portrait worker cards on home and marketplace; responsive layout, availability, review count, experience, price and existing actions.
- Worker public profile editor: photo and bio, optional shop location, work photos; square crop preview with zoom and position controls; explicit map pin, map check and removal.
- GPS pending state prevents advancing before capture; existing busy workers can edit service details without toggling availability. Hearing-related notice includes Urdu and English; additional support uses a coming-soon dialog.
- Typecheck, lint, 23 application tests, isolated DB tests (including profile and shop-location updates/clear), and production build passed. Existing hosted profile/shop updates were checked in a rolled-back transaction; no new migration was required. Browser suite extended, but cannot run in this environment because the Chromium executable is absent; visual/crop/GPS checks on real devices remain necessary.

## Phone authentication preparation
- New registration requires a valid Pakistani mobile number. Existing accounts are retained.
- Optional phone-only sign-up and sign-in use Supabase Auth's SMS OTP API behind VITE_PHONE_AUTH=1. Enable only after a real SMS provider, delivery and abuse controls are configured and verified. Contact numbers collected during email registration are not verified numbers.
- Both email and SMS registration retain CNIC/police certificate coming-soon notices for workers.
- Local typecheck, lint, 27 application tests (including mocked OTP and validation), isolated database and production build passed. Real SMS delivery is untested; browser suite requires installed Chromium.
- Public launch requires working authentication delivery, browser/device testing, production auth redirects and operator review of support, privacy and terms. Supabase default SMTP is for testing, not public registration.
