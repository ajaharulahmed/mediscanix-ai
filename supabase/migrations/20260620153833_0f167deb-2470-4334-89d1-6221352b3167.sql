-- ============================================================
-- v0.6.0 schema: Family, Medicines, Reminders, Notifications, Assistant
-- ============================================================

-- Enums
CREATE TYPE public.family_role AS ENUM ('admin','parent','child','caregiver','emergency','doctor','custom');
CREATE TYPE public.reminder_status AS ENUM ('pending','taken','missed','snoozed');
CREATE TYPE public.notification_type AS ENUM ('info','success','warning','emergency');

-- ============================================================
-- family_groups
-- ============================================================
CREATE TABLE public.family_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  code text NOT NULL UNIQUE,
  name text NOT NULL DEFAULT 'My Family',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.family_groups TO authenticated;
GRANT ALL ON public.family_groups TO service_role;

ALTER TABLE public.family_groups ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- family_members (created before policies that reference it)
-- ============================================================
CREATE TABLE public.family_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.family_groups(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.family_role NOT NULL DEFAULT 'custom',
  display_name text,
  can_view_vault boolean NOT NULL DEFAULT false,
  can_manage_meds boolean NOT NULL DEFAULT false,
  can_receive_sos boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (group_id, user_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.family_members TO authenticated;
GRANT ALL ON public.family_members TO service_role;

ALTER TABLE public.family_members ENABLE ROW LEVEL SECURITY;

-- Security-definer helpers (avoid RLS recursion)
CREATE OR REPLACE FUNCTION public.is_family_member(_group_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.family_members
    WHERE group_id = _group_id AND user_id = _user_id
  );
$$;

CREATE OR REPLACE FUNCTION public.is_family_admin(_group_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.family_groups
    WHERE id = _group_id AND owner_id = _user_id
  );
$$;

-- family_groups policies
CREATE POLICY "Members can view their family group"
  ON public.family_groups FOR SELECT TO authenticated
  USING (owner_id = auth.uid() OR public.is_family_member(id, auth.uid()));

CREATE POLICY "Users can create a family group"
  ON public.family_groups FOR INSERT TO authenticated
  WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Owner can update their family group"
  ON public.family_groups FOR UPDATE TO authenticated
  USING (owner_id = auth.uid()) WITH CHECK (owner_id = auth.uid());

CREATE POLICY "Owner can delete their family group"
  ON public.family_groups FOR DELETE TO authenticated
  USING (owner_id = auth.uid());

-- family_members policies
CREATE POLICY "Members can view fellow members"
  ON public.family_members FOR SELECT TO authenticated
  USING (public.is_family_member(group_id, auth.uid()));

CREATE POLICY "Admin can add members"
  ON public.family_members FOR INSERT TO authenticated
  WITH CHECK (public.is_family_admin(group_id, auth.uid()) OR user_id = auth.uid());

CREATE POLICY "Admin can update members"
  ON public.family_members FOR UPDATE TO authenticated
  USING (public.is_family_admin(group_id, auth.uid()))
  WITH CHECK (public.is_family_admin(group_id, auth.uid()));

CREATE POLICY "Admin or self can remove member"
  ON public.family_members FOR DELETE TO authenticated
  USING (public.is_family_admin(group_id, auth.uid()) OR user_id = auth.uid());

-- ============================================================
-- family_invites
-- ============================================================
CREATE TABLE public.family_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id uuid NOT NULL REFERENCES public.family_groups(id) ON DELETE CASCADE,
  code text NOT NULL UNIQUE,
  created_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  accepted_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.family_invites TO authenticated;
GRANT ALL ON public.family_invites TO service_role;

ALTER TABLE public.family_invites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admin can view group invites"
  ON public.family_invites FOR SELECT TO authenticated
  USING (public.is_family_admin(group_id, auth.uid()));

CREATE POLICY "Anyone authenticated can look up an invite by code"
  ON public.family_invites FOR SELECT TO authenticated
  USING (accepted_by IS NULL AND expires_at > now());

CREATE POLICY "Admin can create invites"
  ON public.family_invites FOR INSERT TO authenticated
  WITH CHECK (public.is_family_admin(group_id, auth.uid()) AND created_by = auth.uid());

CREATE POLICY "Invitee can mark accepted"
  ON public.family_invites FOR UPDATE TO authenticated
  USING (accepted_by IS NULL AND expires_at > now())
  WITH CHECK (accepted_by = auth.uid());

CREATE POLICY "Admin can delete invites"
  ON public.family_invites FOR DELETE TO authenticated
  USING (public.is_family_admin(group_id, auth.uid()));

-- ============================================================
-- medicines
-- ============================================================
CREATE TABLE public.medicines (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL,
  dosage text,
  frequency text NOT NULL DEFAULT 'daily',
  schedule jsonb NOT NULL DEFAULT '["morning"]'::jsonb,
  duration_days integer NOT NULL DEFAULT 30,
  stock integer NOT NULL DEFAULT 0,
  expiry date,
  notes text,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.medicines TO authenticated;
GRANT ALL ON public.medicines TO service_role;

ALTER TABLE public.medicines ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their own medicines"
  ON public.medicines FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ============================================================
-- reminders
-- ============================================================
CREATE TABLE public.reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  medicine_id uuid NOT NULL REFERENCES public.medicines(id) ON DELETE CASCADE,
  due_at timestamptz NOT NULL,
  status public.reminder_status NOT NULL DEFAULT 'pending',
  acted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX reminders_user_due_idx ON public.reminders(user_id, due_at);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.reminders TO authenticated;
GRANT ALL ON public.reminders TO service_role;

ALTER TABLE public.reminders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their own reminders"
  ON public.reminders FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ============================================================
-- notifications
-- ============================================================
CREATE TABLE public.notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  type public.notification_type NOT NULL DEFAULT 'info',
  title text NOT NULL,
  body text,
  meta jsonb,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX notifications_user_created_idx ON public.notifications(user_id, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their own notifications"
  ON public.notifications FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ============================================================
-- assistant_messages (single-conversation chat history)
-- ============================================================
CREATE TABLE public.assistant_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role text NOT NULL CHECK (role IN ('user','assistant','system')),
  content text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX assistant_messages_user_created_idx
  ON public.assistant_messages(user_id, created_at);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.assistant_messages TO authenticated;
GRANT ALL ON public.assistant_messages TO service_role;

ALTER TABLE public.assistant_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their own assistant messages"
  ON public.assistant_messages FOR ALL TO authenticated
  USING (user_id = auth.uid()) WITH CHECK (user_id = auth.uid());

-- ============================================================
-- updated_at triggers
-- ============================================================
CREATE TRIGGER family_groups_updated_at
  BEFORE UPDATE ON public.family_groups
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER family_members_updated_at
  BEFORE UPDATE ON public.family_members
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER medicines_updated_at
  BEFORE UPDATE ON public.medicines
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER reminders_updated_at
  BEFORE UPDATE ON public.reminders
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================
-- Realtime: notifications + reminders
-- ============================================================
ALTER TABLE public.notifications REPLICA IDENTITY FULL;
ALTER TABLE public.reminders REPLICA IDENTITY FULL;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE public.reminders;