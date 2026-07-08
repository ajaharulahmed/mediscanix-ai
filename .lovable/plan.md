
# Turn 4 — Family Connection full-stack build

Scope covers all four slices in one turn, plus dropping EmergencyCallButtons onto /family-connection. Delivered in ordered phases so each layer builds on a verified foundation.

## Phase 1 — Doctors safe-view verification + rescan

- Audit `src/pages/Doctors.tsx`: confirm the public directory only reads from `doctors_public` (no phone/email in props, state, exports, or JSX). The doctor-portal "my record" section keeps reading `doctors` because RLS now scopes it to the owner.
- Add `src/test/doctorsRls.test.ts` (Vitest) that hits the project's anon REST endpoint with the publishable key and asserts:
  - `SELECT * FROM doctors` returns 0 rows (RLS blocks anon).
  - `SELECT phone, email FROM doctors_public` returns HTTP 400 (columns don't exist on the view).
  - `SELECT * FROM doctors_public` returns rows with no `phone`/`email` keys.
- Run `security--run_security_scan` after Phase 1 and report the result inline.

## Phase 2 — Medicine schedules schema (migration)

New table `public.medicine_schedules` owned by the connected member, editable by the Family Admin when caregiver permission allows.

Columns: `owner_id` (member), `created_by` (admin/self), `medicine_name`, `medicine_type`, `purpose`, `strength`, `dosage`, `quantity`, `morning bool`, `afternoon bool`, `evening bool`, `night bool`, `exact_time time[]`, `food_relation` (enum-ish text), `duration_days`, `start_date`, `end_date`, `repeat_schedule`, `reminder_frequency_min`, `instructions`, `notes`, `doctor_name`, `status` (active/paused/completed), timestamps.

New table `public.medicine_doses` — one row per scheduled reminder tick, generated on insert/update via trigger: `schedule_id`, `owner_id`, `scheduled_at`, `status` (pending/taken/missed/skipped/snoozed), `taken_at`, `notes`.

RLS:
- Owner: full access to own schedules and doses.
- Family Admin (via `family_connections` accepted + `permissions->>'medicines' = 'true'`) OR caregiver (`caregiver_permissions.can_manage_medicines`): SELECT + INSERT + UPDATE (no DELETE unless `can_delete_medicines`).
- Helper SDF `can_manage_medicines(_actor, _owner)` mirrors `can_send_reminder`.

RPCs (SECURITY DEFINER):
- `mark_dose_taken(_dose_id)` — owner or admin flips to `taken`, notifies admin, logs audit.
- `mark_dose_skipped(_dose_id, _reason)` — owner marks skip, notifies admin.
- `snooze_dose(_dose_id, _minutes)` — reschedules the dose row.
- `send_reminder_now(_schedule_id)` — admin-only manual push using `send_manual_reminder` under the hood.

Realtime: add `medicine_schedules` and `medicine_doses` to `supabase_realtime` publication.

Audit: every RPC writes to `admin_audit_log`.

## Phase 3 — Family Connection request flow

- Add `/family-connection/requests/:id` route rendering new page `src/pages/FamilyRequestDetails.tsx`.
- `NotificationCenter` — when notification `meta.kind = 'family_request'`, clicking navigates to that route (currently no-op).
- Details page loads sender via `profiles` (photo, full_name, family_id), invite/connection row, computes verification status (family_id present + email confirmed), shows Request Time.
- Three buttons wired to new RPCs:
  - `accept_family_request(_connection_id)` — sets status accepted, seeds default permissions, notifies sender, audit-logs.
  - `decline_family_request(_connection_id)` — status declined, notify, audit.
  - `block_family_request(_connection_id)` — status blocked, prevents future requests from that sender (new `family_blocklist` table), audit.
- Realtime subscription on `family_connections` in `FamilyConnection.tsx` already exists from Turn 3; extend to also refresh medicine tab when a new accepted connection arrives.

## Phase 4 — Medicine Schedule Builder UI (per connected member)

- New component `src/components/MedicineScheduleBuilder.tsx` — full form with every field listed in the request. Uses shadcn inputs, respects design tokens.
- New component `src/components/MedicineScheduleTable.tsx` — structured table with Pause/Resume/Edit/Delete buttons gated by permission checks returned from a `can_manage_medicines_rpc` helper.
- Add "Medicines" sub-tab to `FamilyConnection.tsx` per selected connected member — dropdown of accepted connections → schedules for that member. Admin sees builder; member sees read-only view of their own schedules.

## Phase 5 — Reminder engine + dose actions

- Edge function `supabase/functions/generate-doses/index.ts` — cron-invoked every 5 min: finds active schedules where the next configured tick is ≤ now+5m and no dose row exists, inserts pending doses, and enqueues notifications for members whose device is subscribed.
- `pg_cron` job (via `supabase--insert`, not migration) hitting the function every minute.
- Push: reuse existing `notifications` table (already has realtime); dose payload includes medicine name, dosage, purpose, time, food instructions, quantity, special instructions.
- Dose card UI in `FamilyConnection.tsx` Reminders tab: Mark as Taken / Snooze 10m / Skip buttons calling the RPCs.
- Missed logic: doses older than `scheduled_at + reminder_frequency_min * 2` still pending get flipped to `missed` by the same cron function, which also inserts a warning notification for the admin.
- Family Dashboard tile: last activity, next dose, adherence% (`taken / (taken+missed+skipped)` over last 30d).

## Phase 6 — EmergencyCallButtons on /family-connection

Import and drop `<EmergencyCallButtons />` above the tab list in `FamilyConnection.tsx`. Component already implements confirm-before-dial and writes to `sos_events`, satisfying the audit-log requirement.

## Phase 7 — Verification

- `bun run tsgo` — typecheck.
- `bunx vitest run src/test/doctorsRls.test.ts` — RLS regression passes.
- Playwright smoke: `/family-connection` renders, Emergency buttons visible, Medicines tab loads schedule table without console errors (authenticated session via `LOVABLE_BROWSER_SUPABASE_*`).
- Final `security--run_security_scan` — confirm no new findings introduced by the new tables/RPCs.

## Technical notes

- `family_id` immutability already enforced by `protect_family_id_trg` — no change needed.
- Admin cannot touch member profile fields: all new RPCs act only on `medicine_schedules` / `medicine_doses`; no policy grants admin write on `profiles` and none will be added.
- All new tables get explicit `GRANT SELECT, INSERT, UPDATE, DELETE ... TO authenticated` + `GRANT ALL ... TO service_role`, then `ENABLE ROW LEVEL SECURITY`, then policies — per project standard.
- Every RPC and mutation logs to `admin_audit_log` for the Admin Dashboard.
- No mock data, no placeholder buttons: every UI action calls a real RPC or query.

Reply "go" and I'll execute Phases 1-7 in order in the next turn.
