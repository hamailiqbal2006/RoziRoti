# Rozi Roti — Hackathon Product & Engineering Master Plan

**Version:** 1.0 | **Planning date:** Sunday, 20 December 2026 (Pakistan time)

**Deadline assumption:** "Sunday 12 night" means the end of Sunday, 20 December 2026, at 11:59 PM PKT (midnight entering Monday). Confirm the hackathon portal's actual cutoff and time zone. Target submission by **10 PM PKT**, not midnight. The exact competition rules, judging rubric, allowed AI use, and submission requirements have not been provided; check them immediately.

**Objective:** Ship one polished bilingual, live, end-to-end marketplace that connects local customers with independent service providers. Start with a real pilot in Karachi (a recommendation, not a requirement), support expandable cities and categories in the data model, and demonstrate a complete transaction workflow. Zero spending; no payment-card-dependent integrations.

---

## 1. Product thesis

**Name:** Rozi Roti | **Urdu:** روزی روٹی

**Tagline:** Local skills. Honest earnings. | ہنر مقامی، روزگار کے مواقع

**Customer promise:** Find the right person nearby, describe your task, receive offers, and choose whom to hire.

**Worker promise:** Discover jobs within your service area, decide your own offer, and build a work history without paying to join the prototype.

**Positioning:** A location-first, two-sided local-services marketplace inspired by the *mechanism* of offer-and-counteroffer marketplace matching, not an inDrive UI clone. Services are discoverable in two directions: customers can explore skills and post a requirement; workers can find and bid on nearby requests.

### Why this problem is worth solving

Pakistan Bureau of Statistics' Labour Force Survey 2024–25, Table 4.15, reports 62.4 million informal-sector workers out of 77.2 million employed people (80.8%) under the 21st ICLS methodology. This is context, NOT Rozi Roti's addressable market or proof of product-market fit. Many occupations in that figure are outside the app's scope.

Mahir Company already offers home service booking and a partner app; Kam Kaj describes vetted in-house staff, posted jobs, rates, and a team that selects a professional. Do not claim there is no competitor or that Rozi Roti is Pakistan's first service platform. Differentiate through **worker-selected jobs, open offers, customer choice, neighborhood matching, Urdu-first accessibility, and an extensible category catalog**. inDrive's documented offer/counteroffer mechanism is useful evidence that this interaction model is familiar to users. Do not copy its branding, screen layouts or content.

**Validate after hackathon:** interview five technicians and five customers in one neighborhood; ask customers how they find workers, workers where leads come from, and both how prices and trust are handled. Measure time to first offer, percentage of jobs receiving an offer, acceptance rate, completed jobs, repeat usage, cancellation rate, and worker satisfaction. These are proposed metrics, not achieved outcomes.

---

## 2. Scope and priorities

| Priority | Scope | Definition of done |
|---|---|---|
| P0 — mandatory | Public landing page, service directory and bilingual UI | Distinctive design, meaningful Urdu and English translations, mobile and desktop layouts |
| P0 | Two account types: Hire ID and Work ID | Real auth, role-based onboarding, persistent profile, role-separated dashboard |
| P0 | Nearby matching | Permission-based GPS or manual location, category + city/radius filters, approximate distances, reliable denied-permission fallback |
| P0 | Post job | Form persists valid request and proposed PKR budget to database |
| P0 | Worker offer | Matching worker can accept the requested amount or propose a different amount; customer sees actual offers |
| P0 | Accept one offer | Atomic database operation sets agreed price and selected worker; prevents double booking and unauthorized changes |
| P0 | Job tracking | Both users see accepted job; worker marks work done; customer confirms completion |
| P0 | Production-like demo | Hosted URL, three isolated demo accounts, seeded fictional listings, README, tested critical flows |
| P1 — only after P0 | Worker profile details, completed-job review, simple in-app messages, unread notification, list/map toggle | Each actually functional and access controlled |
| P2 — defer | GPS movement tracking, OTP, CNIC checks, instant payouts, online payment/escrow, full admin portal, native mobile apps, AI chatbot, multi-country scaling | Post-hackathon roadmap |

**A–Z principle:** all supported categories use the same generalized service + request + bid model. There is no hard-coded dashboard per category. A broad catalog is useful, but do not pretend all categories have live workers or create fake availability. For unserved categories show an honest empty state and allow the hirer to post a request. Exclude emergency response, unlicensed regulated services, dangerous or illegal work; provide reporting and safety guidance. High-risk work and professional credentials require real verification before launch.

### Suggested service taxonomy (editable catalog, bilingual names)

- Electrical — electrician, fan fitting, lighting, wiring repair
- Plumbing — leak repair, taps, drains, sanitary fittings
- Automotive — car and motorcycle mechanics, puncture/tyre help, basic diagnostics
- AC & refrigeration — AC servicing, cooling repair, refrigerator technician
- Appliances — washing machine, small appliances, repair technician
- Carpentry — furniture assembly, woodwork, door repair
- Painting & renovation — wall painting, finishing, minor renovation
- Construction & maintenance — mason, tiling, general handyman
- Cleaning — home cleaning, office cleaning, upholstery cleaning
- Moving & delivery — packing, furniture shifting, local errand help
- IT & electronics — computer setup, Wi-Fi, mobile/computer repair
- Education — adult tutoring, language coaching, supervised learning support
- Events & creative — photography, videography, decoration
- Tailoring & alterations — stitching, repairs, alterations
- Gardening & outdoor — basic gardening and lawn maintenance
- Personal services — appropriate non-regulated beauty/grooming services
- General assistance — other lawful local work, custom task request

