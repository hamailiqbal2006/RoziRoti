# Rozi Roti authentication launch

Supabase Auth is the identity and session authority. Existing email accounts continue to use email and password. New signups require a Pakistani mobile number, normalized to +92. An email account's contact number is not evidence of phone ownership.

## Phone-first authentication
1. Choose and configure a supported SMS provider on the dedicated Rozi Roti project's Authentication > Sign In / Providers > Phone screen. Provider delivery charges and Pakistan coverage must be approved before live activation.
2. Configure CAPTCHA, rate limits and provider spending limits. Never expose provider credentials or service-role keys in Vite settings or Git.
3. Set VITE_PHONE_AUTH=1 in the frontend build. Test signup, existing phone login, invalid/expired codes, resend and cross-device sessions with a real Pakistani SIM. Do not add fixed OTPs to production.
4. Existing email accounts should retain their current sign-in method until a verified phone-linking flow is implemented; creating a new phone account is not account migration.

## Email authentication
Supabase's built-in SMTP is intended for testing, not public registration. For public email, configure a verified sender through custom SMTP (e.g. Brevo) in the project's Auth settings. The templates in supabase/templates are ready to paste into the confirmation and recovery templates, with subjects "Confirm your Rozi Roti account" and "Reset your Rozi Roti password". Use sender name Rozi Roti. Never commit credentials. A dedicated From address requires an appropriate verified sender/domain.

## Release gate
Run npm ci, npm run typecheck, npm run lint, npm test, npm run test:db, npm run build, and npm run test:browser with Chromium installed. Check real devices, real OTP/email delivery, account settings and job/chat/review flow. Configure the exact Cloudflare production URL and allowed callbacks in Supabase, canonical metadata and sitemap, support contact, and legal review before public launch.

## Request protection
The live browser shares a 120-second cooldown and a maximum of three email attempts per rolling hour per normalized email across registration, resending confirmation, and password recovery. This is a user-interface safeguard, not an API security boundary. In Supabase Auth > Rate Limits, use 120 seconds for the per-user email interval and a conservative project-wide email budget (e.g. 9 per hour for a 300/day SMTP plan). Monitor the provider's actual usage. Enable Turnstile in Cloudflare and Supabase Auth > Bot and Abuse Protection; the public managed widget for roziroti.pages.dev is built in. Supabase must have its matching private secret enabled to enforce bot protection at the API. Local development can opt in through VITE_TURNSTILE_SITE_KEY with a separately registered widget. The browser automatically signs out after eight hours of inactivity (shared across tabs); server session policies remain authoritative.
