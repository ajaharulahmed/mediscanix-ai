
# Family ID + Premium Plan (₹46) System

Big scope — splitting into 3 turns. This plan covers everything; I'll ship it in phases and check in between.

## Turn 1 — Core Family ID + QR + Connect flow
**DB migration**
- `profiles`: add `family_id TEXT UNIQUE` (format `AJ-NNNNNN`, 6 unique digits, no repeated char). Backfill for existing users.
- `profiles`: add `plan TEXT DEFAULT 'free'`, `plan_activated_at TIMESTAMPTZ`.
- New `family_connections` (admin_id, member_id, status: pending/accepted/rejected/blocked, permissions JSONB, created_at). Unique (admin_id, member_id). RLS: both sides can read; admin can write; member can accept/reject.
- New `payment_requests` (user_id, amount, txn_id, upi_ref, status: pending/approved/rejected, reviewed_by, reviewed_at, notes). RLS: user reads own + insert; admin full.
- Trigger `handle_new_user` updated to generate a unique `family_id` (retry-on-collision, 6 digits with no duplicate digits, prefix `AJ-`).
- Audit log entries via existing `admin_audit_log` for connection actions.

**Edge functions**
- `family-generate-id`: idempotent — assigns family_id to any user missing one.
- `family-connect-request`: verifies target family_id, enforces Free-plan 2-member cap, creates pending row, notifies target.
- `family-connect-respond`: accept/reject.
- `send-reminder`: admin/caregiver → creates `notifications` + `reminders` row for connected member (permission-checked).
- `payment-submit-txn`: user submits UPI txn id → row in `payment_requests`, notifies admin.
- `payment-approve` (admin only): flips profile.plan to `premium`.

**Frontend**
- `Family.tsx`: show own **Family ID pill** + **QR code** (`qrcode.react`, encodes JSON `{fid, sig}` where sig is HMAC-ish opaque token from profile — user only sees the QR image, never the payload).
- Connect panel: input Family ID OR scan QR (using `html5-qrcode`). On submit → preview target profile (name, avatar, family_id) → confirm → sends request.
- Requests inbox with Accept/Reject.
- Members list shows plan-cap indicator; 3rd add triggers **Premium Upgrade modal**.
- Real-time sync via `supabase.channel` on `family_connections` + `notifications`.

## Turn 2 — Reminders, Vault sharing, Premium payment UI
- Admin dashboard section: send manual reminder to any connected member (medicine picker + message + schedule optional).
- Automatic reminders: cron-lite via existing `reminders` table + client-side scheduler that pushes `notifications` at trigger time (in-app + Web Push where installed).
- Reminder history view per member.
- Vault: extend existing `caregiver_permissions` to also cover family_connections; enforce via RLS helper.
- **Premium modal**: shows ₹46 price, "Pay via UPI" button → opens `upi://pay?...` link with hidden merchant UPI ID (kept in edge-function env `PREMIUM_UPI_ID`, never sent to client — client only calls `payment-initiate` which returns the pre-built deep link). After payment, user pastes txn id → `payment-submit-txn`.
- Payment status banner on profile: pending / approved / rejected.

## Turn 3 — Admin Panel extensions
- New Admin tabs: **Family IDs** (search/filter, view QR, view members), **Connections** (approve/reject/block, history), **Payments** (pending txn queue → Approve/Reject buttons calling `payment-approve`), **Audit log** viewer for all family + reminder + vault + permission events, **Real-time monitors** (SOS, reminders, vault activity via realtime channels).

## Technical notes
- Family ID generator: pick 6 digits from `0-9` without repetition (`Math.random` shuffled), retry on unique-violation. ~151k combinations — plenty for early scale; will bump to 7 digits when >100k users.
- QR payload is opaque token, not the raw family_id; scanner calls edge function `family-resolve-token` to swap token → family_id, so scraped screenshots don't leak the ID.
- All new tables get GRANTs + RLS + `has_role('admin')` bypass.
- New secret needed: `PREMIUM_UPI_ID` — I'll request it before Turn 2.

**Confirm and I'll start with Turn 1 (schema + generator + QR + connect flow).** Reply "go" or tell me which turn to prioritize.