Launch demo focus: electrician, plumber, mechanic, AC technician, carpenter, cleaner, painter, IT repair. Seed 3–4 realistic pilot areas, a few jobs and worker profiles only when demo data is explicitly marked. Add catalog items via migration/seed data, not UI code.

---

## 3. User roles and identity

**Hire ID = customer profile** (display reference like HIR-0041). **Work ID = worker profile** (WRK-0072). Internally use the UUID from Supabase Auth; public identifiers are display references, not passwords or access-control tokens. Each account chooses one role in the MVP; no role switching, duplicate fake accounts, or self-hiring. Future dual-role support can be a separately designed extension.

**Registration:**
1. Select "I want to hire / کام کروانا ہے" or "I want to work / کام کرنا ہے".
2. Name, email, password, language, city/area and consent to prototype notice.
3. Worker adds skill(s), years of experience (self-reported), short bio, neighborhood, service radius and availability.
4. Customer lands on Hire dashboard; worker lands on Work dashboard.
5. Sign out / return to app; session persists until sign out or expiry.

Avoid requesting CNIC, precise home address, biometric data, or private phone number in the prototype. Do not display any real person's identifying details as seed data. No misleading "verified" badges. For real release, implement identity verification, licensing where needed, safety procedures and abuse handling.

Auth note: Supabase's default SMTP provider is limited to pre-authorized project team addresses and low send throughput. For the hackathon, create three confirmed fictional demo accounts via a trusted admin-only process, and use real email/password sign-in. If judges need signup, temporarily disable Confirm email *only on the isolated demo project*, state that emails are unverified, and re-enable confirmation/secure recovery before real use; alternatively prearrange authorized addresses or configure a tested free custom SMTP service. Do not introduce paid SMS or imply OTP works. Never put admin account secrets in front-end code, repository, screenshots or shared public demo docs.

---

## 4. Complete user journeys and state machine

### A. Customer journey
Landing → choose Hire ID → sign up/login → select location → choose a service → discover relevant workers (optional P1) → post task → receive offers → compare → accept one → track job → confirm completion.

Post form:
- service/subservice, short title, clear description
- city and neighborhood (manual fallback required)
- when: as soon as possible or selected date/time
- proposed budget (integer PKR; meaningful positive bounds)
- scope note: whether labor only or materials included
- preview, confirm, success state

Offer card: worker display name, skill, distance estimate, self-reported experience, existing genuine review score if applicable, offer amount, proposed arrival window/note. Workers set their own prices; no fabricated recommended market rate or manipulated ratings. Customer can reject/ignore offers and select a single one. Make agreed scope and amount visible to both sides.

### B. Worker journey
Landing → choose Work ID → onboarding and skill selection → set service radius/availability → browse localized feed → open matching job → bid on amount → see submitted status → when chosen, see active job and agreed amount → mark work done → customer confirms → view completed history.

### C. Job state model

Draft (client-only) → OPEN → ASSIGNED → WORK_DONE → COMPLETED

- Customer can create OPEN job, cancel OPEN, or cancel ASSIGNED only under the documented demo policy. A cancellation reason is persisted when canceling an assigned job.
- Worker can place one active offer per OPEN job; edit/withdraw only their own while OPEN. Once accepted, offer and price are locked.
- Acceptance changes job from OPEN to ASSIGNED, records selected offer and worker, locks agreed price, marks other offers rejected (or derives their rejected state consistently).
- Only the assigned worker can mark WORK_DONE; only owning customer can confirm COMPLETED.
- CANCELED is terminal. COMPLETED is terminal. No arbitrary direct client updates to status, assigned worker or agreed amount.
- Payment is offline and negotiated directly. Completion means both sides confirmed service, NOT that a payment was processed. Never display "paid" or "payment verified" without evidence.

**Optional:** Review only after completion, once per owning customer per completed job. Two-way reviews and disputes belong to later stages. Optional private chat becomes available only to the assigned participants; first use the shared job detail and timeline if time is tight.

---

## 5. Product screens, navigation and behavior

### Public and auth routes
- / — editorial hero, location selector, hire/work calls to action, popular services, explain how it works, worker opportunity section.
- /services — search/filter by category and language; a card opens request creation or the relevant results.
- /auth — two account options, sign in/sign up, meaningful errors.
- /onboarding — role-specific forms, validation, progress and submit.
- /privacy — concise prototype privacy and location disclosure.

### App routes
- /hire — recent jobs, local search, "Post a job", actionable offer counts.
- /hire/post — task form and success redirect.
- /hire/jobs — open/assigned/completed/canceled list and filters.
- /hire/jobs/:id — offers and acceptance, shared status timeline.
- /work — availability switch, nearby jobs, filters, honest work summary.
- /work/jobs/:id — detail, budget, estimated distance, offer form.
- /work/offers — own bids and statuses.
- /work/active — assigned, ready-to-confirm, completed tasks.
- /profile — own public profile fields, preferences, city/neighborhood and language.
- /messages (P1) — assigned participants only.
- Unknown route — intentional 404 route with recovery link (not a top-level static 404.html if relying on Cloudflare SPA fallback).

On desktop: app shell with role-specific side navigation, location/language/profile header; spacious content, useful right-side context panel on job detail. On phone: compact header, bottom navigation with 3–5 meaningful items, full-screen job/offer interactions, sticky primary button where useful, safe-area padding. Forms stack to one column. No horizontal overflow, tiny tap zones or hover-only controls.

