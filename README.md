<div align="center">

<img src="public/favicon.svg" alt="Rozi Roti bitten-roti logo" width="92" height="92">

# Rozi Roti.

**Good people. Nearby.**

A local services marketplace connecting Pakistani communities with skilled workers — making it easier to find help and earn a living.

[![Live website](https://img.shields.io/badge/Explore-Rozi%20Roti-3044EE?style=for-the-badge)](https://roziroti.pages.dev/)
[![Aspire Hackathon](https://img.shields.io/badge/Aspire-Hackathon%202026-DBF86D?style=for-the-badge&labelColor=161822)](https://roziroti.pages.dev/)

[![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=white&labelColor=161822)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Supabase](https://img.shields.io/badge/Supabase-3FCF8E?logo=supabase&logoColor=white)](https://supabase.com/)
[![Cloudflare Pages](https://img.shields.io/badge/Cloudflare-Pages-F38020?logo=cloudflare&logoColor=white)](https://pages.cloudflare.com/)

[Overview](#overview) · [Features](#features) · [How it works](#how-it-works) · [Tech stack](#tech-stack) · [Getting started](#getting-started) · [Roadmap](#roadmap) · [Team](#team)

</div>

---

## Overview

Finding a reliable electrician, plumber, mechanic or other skilled worker often depends on word of mouth. At the same time, independent workers can struggle to reach customers outside their immediate network.

Rozi Roti brings local discovery, direct communication and job-based reviews into one bilingual marketplace. Customers can find workers by service and location; workers can build a public profile, manage availability and discuss work directly with customers.

**Explore the website:** [roziroti.pages.dev](https://roziroti.pages.dev/)

Built for the **Aspire Hackathon 2026**, with Karachi as a demonstration market and a vision to expand across Pakistan.

## Features

| For customers | For workers |
| --- | --- |
| Browse public profiles without signing in | Progressive onboarding and worker dashboard |
| Search in English, Urdu and Roman Urdu | Publish services, experience and service coverage |
| Filter by location, category and availability | Edit profile photos, portfolio and optional public shop location |
| Compare workers and completed-job ratings | Accept or decline incoming requests |
| Send a request and discuss work in private chat | Start and complete work directly from chat |
| Rate completed work | Automatically become available again when work is done |

### Designed for local communities

- **Bilingual experience:** English and Urdu, with right-to-left layout and persistent language selection.
- **Local search:** Deterministic keyword matching for common phrases such as `pankha kharab hai`, `دروازہ بنوانا ہے` and `washing machine repair`.
- **Accessible communication:** Text, photos and voice notes, with an optional text-first communication preference shared with conversation partners.
- **Location flexibility:** Manually curated city and area selections, whole-city worker coverage, custom landmarks and approximate GPS matching for supported cities.
- **Responsive interface:** Desktop and mobile layouts, original bitten-roti emblem and cinematic opening.
- **Safety controls:** Participant-restricted messages, reporting, blocking, role-based admin tools and account management.

## How it works

```mermaid
flowchart LR
    A[Find a worker] --> B[Send request]
    B --> C{Worker accepts?}
    C -->|No| D[Request closed]
    C -->|Yes| E[Discuss in chat]
    E --> F[Worker starts work]
    F --> G[Worker marks work done]
    G --> H[Customer leaves rating]
    F -.-> I[Worker unavailable]
    G -.-> J[Worker available]
```

Accepting a request only opens discussion. Customers and workers agree on the work, price and location in chat; a separate agreement form is not required. An explicit start action makes the worker unavailable for new jobs. Completion restores availability and prompts the customer to rate the service.

Rozi Roti does not process payments in the current release. Payment arrangements are made directly between customers and workers.

## Tech stack

| Layer | Technologies |
| --- | --- |
| Frontend | React, TypeScript, Vite |
| Styling & motion | Tailwind CSS, GSAP, Lucide icons |
| State & validation | React Context, TanStack Query, React Hook Form, Zod |
| Localization | i18next, React i18next, English LTR / Urdu RTL |
| Backend | Supabase Auth, PostgreSQL, transactional RPCs |
| Messaging & media | Supabase Realtime, Storage, signed URLs |
| Deployment | Cloudflare Pages |
| Testing | Vitest, Testing Library, Playwright, PGlite, Oxlint |

### Architecture

```mermaid
flowchart TD
    U[Desktop / mobile browser] --> F[React application]
    F --> A[Supabase Auth]
    F --> R[Transactional RPCs]
    R --> D[(PostgreSQL + RLS)]
    F --> T[Supabase Realtime]
    F --> S[Supabase Storage]
    D --> T
    H[Cloudflare Pages] -. serves app .-> F
```

The backend enforces role permissions, private conversation access, worker availability and booking transitions. Customer reviews are restricted to completed jobs, with one review per booking.

## Design identity

| Electric Blue | Electric Lime | Porcelain White | Primary Ink |
| --- | --- | --- | --- |
| `#3044EE` | `#DBF86D` | `#F6F6F1` | `#161822` |

The original bitten-roti mark replaces the first “o” in the wordmark. The visual identity combines locally bundled typography, a bold color palette and motion that carries the logo into the navigation. Urdu layouts preserve the Latin wordmark's orientation.

## Getting started

Clone the repository and install dependencies:

```bash
git clone https://github.com/hamailiqbal2006/RoziRoti.git
cd RoziRoti
npm ci
```

**For development and safe exploration**, copy `.env.example` to `.env.local` and add:

```env
VITE_ROZIROTI_DEMO=1
```

```bash
npm run dev
```

Demo mode uses local browser persistence and clearly labeled sample profiles. It is not connected to live customer records.

### Connect a dedicated Supabase project

The frontend defaults to the dedicated Rozi Roti hosted project unless overridden. To use your own isolated backend, configure both browser-safe values in `.env.local` and disable demo mode:

```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

Apply **all** SQL migrations in [supabase/migrations](supabase/migrations) in filename order to a dedicated project. Configure Auth confirmation, callback URLs, storage and email delivery before enabling public registration.

Never commit service-role credentials, SMTP secrets, private CAPTCHA secrets or other administrative keys. Browser publishable keys are public by design; server-side authorization remains essential.

See [authentication launch notes](docs/launch-auth.md) for email/SMS setup, rate limits, CAPTCHA and session management.

### Quality checks

```bash
npm run typecheck
npm run lint
npm test
npm run test:db
npm run build
# Optional browser smoke tests (local demo)
npx playwright install chromium
npm run test:browser
```

The database test applies migrations in an isolated PGlite environment. It does not exercise actual hosted email/SMS delivery. See [build status](docs/build-status.md) for recorded checks and outstanding verification tasks.

### Deployment

Cloudflare Pages serves the Vite production build:

- Build command: `npm run build`
- Output directory: `dist`
- Configure browser-safe environment values and the SPA route fallback.

## Project structure

```
RoziRoti/
├── public/              # Brand assets, SEO and hosting configuration
├── src/
│   ├── components/      # Shared interface and brand components
│   ├── context/         # Application state
│   ├── i18n/            # English and Urdu localization
│   ├── pages/           # Marketplace, worker, chat and account screens
│   └── services/        # Marketplace data providers
├── supabase/
│   ├── migrations/      # Database schema and authorization logic
│   └── templates/       # Authentication email templates
├── scripts/             # Verification scripts
└── docs/                # Build and launch documentation
```

## Roadmap

| Status | Capability |
| --- | --- |
| Implemented in MVP | Local search, bilingual interfaces, customer/worker accounts, private chat, job lifecycle, ratings and profile management |
| Prepared, provider setup required | Phone-only SMS verification, branded email delivery, server-side anti-abuse configuration |
| Planned | CNIC verification and police character certificate verification |
| Future expansion | Broader locality coverage, support operations, stronger trust mechanisms and optional monetization |

Identity and police-certificate verification are not active; the current interface marks them as coming soon and does not collect those documents. Account deletion requests currently require manual fulfillment. Live authentication delivery, final device QA and operational/legal review remain release checks.

## Team

**Aspire Hackathon 2026**

| Name | Role |
| --- | --- |
| Hamail Iqbal | Team Leader |
| Fahad Ali | Team Member |
| Abdul Rehman | Team Member |
| Sarmad Nadeem | Team Member |

---

<div align="center">

**Local skills. Real opportunities.**

[Visit Rozi Roti](https://roziroti.pages.dev/) · [Report an issue](https://github.com/hamailiqbal2006/RoziRoti/issues)

</div>
