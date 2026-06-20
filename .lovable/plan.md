## MediScanix AI v0.6.0 — Full Build Plan

Adapting the spec into the existing Vite + React + Lovable Cloud architecture. Reusing auth, RLS, edge functions, i18n, and the current design system. Liquid-glass tokens, capsule buttons, theme toggle, and SOS overlay become global utilities. All new data goes through Lovable Cloud with proper RLS; localStorage is only a per-device fallback (PDF quality, last-active thread, theme).

### Scope this turn

A single large turn would explode in size and bug surface. I'll split into **two contiguous turns** that you don't need to re-approve between — turn A ships and is verifiable, turn B starts immediately after.

### Turn A — Foundation + Dashboard + Family + Medicines

**1. Design system v0.6.0 (global)**
- Add tokens to `src/index.css`: liquid-glass surfaces (light/dark), neumorphic button shadows, capsule radius, gradient heading, `--emergency`, `--success`, `--warning`, animations (`float`, `pulse-ring`, `slideDown`, `shimmer`).
- Extend `tailwind.config.ts` with `glass`, `glass-dark`, `capsule`, and the new color tokens.
- Bump version to `0.6.0` in `Footer.tsx` and `package.json` (display only).

**2. Global shell**
- Rewrite `Header.tsx`: sticky glass, logo + v0.6.0 badge, desktop nav (Home / Dashboard / Family / Vault / Medicines / Roadmap / Assistant), Install App pill (guarded on `!installed && loggedIn` via `beforeinstallprompt`), notification bell w/ unread badge, theme toggle, profile avatar w/ dropdown, hamburger.
- Rewrite `MobileMenu.tsx` to match the new item list including Install App (same guard).
- New `src/components/NotificationCenter.tsx` — slide-down glass panel, mark-all-read, type icons; backed by `notifications` table + realtime; falls back to localStorage when signed-out.
- New `src/components/FloatingSOS.tsx` (rendered in `App.tsx` once, on every route): pulsing red FAB → modal with 4 actions (Notify Family / Send Location / Trigger Alarm via WebAudio / Emergency Broadcast). Each action writes to `sos_events`, calls the `sos-broadcast` edge function, and adds a notification.
- New `src/components/Toast.tsx` light wrapper around existing `sonner` for the requested style.
- New `src/hooks/usePWAInstall.ts` for `beforeinstallprompt` + `appinstalled`.
- New `src/hooks/useTheme.ts` (replaces inline logic in Header) — persists to `localStorage('mediscanix_theme')` and applies on `<html>`.

**3. Dashboard (`/dashboard`, gated to authed users)**
- `src/pages/Dashboard.tsx` with sidebar (Overview / Medicines / Family / Vault / Reports / Settings) and cards: Health Score ring (animated count-up), Today's Medicines (from `medicines` + `reminders`), Upcoming Appointments, Notifications preview, Family snapshot, Streak card, Quick Actions grid.
- Recharts donut for health score; reuses existing `useCountUp`.

**4. Family system**
- Migration: `family_groups` (owner_id, code `MED-XXXNNN`), `family_members` (group_id, user_id, role enum `admin|parent|child|caregiver|emergency|doctor|custom`, display_name), `family_invites` (group_id, code, expires_at, accepted_by).
- All with `GRANT … TO authenticated`, RLS scoped via a security-definer `is_family_member(group_id, user_id)` helper, plus owner-only writes for invites.
- `src/pages/Family.tsx`: search by family code, generate invite link/QR, accept invite flow, role assignment, member cards w/ status + score + med adherence.

**5. Medicines + Reminders**
- Migration: `medicines` (user_id, name, dosage, frequency, schedule jsonb, duration_days, stock, expiry, notes), `reminders` (medicine_id, due_at, status `pending|taken|missed|snoozed`).
- Edge function `reminder-tick` (cron-style, invoked from client on app open) to materialize the next 24h of reminders and surface low-stock / expiry notifications (7/3/1 day).
- `src/pages/Medicines.tsx`: list, add modal, per-medicine actions (Taken / Missed / Snooze 10m / Reschedule), stock + expiry badges.
- PDF export quality (Standard / High-Res) wired into existing `DownloadPdfButton` is already done — just surface the toggle next to the new "Export Medicines" button too.

**6. AI Assistant (`/assistant`)**
- New edge function `assistant-chat` using AI SDK + Lovable AI Gateway (`google/gemini-3-flash-preview`), streaming via `toUIMessageStreamResponse`, per-user rate limit (30/hr), health-profile injection, mandatory medical disclaimer appended.
- `src/pages/Assistant.tsx` using `@ai-sdk/react` `useChat` against `/functions/v1/assistant-chat`. Single conversation persisted to new `assistant_messages` table (user-scoped RLS). Markdown rendering via existing renderer. Language selector reuses `LanguageContext`. "Talk to a human" escalate stays available.

### Turn B — Vault + SOS persistence + Doctor/Caregiver + polish

- Migration: `vault_documents` (user_id, name, category, doc_date, storage_path, family_visible bool); private storage bucket `health-vault` with signed URLs only.
- `src/pages/Vault.tsx`: upload (PDF/image), category filter, family-visible toggle, signed-URL preview, delete.
- Migration: `sos_events` (user_id, family_group_id, action, payload jsonb, created_at) + edge function `sos-broadcast` that fans out notifications to all family members.
- Doctor portal stub: `doctors` table (read-only public directory), `appointments` (patient_id, doctor_id, scheduled_at, status). Booking UI on `/dashboard`.
- Caregiver mode: extend family role → permissions matrix (`can_view_vault`, `can_manage_meds`, `can_receive_sos`).
- Admin: extend existing `AdminPanel` with Activity Radar (last 24h actions from `admin_audit_log` + `sos_events`, counts only, no PHI).
- Roadmap progress: already persisted in `roadmap_progress` — just re-style cards with new glass tokens.

### Technical notes

- All new tables follow the required pattern: `CREATE TABLE` → `GRANT` to `authenticated` + `service_role` → `ENABLE RLS` → policies via `auth.uid()` / `is_family_member()` / `has_role()`.
- Edge functions: `verify_jwt = false` default, but each function calls `supabase.auth.getUser(jwt)` and rejects on null user. All AI inputs sanitized, output gets the mandatory disclaimer.
- Realtime: enable for `notifications` and `reminders` so the bell + dashboard update live.
- i18n: every new string goes through `useLanguage().t(...)` with English fallback.
- Tests: add Playwright smoke for `/dashboard`, `/family`, `/medicines`, `/assistant` after Turn A.
- Existing pages (Index, Trust, Roadmap, AssetCheck, ResetPassword) keep their routes; new shell wraps them.

### Risk + non-goals

- **Push notifications (FCM)** and **2FA** are explicitly **deferred** — they need extra provider setup. I'll leave clear TODOs in `assistant-chat` + `Notifications` for the FCM hook.
- **Background Sync / true Offline shell** is deferred to a later phase — the existing PWA install path stays; no service worker rewrite this round.
- **Teleconsult video** is deferred; the Doctor portal ships as profiles + appointment booking only.

### Approval

Reply "go" and I'll start Turn A. If you want to drop or defer any of the above (e.g. skip Doctor portal entirely, skip Vault, ship Assistant later), say so and I'll trim before starting.