Every screen needs loading, error, empty, successful and disabled/loading-on-submit states; no dead links, placeholders masquerading as functions, endless spinners, or alert() dialogs.

---

## 6. Brand and interface direction

Design a distinctive **Pakistani-inspired contemporary editorial marketplace**. The concept is "the dignity of work meets modern neighborhood discovery," not generic SaaS, a copied ride-hailing app, or a restaurant brand.

**Identity:** A simple circular warm-gold roti with a single visible semicircular bite removed from the upper-right edge and subtle toasted speckles. Build an original scalable vector mark for favicon/app lockup; use roti silhouette, no anthropomorphic cartoon unless specifically chosen. Wordmark "rozi roti" in bold type; Urdu روزی روٹی in the bilingual lockup. Logo must work at 16px, 32px and monochrome.

**Palette (starting tokens, verify contrast):**
- cream background #FFF8ED
- deep ink #172722 (primary text)
- dark emerald #14543F (primary buttons)
- roti gold #F5BD68 (brand and highlights, dark text)
- warm clay #A5402B (secondary emphasis, check contrast)
- soft sage #E5EEE3, neutral border #E7DFD2
- white surface #FFFFFF; error and focus colors distinct from brand.

**Type:** a self-hosted Latin sans (e.g. Manrope or Plus Jakarta Sans); Urdu use a clear Noto Sans Arabic interface font with appropriate shaping, or Noto Nastaliq Urdu for limited large brand/editorial headings. Check actual Urdu glyphs and line heights. Keep body readable. Support system-font fallback. Avoid heavy font downloads.

**Visual system:** oversized left-aligned hero typography (desktop approximately 64–76px; mobile fluid 36–44px), substantial whitespace, strong two-column hero with authentic service-worker visuals, large category images or consistent illustrations, editorial panels with bolder shapes, minimal tasteful animations (150–250ms and reduced-motion option), consistent icons. Use original or licensed images; no fake worker endorsements, no copyrighted logos. Realistic locally relevant imagery for the hero; optimize local WebP assets and retain source/usage credits.

**Landing hero:** "Good work starts nearby." / اچھے کام کی شروعات آپ کے محلے سے
Subcopy: "Find local skilled people, agree on a price, and get things done — or find your next earning opportunity."
Buttons: "Find a worker" and "Find work".
Location pill: "Choose your area" or user-selected area.
Service grid: 8 featured categories plus "View all services". Don't display unverified statistics or decorative charts.

**Marketplace feel:** filter chips for skill/radius/status and a useful map/list choice only if implemented; a visually refined card hierarchy with title, service icon, budget, location/distance, and action. Work profile sections provide genuine data, not invented badges. Shared timeline shows actual state changes. Use color + text/icon, not color alone.

**Responsiveness:** test 360, 390, 768, 1024 and 1440px; full desktop and usable thumb-centered mobile. Minimum practical 44px primary tap targets, keyboard focus, labeled fields, semantic headings, buttons and landmarks; contrast test.

---

## 7. Bilingual UX (not simply a translation button)

Use i18next/react-i18next with English and Urdu dictionaries under locales/en.json and locales/ur.json. The chosen language persists in localStorage as a preference (not as an auth token); sync to profile where appropriate.

- At language change set document.documentElement.lang and .dir to en/ltr or ur/rtl. No reload required.
- Translate every interface string: buttons, labels, validation errors, empty/loading states, status names, service names, navigation, notifications and accessibility labels.
- CSS logical properties: margin-inline, padding-inline, inset-inline; flex/grid align properly. Direction-sensitive arrows mirror; logos and universal symbols do not.
- Use line-height generous enough for Urdu scripts, no clipped diacritics. Check mobile Urdu forms and tables.
- Format budgets using Pakistani rupees (PKR/Rs), explicit currency. Use Intl for dates/number formatting; maintain natural input direction for emails, amounts, phone-like fields.
- Do not machine-translate user-entered job descriptions as if authoritative; retain original English or Urdu text and optional labeled translation later.

Examples:
- Hire / کام کروائیں
- Work / کام تلاش کریں
- Nearby jobs / قریب موجود کام
- Post a job / کام کی درخواست دیں
- Electrician / بجلی کا کاریگر
- Plumber / پلمبر
- Make an offer / قیمت کی پیشکش کریں
- Accept offer / پیشکش قبول کریں
- Assigned / کام سونپ دیا گیا
- Completed / مکمل
- Location permission denied / مقام تک رسائی نہیں دی گئی
- No nearby jobs / قریب کوئی کام دستیاب نہیں

Have a fluent Urdu reader review wording and tone before public release.

---

## 8. Technical architecture and zero-budget stack

| Layer | Selected approach | Why |
|---|---|---|
| Frontend | React + Vite + TypeScript | Fast builds, static deployment, fewer moving parts than SSR |
| Routing | React Router | Role-specific routes and deep links |
| Styling | Tailwind CSS or well-organized CSS + reusable accessible components | Fast custom visual system; choose one approach and do not mix competing kits |
| UI accessories | lucide-react icons; React Hook Form + Zod | Consistent icons, meaningful validation |
| Server data | Supabase JS + TanStack Query (if useful); simple feature hooks if deadline tight | Data fetch/refetch and consistent cache invalidation |
| Backend | Supabase hosted Postgres, Auth, REST/RPC, Row Level Security | Real multi-user system without paying for a separate server |
| Geospatial | PostGIS + geography points and GiST indexes; browser Geolocation | Server-side radius search, no paid map API |
| Map | Optional Leaflet + policy-compliant OSM raster tiles or suitable provider | Avoid mandatory external map dependency, always retain list view |
| Hosting | Cloudflare Pages free, GitHub repo integration, HTTPS | Deploy static SPA on free pages.dev URL |
| Version control | Git + GitHub | Checkpoints, auditable code, rollback |
| Testing | Vitest + Playwright or manual two-browser test | Critical path, permission boundaries, responsive checks |
| IDE | Google Antigravity | Plan, implement by phase, inspect diffs, browser validation |

