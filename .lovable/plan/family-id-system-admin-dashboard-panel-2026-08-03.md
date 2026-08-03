# Family ID System + Admin Dashboard Panel

The spec covers two large modules. Most of the plumbing already exists (family connections, permissions, audit log, payments, notifications, realtime). This plan adapts the spec onto what's built rather than rebuilding, and sequences the genuinely new work.

## What already exists

- Permanent Family ID per user (currently `AB-123456`, name-derived prefix), immutable via DB trigger, QR card + scanner, verify-before-request flow.
- `family_connections` (admin/member, status, jsonb permissions), accept/decline/block RPCs, notifications, realtime.
- Caregiver permission matrix, Health Vault sharing, SOS events, medicine schedules/doses, reminder history.
- Admin panel with users, activity, payment approval queue, audit log.

## What's missing vs the spec

- `MSX-XXXXXX` ID format and retired-ID collision protection.
- Relationship labels (Parent, Child, Spouse, Sibling, Grandparent, Caregiver, Other).
- Member Profile screen and a proper per-connection Permission Manager with the 8 named toggles.
- Family Timeline / activity log per connection.
- Free tier limit of 3 (currently 2) with plan-comparison upgrade popup.
- Admin Dashboard: KPI overview grid, Family Management, Notification Manager, Analytics, Security & Roles, System Monitoring, destructive-action guards.

## Phase 1 — Family ID format + schema

Migration:

- `MSX-` prefixed generator: `MSX-` + 6 digits, uniqueness-checked against both `profiles.family_id` and a new `retired_family_ids` table.
- New `retired_family_ids` table so deleted accounts' IDs are never reissued; account-delete path inserts into it.
- Existing users keep their current ID (immutability rule). New signups get `MSX-`. Frontend regex accepts both.
- `family_connections` gains `relationship text` and a `removed` status.
- New `family_activity_log` table: `connection_id`, `action`, `performed_by`, `timestamp`, `details jsonb`. RLS: both parties can read, insert via RPC only.
- Permissions normalized to the 8 spec keys inside the existing `permissions` jsonb: `view_schedule`, `receive_reminders`, `view_vault`, `upload_files`, `receive_sos`, `trigger_sos`, `view_reports`, `scan_prescriptions`. Default on accept: `view_schedule` only.
- RPCs: `set_connection_permission(connection_id, key, enabled)`, `remove_connection(connection_id, reason)` — both write to `family_activity_log` and `admin_audit_log`, and notify the other party.
- Free plan cap raised to 3 active connections.

## Phase 2 — Family Dashboard rebuild

`/family-connection` restructured to the spec:

- My Family ID card: large, tap-to-copy, QR + shareable link + copy code.
- Connected Members list: avatar, name, relationship, last active.
- Pending Requests: incoming and outgoing, Accept / Decline.
- Add Member and Scan QR buttons.
- Family Timeline: feed from `family_activity_log`.
- Realtime on connections, permissions, and activity log.

## Phase 3 — Add Member + Member Profile + Permission Manager

- Add Member screen with three tabs: Enter Family ID / Scan QR / Send Invite Link, plus relationship dropdown. Inline errors for not-found, duplicate, self-connect, tier limit.
- Member Profile screen (`/family-connection/member/:connectionId`): identity block, then View Shared Medicines, View Health Vault, View Reports, Send Reminder, Edit Relationship, Permission Manager, Remove Connection (typed confirmation).
- Permission Manager: 8 instant-save toggles, no save button, realtime to both parties, every change logged.
- Free-tier 4th connection triggers plan-comparison upgrade popup wired to the existing premium flow.

## Phase 4 — Admin Dashboard shell + KPI overview

New `/admin` route with top bar (global search across users/transactions, notifications, quick actions, profile menu) and side menu. Existing `AdminPanel` content becomes the User Management section.

KPI cards, each tappable and drilling into its section pre-filtered: total/active users, free vs premium, family connections, medicines tracked, reminders sent + success/missed rate, vault storage used, revenue MTD, SOS alerts today, pending payment reviews, system health.

## Phase 5 — Admin sections

- **User Management**: filters (name, email, phone, Family ID, plan, status, last login, signup range); actions View / Edit / Reset Password / Verify / Suspend-Ban (reason dropdown + notes + typed confirm) / Reactivate / Change Plan / Export Data. Ban freezes connections rather than deleting.
- **Family Management**: all groups by Family ID, connection counts by status, flagged high-connection accounts, force-disconnect with reason.
- **Subscription & Payments**: existing approval queue plus transaction history, filters, invoice CSV export, refund logging.
- **Reminder Control Center**, **Health Vault Oversight**, **SOS Center**: read-only oversight views over existing tables.
- **Notification Manager**: templates, segmentation by plan/activity/language, broadcast composer, delivery stats.
- **Analytics & Reports**: signups over time, feature usage, retention D1/D7/D30, conversion funnel, CSV export.
- **Security & Roles**: role assignment via `user_roles` (Super Admin, Support Agent, Analyst, Content Editor added to `app_role`), access log.
- **Audit Logs**: existing `admin_audit_log` with who/what/when and before/after values.

Scan Management, Content Management, and Support Center are stubbed as "no data source yet" sections until scan-QA and CMS tables exist — flagged rather than faked.

## Safeguards

- No hard deletes from admin UI: soft-retire with a recovery window.
- Every destructive action requires typed confirmation + reason, and writes to `admin_audit_log`.
- "View As User" impersonation is deferred — it needs server-side scoped token minting and is a security-sensitive surface worth its own turn.
- 2FA enforcement and IP whitelisting for admins are flagged as platform-level auth config, not app code.

## Technical notes

- Every new table follows the project standard: CREATE TABLE, then GRANT, then ENABLE RLS, then policies.
- All mutations go through RPCs or RLS-scoped queries; no client-side privilege checks.
- Admin access stays gated by `has_role(auth.uid(), 'admin')` server-side.

Phases 1-3 are one turn's work; Phases 4-5 are a second turn. Reply "go" to start with Phases 1-3.
