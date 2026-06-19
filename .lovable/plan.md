# MediScanix AI v0.6.0 — Phased Implementation Plan

The request combines **5 small enhancements** + a **full website redesign** + **~10 new product systems**. Shipping all of it in one turn would be unsafe (breaks existing pages, balloons DB schema, no time to verify). I'll split into phases. You approve, I build phase by phase.

---

## Phase 0 — Quick Wins (small, isolated)
Self-contained items already requested. ~1 turn.

1. **Logo/Icon Health page** — internal route `/internal/asset-check` that fetches `/manifest.webmanifest`, `/favicon.ico`, header logo URL, splash icons; shows ✅/❌ per asset.
2. **Inline translation UX** — loading spinner + "AI translation, verify before use" note in `TableTranslateBar`; retry button on failure.
3. **PDF export quality toggle** — Standard / High-Res switch in `DownloadPdfButton`, persisted in `localStorage` per device.
4. **Roadmap progress persistence** — new `roadmap_progress` table (user_id, item_id, status); hydrate on `/roadmap` load.
5. **Guidance Assistant → Human escalation** — button in `FloatingGuidanceChat` that opens a prefilled mailto/support form with the last user question + conversation summary.

---

## Phase 1 — v0.6.0 Foundation
- Bump version to **0.6.0** everywhere (footer, manifest, package.json).
- New color tokens in `index.css`: medical teal primary, soft blue accent, emergency red, success green.
- Liquid glass + neumorphism utility classes.
- Remove Install App popup from hero; move install prompt to header/mobile menu/profile menu, gated on `!installed && loggedIn`.

## Phase 2 — Dashboard & Navigation Shell
- New `/dashboard` route: Today's Medicines, Appointments, Unread Notifications, Family Members, Health Score, Recent Reports, Quick Actions grid.
- Notification Center bell in header with unread badge + history drawer.
- Floating SOS button on every page (UI only in this phase).

## Phase 3 — Family Connection System
- DB: `family_ids` (permanent MED-XXXNNN), `family_members`, `family_invites`, `family_roles` enum.
- Methods: search by ID, QR scan, invite link, phone request.
- Roles: Admin/Parent/Child/Caregiver/Emergency/Doctor/Custom.
- `/family` hub page.

## Phase 4 — Medicine Management + Reminders
- DB: `medicines` (name, dosage, freq, schedule, duration, stock, expiry, notes), `reminders`, `reminder_acks`.
- Stock tracker w/ 7/3/1-day + expired alerts.
- Interactive reminder actions (Taken/Missed/Snooze/Reschedule).
- Reminder types: Medicine/Water/Exercise/Appointment/Nutrition/Custom.

## Phase 5 — Health Vault + Timeline
- Private Supabase storage bucket `health-vault` with signed URLs.
- DB: `vault_documents` (type, signed path, family-scoped RLS).
- Auto-built `health_timeline` view.

## Phase 6 — SOS System (functional)
- DB: `sos_events`, geolocation capture, family broadcast via edge function.
- Audible alarm + location share.

## Phase 7 — AI Assistant Upgrades, Nutrition, Streaks
- Voice + multilingual on existing chat.
- Nutrition tasks, water tracking, daily diet.
- Streak engine: 7/30/90/365-day animated achievement cards.

## Phase 8 — Doctor Portal + Caregiver Mode + Admin upgrades
- Doctor profiles, appointment booking, digital prescriptions.
- Caregiver permissions layer.
- Admin: Live Activity Radar, audit logs, system monitoring (privacy-preserving — no medicine names / reports).

## Phase 9 — PWA App Mode polish
- Dedicated post-install dashboard, push notifications (FCM messaging worker), background sync.

---

## Technical notes (for reference)
- Every new `public` table: GRANTs + RLS + family-scoped policies via `has_role` / membership check.
- All AI outputs keep mandatory disclaimer.
- Encrypted vault content never readable by admins (RLS + signed URLs only).
- Rate limits on all new edge functions.
- Sanitize all AI inputs; inject health profile into prompts.

---

## What I need from you

1. **Approve the phasing** (or tell me to merge/split phases).
2. **Pick a starting point.** I recommend: **Phase 0 now**, then **Phase 1 + 2** next turn so you see the new look + dashboard shell before we commit to the deeper Family/Medicine schema.
3. Anything in the spec to **drop or defer** (e.g. Doctor Portal teleconsult, 2FA, push notifications often need extra provider setup)?

Reply with which phase(s) to start and I'll build immediately.