Supabase Free currently documents 500 MB database, 50,000 MAU, 1 GB storage and two active free projects; project pausing after inactivity and usage limits apply. Cloudflare Pages Free documents 500 builds/month, one concurrent build and a 20-minute build timeout. Use only free tiers, no paid add-ons or domain; design for demo usage not production scale. Vercel Hobby terms limit use to personal/noncommercial projects; avoid relying on it for a later commercial marketplace. Using Cloudflare for this project also reduces deployment learning time if you are familiar with it.

No REST microservice, separate express backend, Redis, Docker, Kafka, Kubernetes, paid geocoding API, or AI API needed. Third-party IDE AI quotas are separate from your website's hosting costs. Zero monetary spend does not guarantee unlimited resources or permanent availability.

### Request path

Browser (React SPA) → Supabase Auth session → Supabase PostgREST / RPC → PostgreSQL + RLS + PostGIS.
Cloudflare Pages serves hashed static assets and index.html. Browser location selection calculates/queries nearby jobs. Database enforces role and ownership; UI guards alone are never the security boundary.

### Environment variables

VITE_SUPABASE_URL=...
VITE_SUPABASE_PUBLISHABLE_KEY=...
Use the actual publishable key (or supported legacy anon key if needed) intended for browsers. Only those public values belong in the client environment. Put placeholders in .env.example; ignore .env.local, credentials and auth admin tokens. Never expose service_role/secret keys. Use one dedicated non-production Supabase project for the hackathon; don't connect to existing university or other project databases.

---

## 9. Repository layout

    rozi-roti/
      README.md
      .env.example
      .gitignore
      package.json
      vite.config.ts
      index.html
      docs/
        product-spec.md
        build-status.md
        demo-script.md
        known-limitations.md
        data-dictionary.md
      public/
        favicon.svg
        brand/
        images/
      src/
        main.tsx
        app/
          App.tsx
          router.tsx
          providers.tsx
        components/
          ui/
          layout/
          brand/
        features/
          auth/
          onboarding/
          catalog/
          location/
          hire/
          work/
          jobs/
          bids/
          reviews/
        lib/
          supabase.ts
          database.types.ts
          formatting.ts
          validation.ts
        i18n/
          index.ts
          locales/
            en.json
            ur.json
        styles/
          globals.css
        tests/
      supabase/
        migrations/
          001_schema_extensions.sql
          002_rls_and_grants.sql
          003_marketplace_functions.sql
        seed.sql
      e2e/
        marketplace.spec.ts

Keep features modular but pragmatic. Never create empty scaffolding solely to look enterprise-grade. Use shared components, one canonical status enum, generated DB types where practical, no duplicate business logic, and migrations committed as code. Keep demo account creation in an admin-only documented setup outside browser runtime.

---

## 10. Database model and business rules

All IDs are UUID unless specified; use UTC timestamptz, foreign keys, appropriate not-null and length/range checks. Use integer minor units or whole PKR consistently; for this demo select whole PKR integer to avoid confusion. Canonical categories and status keys are English slugs; display labels are localized.

| Table | Key columns / concept |
|---|---|
| profiles | id = auth.users.id, immutable role (hire/work), public ref, display_name, preferred_language, created_at; own settings only |
| worker_profiles | user_id PK/FK, bio, years_experience, available, city_id, area_id, approximate service_point geography(Point,4326), radius_km bounded, created_at |
| cities | id, slug, name_en, name_ur, active |
| areas | id, city_id, name_en, name_ur, approximate center geography, active |
| categories | id, slug, name_en, name_ur, icon_key, active, sort_order |
| services | id, category_id, slug, name_en, name_ur, active |
| worker_skills | worker_id, service_id, composite PK |
| jobs | id, customer_id, service_id, title, description, city_id, area_id, approximate job_point, scheduled_at nullable, offered_budget_pkr, scope/materials note, status, assigned_worker_id nullable, accepted_bid_id nullable, agreed_price_pkr nullable, created_at, updated_at |
| bids | id, job_id, worker_id, offer_pkr, eta/note, status, created_at, updated_at; unique job_id + worker_id |
| job_events | id, job_id, actor_id, event_type, safe metadata, occurred_at |
| reviews (P1) | id, unique job_id, reviewer_id, worker_id, rating 1–5, short comment, created_at |
| messages (P1) | id, job_id, sender_id, body, created_at; participants only |

Public job feed uses an explicitly restricted projection/RPC (title, service, budget, general area, approximate distance); no private profile data or raw auth emails. For the demo persist only approximate neighborhood points, not exact home coordinates. If precise addresses are ever required, put that data in a separately restricted table and only expose it after assignment.

**Integrity rules:** distinguish draft/open/assigned/done states, valid roles and transitions, price > 0, selected bid belongs to the same job and assigned worker, no own-job bid, one offer per worker/job, category/area consistency, availability and matching skill checks, only OPEN jobs can accept offers. Prevent orphaned users and make deletion/retention policy explicit. Index job status/city/service/created_at, bids by job and worker, skills by service, and geography via GiST as appropriate. Avoid stored fake aggregate earnings or review scores; query real completed data and label earnings as agreed totals, not verified payments.

### Important server-side functions

- create_profile(role, display_name, locale, ...): authenticated, create exactly one; prohibit changing role through ordinary update.
- create_job(...): only hire, bind customer_id to auth.uid(), force initial OPEN state and no selected worker; validate category, area and budget.
- nearby_jobs(lat, lng, radius_km, service?): authenticated work users only; return safe feed fields, matching skill(s), OPEN jobs, selected city/radius policy.
- place_bid(job_id, amount, note): authenticated worker, OPEN job, matching skills, own bid only, customer != worker; enforce bounded payload and amounts; upsert or explicit update if allowed.
- accept_bid(job_id, bid_id): transaction with row lock/conditional update, caller must own OPEN job, chosen offer must be active and belong to job, record price and assignment, close competing offers atomically, add event.
- transition_job(job_id, action): actor role/ownership/assignment/state checks; mark work done/confirm completed/cancel. Insert timeline event in the same transaction.
- Optional list_nearby_workers(...) returns only approved public display fields and approximate distance, never email or precise coordinates.

Use normal security-invoker where feasible. For any necessary SECURITY DEFINER functions, explicitly validate auth.uid(), role, ownership and state; fix search_path (empty or strictly controlled), schema-qualify objects, revoke EXECUTE from public/anon and grant only appropriate roles. Do not create broad elevated RPCs that bypass RLS without checks. Review migration order and test database-level access, not just UI.

### Access matrix

| Resource | Anonymous | Hire user | Work user |
|---|---|---|---|
| Category/city catalog | restricted read | read | read |
| Private profiles | none | self | self |
| Worker public projection | safe subset where allowed | read safe subset | self / safe subset |
| Jobs | none | own jobs | safe nearby OPEN feed; assigned own details |
| Bids | none | bids for own job | own bids |
| Job events | none | own job | assigned job |
| Reviews | safe public subset | only completed own job write | own public reviews/read |
| Messages | none | only assigned participant | only assigned participant |

Enable RLS and least-privilege table grants on every exposed table; deny by default. Column-specific restrictions or RPCs prevent clients from writing protected role, status, identity, assignment, price and event fields. Do not trust user-editable auth metadata for privileges. Test attempts using real valid user access tokens for both roles; never use service role to test RLS.

---

## 11. Location matching implementation

1. User chooses city/area on first visit or presses "Use my location". Prompt only on click, explain use.
2. Use navigator.geolocation.getCurrentPosition with timeout and success/error handling. On permission denied, insecure/unavailable or low-accuracy result, show manual city/area selector, no hard failure.
3. Use curated city areas/centers for the pilot. Selected city and neighborhood are human-readable and editable. Do not send a continuous location stream. Use actual device position transiently for search when authorized; persist approximate neighborhood point only with consent.
4. Match jobs by OPEN status and worker skills; radius chips 5/10/25 km, default 10 km. Workers can choose their service radius and availability. Customer browsing filters category + local coverage.
5. Store geography(Point,4326), create GiST indexes, use ST_DWithin(query_point, stored_point, radius_km * 1000) then ST_Distance for sorting. Point creation uses longitude first, latitude second. Validate latitude [-90,90], longitude [-180,180], allowed radius. Rounded distance is an estimate from the selected point/area, not a road distance or live ETA. No need for route API.
6. Order closest first; newest as tie-breaker, page results. Other allowed sort options: newest or budget. No promoted/ranking bias in prototype.
7. If no results, offer expand radius/change category or post request; do not silently show unrelated jobs.

**Mandatory fallback:** If PostGIS setup is genuinely blocked, implement validated Haversine straight-line distances over a bounded result set (same city + skill + OPEN), with server RLS and approximate location only. Document as MVP limitation; never fake a distance. Map is P1; a strong nearby list proves matching without relying on tiles.

**Map rules:** Leaflet can display policy-compliant OSM tiles for low-volume demo traffic. Show OpenStreetMap attribution; no bulk downloads or scraping, caching per policy, no promise of uptime or unlimited use. Do not use public Nominatim for autocomplete or send private locations; its shared public service is rate-limited. Prefer curated areas and GPS, so core app works without any geocoding API.

### Pilot and seed scenario

Use a few plausible named areas in the same pilot city, manually verify coordinates with trusted sources or map, and label synthetic data as demo. For a demonstration, make two seeded Work accounts both qualified for electrician tasks and located within the radius. Add another work category/area to show filters and outside-radius exclusion. No invented reviews or statistics.

---

## 12. Security, reliability and privacy acceptance

- Ownership and roles enforced in SQL/RPC, plus front-end route guard with loading state; role check cannot be overridden through localStorage.
- Validate all inputs on client and server; do not render raw HTML from descriptions. Bound text sizes, prices and radius. Prevent double submissions while a request is pending.
- Test auth session reload, sign out and direct URL access. Clear role-specific query caches on sign-out.
- Do not put service role/API secrets, private contact, precise location, CNIC or actual emails into seeded/public data.
- No permanent universal demo password; provide isolated disposable credentials privately as competition rules allow. Reset test data after demonstration, restrict public signups if needed.
- HTTPS production hosting, explicit privacy notice, optional location. Report abusive listings and provide legitimate safety warning. Prototype not verified for public hiring.
- Limit request payload and image sizes; P0 avoids user uploads. If adding Storage, use restricted bucket/policies and media type/size validation.
- Index searchable fields; pagination; request error/timeout handling; avoid unnecessary polling and huge assets. Query invalidation/refresh works across browser sessions. Add constrained realtime subscription only after core flow works and necessary RLS is tested.
- Basic security headers appropriate for static app; ensure any CSP explicitly permits legitimate Supabase connection/assets and test it instead of blindly copying a complex configuration. Geolocation must not accidentally be blocked.
- Save migration files and seeded synthetic data; free tier lacks automatic production-quality backup. Treat free hosted project as disposable demo, not production infrastructure.

---

## 13. Execution timeline (relative, ~12 hours of focused work)

**Hard rule:** get a live URL early and protect submission time. If deadline is closer, compress P1 and visual refinements; never sacrifice end-to-end flow or isolate-data security.

| Phase | Estimate | Work and exit gate |
|---|---:|---|
| 0 — setup | 30–45 min | Confirm rubric/cutoff, create GitHub repo and dedicated Supabase project, open Antigravity workspace, initialize Vite React TS, install dependencies, first build/commit |
| 1 — early deployment + design foundation | 75–90 min | Deploy startup shell to Cloudflare early; logo, design tokens, routes, responsive public landing, role selector, Urdu/English + RTL foundation |
| 2 — real database + auth | 90–120 min | Migrations, RLS/grants/RPC skeleton, auth/onboarding, real demo users; roles survive reload, unauthorized access denied |
| 3 — vertical slice | 120–150 min | Create job → worker feed → make bid → hire accepts → work done → customer completes. Use one service and real two-session data. Acceptance concurrency and ownership verified |
| 4 — location and catalog breadth | 60–90 min | City/area seed, GPS fallback, real approximate distances, skill/radius filtering, expanded catalog and empty states; outsider job excluded |
| 5 — polish | 75–90 min | Full bilingual coverage, desktop/mobile fit, skeleton/error/empty states, offer cards and timeline; add one P1 feature only if all P0 green |
| 6 — QA + deployment | 90 min | Build/lint/typecheck/tests; two-session replay, security-negative checks, Urdu mobile, hosted deep links; verify live URL in incognito |
| 7 — submission | 45–60 min | Freeze main; record demo, README, problem/solution/pitch, check portal rules, submit URL, repo/video/screenshots and confirm receipt |

Target a functional build early (Phase 3), keep 2–3 hours reserve before the submission cutoff for broken deployment, auth surprises and video upload. By 10 PM PKT stop adding features. The estimates are goals, not promises; if time slips, skip wholesale redesign, maps, messaging, reviews, admin dashboards, and analytics. Never describe unfinished features as implemented.

**If only 5–6 hours remain:** 25 min setup/deploy, 45 min design shell + i18n, 60 min auth/schema, 100 min core transaction, 45 min radius/manual area + basic Urdu/mobile, 45 min test/deploy, 30 min submission. Seed 3 demo accounts; no P1.

---

## 14. Antigravity operating playbook (copy-paste prompts)

### Before asking the agent to code

Create the project folder, save this entire plan as docs/product-spec.md, initialize a Git repository, and open that folder in Antigravity. Check the latest IDE/codelab instructions for browser testing and workspace rules. Antigravity's current IDE browser tooling supports explicit /browser commands in compatible local workspaces with Chrome. Use a local or remote-supported workflow appropriate to your installation.

In the workspace rules UI, add the following (or use the supported workspace rule file location for your Antigravity version):

    You are developing Rozi Roti, a hackathon project. Treat docs/product-spec.md as product truth.
    Keep scope to P0 until every critical end-to-end flow is verified.
    Use React/Vite/TypeScript, Supabase Auth/Postgres/RLS/RPC, and Cloudflare Pages.
    Maintain original brand design, meaningful Urdu RTL + English LTR, responsive desktop and mobile.
    Do not copy an existing app's UI. Do not invent verified workers, ratings, payments or statistics.
    Do not add paid services, unnecessary dependencies, secrets, or a second backend.
    Use migrations and strict RLS; validate ownership and state server-side. Never expose service_role.
    Every phase must run build/lint/type checks and demonstrate its acceptance criteria.
    Keep docs/build-status.md current: implemented, verified, blockers, next phase, limitations.
    Before destructive commands, database resets, credential changes, git push/force push, or deployment, explain and request user review as appropriate.
    Work in small diffs; avoid broad rewrites of verified code. Deliver exactly the selected phase.

**Prompt 0 — project analysis and initialization**

    Read docs/product-spec.md and workspace rules completely. Give a short implementation plan and precise files to create.
    Initialize Vite React TypeScript, chosen styling, React Router, i18n, lint/typecheck/build scripts, basic test setup.
    Use .env.example and never commit .env.local. Create docs/build-status.md and mark only actual completed tasks.
    Run npm run build and lint/typecheck; provide evidence, not a claim. Stop before starting Phase 1.

**Prompt 1 — visual foundation**

    Implement Phase 1 only. Create original bitten-roti mark, cream/emerald/gold design tokens, original editorial landing,
    role selection, route shells, reusable buttons/cards/forms, localization and genuine English/Urdu RTL.
    Plan mobile bottom nav and desktop sidebar; use local optimized licensed/original imagery and no fake trust metrics.
    Critical: working navigation, search/empty UI states, mobile 390px, desktop 1440px, Urdu direction.
    Run checks, inspect browser screenshots, fix clipping and layout issues, update build-status.

**Prompt 2 — auth and data**

    Implement Phase 2. Design/apply versioned schema, seed catalog and cities/areas for the isolated demo DB,
    restrictive RLS and grants, immutable role, real Supabase Auth session, onboarding, logout and route protection.
    Do not ask for or expose service-role key in the frontend. Explain any Supabase dashboard actions I must perform.
    Use demo accounts confirmed through an admin-only path; do not depend on SMS or default SMTP.
    Verify both roles and forbidden access using actual user sessions, record test results and build status.

**Prompt 3 — real marketplace**

    Implement exactly Phase 3. Complete a live vertical slice across two browser sessions:
    Hire posts an electrician job with budget → Work sees it → Work submits offer → Hire accepts atomically →
    Work marks work done → Hire confirms completion. Build status timeline and offer comparison.
    Enforce all actor/ownership/role/state checks in SQL/RPC, validate inputs and reject double assignment.
    Use real DB data; no localStorage-based fake backend or hard-coded success. Test negative and happy paths.
    Build/typecheck/lint/test, update build-status and list remaining work.

**Prompt 4 — nearby matching and catalog**

    Implement Phase 4. Browser permission-based geolocation; manual city/area fallback; curated pilot centers;
    PostGIS radius filter, approximate distance, skill matching, nearest sort and empty state. Verify no exact address leaks.
    Add broad data-driven service taxonomy and English/Urdu category search. Demonstrate near, far and denied-permission cases.
    Do not add a mandatory map or paid geocoder. Build and test. Update build-status.

**Prompt 5 — UI polish and tests**

    Audit all live routes in English and Urdu at 360, 390, 768, 1024 and 1440px. Complete missing real strings,
    keyboard navigation, focus, form labels, readable Urdu, contrast, loading/error/empty states and mobile safe areas.
    Remove dead actions and false data. Run lint, typecheck, build, unit tests, and two-session E2E.
    Prioritize bugs over new features. Only implement an explicitly selected P1 feature if P0 criteria pass.

**Prompt 6 — release**

    Compare the complete repo to docs/product-spec.md; list passed and failed acceptance checks honestly.
    Prepare Cloudflare Pages production build: npm run build, dist, public Supabase env values, client routing fallback,
    verified HTTPS, direct route reloads, location permission, two accounts, real DB transaction.
    Produce README, demo script, known limitations and submission assets checklist. Do not claim deployment until live URL verified.
    Do not change features after release freeze without a critical bug and a new validation run.

**After each phase:** inspect diffs, run your own local app, review the database migration, test the declared gate, then checkpoint with a Git commit. Never blindly run an agent's destructive SQL or authorize secrets in prompts. For the next phase send the exact prompt plus current blockers, not the whole conversation. If agent drifts, tell it to review docs/build-status.md and fix the specific failure.

---

## 15. Setup, deployment and testing checklist

### Setup commands (user runs in Antigravity terminal; check Node requirements for installed Vite)

    node --version
    npm --version
    git --version
    npm create vite@latest rozi-roti -- --template react-ts
    cd rozi-roti
    npm install
    npm install react-router-dom @supabase/supabase-js i18next react-i18next lucide-react zod react-hook-form
    npm run dev
    npm run build

Add styling tooling according to the selected Tailwind/CSS version, and test tooling only as needed. Pin the lockfile. Don't request an unnecessary commercial AI integration. Configure scripts for lint, typecheck and tests; adapt exact commands to package.json.

### Supabase manual setup

- Create dedicated free project, select appropriate available region, record Project URL and publishable key.
- Review migration files before execution; apply in sequence with SQL editor or Supabase CLI migration workflow. Ensure tables, functions, seed catalog, RLS and grants applied to intended project only.
- Configure email/password and demo account strategy; create confirmed Hire plus two Work accounts securely.
- Add corresponding profile rows/skills using authenticated onboarding or a one-time trusted admin procedure. Do not create arbitrary auth.users records with insecure SQL.
- Verify RLS using authenticated browser sessions; apply only narrowly reviewed fixes.
- Set Auth site URL/allowed redirect URLs to localhost and the exact deployed HTTPS app origin where relevant.

### Cloudflare Pages manual setup

- Commit and push repo to GitHub after reviewing secrets.
- Cloudflare dashboard → Workers & Pages → create/import Pages project → connect GitHub.
- Production branch main; build command npm run build; output directory dist; choose Node version matching local supported toolchain, configure public VITE_* env vars before build.
- Pages falls back to root index.html for SPA routes when no top-level static 404.html exists; test deep links directly. Do not put server secrets in build vars accessible to SPA.
- Deploy; open provided pages.dev URL in incognito. Test sign-in, real read/write, manual location, GPS HTTPS, nested route reload and Urdu. Update Supabase auth redirects if needed.
- Final version tag or commit noted in README; retain last working deployment. If free provider setup fails, choose another genuinely permitted free static host and verify URLs/env/deep links. Do not switch the architecture late.

### Critical test matrix

| Test | Expected outcome |
|---|---|
| Hire signup/sign-in; worker signup/sign-in | Real sessions; correct distinct roles on reload |
| Signed-out direct dashboard URL | Redirect without data exposure |
| Work attempts create_job / Hire attempts bid | SQL/RPC rejects |
| Job create invalid budget or missing title | Helpful errors; invalid row not created |
| GPS denied or timeout | Manual location still supports real distance query |
| Nearby, outside radius, wrong skill/city | Only valid matched jobs visible |
| Work creates offer / changes while OPEN | Correct database value, hire can fetch it |
| Non-owner accesses job/offers directly | Forbidden or empty result with safe UX |
| Two bids accepted concurrently | At most one accepted and one assigned worker |
| Bid from wrong job, worker tries own job | Reject |
| Unassigned worker marks work done | Reject |
| Assigned worker marks done, owning hire confirms | Correct terminal state; timeline accurate |
| Retry/reload and sign-out | No duplicate action, no wrong-user cached data |
| Urdu 390px + 1440px, LTR/RTL switch | All visible text, controls, directions make sense |
| Slow network / failed request | Meaningful feedback and retry, no misleading success |
| Live HTTPS nested route refresh | Loads correct route and geolocation can request consent |

Record actual commands, browser screenshots and pass/fail outcomes. Do not report a test passed if no test was run.

---

## 16. Hackathon submission and demo narrative

**Deliverables:** deployed URL; GitHub repository (visibility per rules); clear README with problem, scope, stack, setup, architecture, demo account access per rules, honest limitations; short demo video if requested; screenshots at desktop and mobile; pitch/slides if required. Confirm portal receipt and link availability. Never upload real credentials or personal data.

**3-minute demo:**
- 0:00–0:25 — show the core problem and mission (PBS statistic qualified correctly).
- 0:25–0:50 — show the bitten-roti brand, bilingual home page and a city/area selection.
- 0:50–1:20 — customer signs in, posts an electrician request at illustrative Rs 1,200.
- 1:20–1:50 — worker signs in in another session, sees the nearby matching job and offers Rs 1,400; other worker submits another price if practical.
- 1:50–2:15 — customer compares and accepts one offer. Worker sees assigned job.
- 2:15–2:35 — worker marks work done; customer confirms completed; actual transaction state shared and persisted.
- 2:35–2:55 — switch to Urdu on mobile viewport; show manual location fallback and design.
- 2:55–3:00 — "Work close to home. More opportunities, more choice." State that this is a pilot prototype with offline payment and no identity verification yet.

Use sample bids for demonstration, not recommendations or market rates. Record fallback walkthrough video before last deployment changes in case network or judge authentication fails. If live demo fails, explain limitations honestly, never present seeded scripted UI as actual live functionality.

### Judge-facing one-paragraph pitch

Rozi Roti (روزی روٹی) makes local work easier to find and hire in Pakistan. A customer posts a job and proposes a budget; nearby independent workers can submit a price, and the customer chooses the offer that fits. The bilingual English/Urdu web platform connects local skills with neighborhood demand, supports accessible desktop and mobile experiences, and uses an extensible service catalog instead of one service vertical. Our prototype demonstrates real account separation, nearby matching, negotiated offers and job completion, with privacy-conscious location handling. We aim to create better opportunities for workers and more transparent choice for customers; these outcomes will be measured during a future neighborhood pilot.

### After hackathon (not tonight)

Pilot worker recruitment & user interviews → identity/trade verification & moderation → private chat and contact controls → abuse/disputes/insurance and regulated-work policy → secure notification/recovery → payments only after compliance and fee research → accessibility/usability validation → scale cities, verified supply, observability, backup and cost control.

---

## 17. Research and official references

Research reviewed on the planning date; terms, free quotas and UI paths can change. References support factual constraints and competitive context, not the projected roadmap.

1. Pakistan Bureau of Statistics, Labour Force Survey 2024–25 Annual Report, Table 4.15 (21st ICLS): https://www.pbs.gov.pk/wp-content/uploads/2020/07/LFS-2024-25-Annual-Report.pdf#page=87
2. Mahir Company FAQ and marketplace/partner context: https://mahircompany.com/faqs and https://mahircompany.com/about-us
3. Kam Kaj service model and customer flow: https://www.kamkaj.pk/ and https://www.kamkaj.pk/howitworks
4. inDrive's fare offer and counteroffer model: https://indrive.com/en-pk/help/passengers/how-fares-are-calculated
5. Supabase free pricing and limitations: https://supabase.com/pricing
6. Supabase SMTP constraints: https://supabase.com/docs/guides/auth/auth-smtp
7. Supabase password auth: https://supabase.com/docs/guides/auth/passwords
8. Supabase row level security: https://supabase.com/docs/guides/database/postgres/row-level-security
9. Supabase PostGIS: https://supabase.com/docs/guides/database/extensions/postgis
10. Browser geolocation and permission/HTTPS: https://developer.mozilla.org/en-US/docs/Web/API/Geolocation
11. OpenStreetMap raster tile policy: https://operations.osmfoundation.org/policies/tiles/
12. Nominatim public geocoding policy: https://operations.osmfoundation.org/policies/nominatim/
13. Cloudflare Pages free limits: https://developers.cloudflare.com/pages/platform/limits/
14. Cloudflare Pages SPA serving behavior: https://developers.cloudflare.com/pages/configuration/serving-pages/
15. Vite static deployment: https://vite.dev/guide/static-deploy.html
16. Vercel terms (Hobby personal/noncommercial restriction): https://vercel.com/legal/terms
17. Antigravity IDE official codelab: https://codelabs.developers.google.com/getting-started-agy-ide
18. Antigravity IDE local browser: https://antigravity.google/docs/ide/browser/
19. Antigravity rules: https://antigravity.google/docs/rules/?tab=ide
20. Noto Nastaliq Urdu: https://fonts.google.com/specimen/Noto+Nastaliq+Urdu

**Planning limitations:** This is a detailed implementation specification, not existing code or a deployed/tested application. Pilot city, brand colors, pricing interaction, role separation, feature priorities, staffing assumptions and schedule are proposed product decisions. No actual hackathon rubric or portal has been inspected, so tailor submission instructions to its rules. No system has been built, provisioned or accessed as part of this plan.
