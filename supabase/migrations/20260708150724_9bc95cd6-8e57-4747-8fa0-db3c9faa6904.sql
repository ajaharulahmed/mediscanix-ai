
-- ==== caregiver_permissions column ensure (must be first) ====
ALTER TABLE public.caregiver_permissions
  ADD COLUMN IF NOT EXISTS can_manage_medicines boolean DEFAULT false,
  ADD COLUMN IF NOT EXISTS can_delete_medicines boolean DEFAULT false;

-- ==== helper: can_manage_medicines ====
CREATE OR REPLACE FUNCTION public.can_manage_medicines(_actor uuid, _owner uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT _actor = _owner
      OR EXISTS (
        SELECT 1 FROM public.family_connections
        WHERE admin_id = _actor AND member_id = _owner
          AND status = 'accepted'
          AND COALESCE((permissions->>'medicines')::boolean, false) = true
      )
      OR EXISTS (
        SELECT 1 FROM public.caregiver_permissions
        WHERE caregiver_id = _actor AND owner_id = _owner
          AND COALESCE(can_manage_medicines, false) = true
      );
$$;

-- ==== medicine_schedules ====
CREATE TABLE IF NOT EXISTS public.medicine_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_by uuid NOT NULL REFERENCES auth.users(id),
  medicine_name text NOT NULL,
  medicine_type text,
  purpose text,
  strength text,
  dosage text,
  quantity int DEFAULT 1,
  morning bool DEFAULT false,
  afternoon bool DEFAULT false,
  evening bool DEFAULT false,
  night bool DEFAULT false,
  exact_times text[] DEFAULT '{}',
  food_relation text,
  duration_days int,
  start_date date NOT NULL DEFAULT current_date,
  end_date date,
  repeat_schedule text DEFAULT 'daily',
  reminder_frequency_min int DEFAULT 0,
  instructions text,
  notes text,
  doctor_name text,
  status text NOT NULL DEFAULT 'active',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.medicine_schedules TO authenticated;
GRANT ALL ON public.medicine_schedules TO service_role;
ALTER TABLE public.medicine_schedules ENABLE ROW LEVEL SECURITY;

CREATE POLICY "schedules_select" ON public.medicine_schedules FOR SELECT TO authenticated
  USING (public.can_manage_medicines(auth.uid(), owner_id));
CREATE POLICY "schedules_insert" ON public.medicine_schedules FOR INSERT TO authenticated
  WITH CHECK (public.can_manage_medicines(auth.uid(), owner_id) AND created_by = auth.uid());
CREATE POLICY "schedules_update" ON public.medicine_schedules FOR UPDATE TO authenticated
  USING (public.can_manage_medicines(auth.uid(), owner_id))
  WITH CHECK (public.can_manage_medicines(auth.uid(), owner_id));
CREATE POLICY "schedules_delete" ON public.medicine_schedules FOR DELETE TO authenticated
  USING (auth.uid() = owner_id OR EXISTS (
    SELECT 1 FROM public.caregiver_permissions cp
    WHERE cp.caregiver_id = auth.uid() AND cp.owner_id = medicine_schedules.owner_id
      AND COALESCE(cp.can_delete_medicines, false) = true
  ));

CREATE TRIGGER trg_schedules_updated BEFORE UPDATE ON public.medicine_schedules
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ==== medicine_doses ====
CREATE TABLE IF NOT EXISTS public.medicine_doses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  schedule_id uuid NOT NULL REFERENCES public.medicine_schedules(id) ON DELETE CASCADE,
  owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  scheduled_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'pending',
  taken_at timestamptz,
  notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_doses_owner_status ON public.medicine_doses(owner_id, status, scheduled_at);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.medicine_doses TO authenticated;
GRANT ALL ON public.medicine_doses TO service_role;
ALTER TABLE public.medicine_doses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "doses_select" ON public.medicine_doses FOR SELECT TO authenticated
  USING (public.can_manage_medicines(auth.uid(), owner_id));
CREATE POLICY "doses_insert" ON public.medicine_doses FOR INSERT TO authenticated
  WITH CHECK (public.can_manage_medicines(auth.uid(), owner_id));
CREATE POLICY "doses_update" ON public.medicine_doses FOR UPDATE TO authenticated
  USING (public.can_manage_medicines(auth.uid(), owner_id))
  WITH CHECK (public.can_manage_medicines(auth.uid(), owner_id));

CREATE TRIGGER trg_doses_updated BEFORE UPDATE ON public.medicine_doses
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ==== family_blocklist ====
CREATE TABLE IF NOT EXISTS public.family_blocklist (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  blocked_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, blocked_user_id)
);
GRANT SELECT, INSERT, DELETE ON public.family_blocklist TO authenticated;
GRANT ALL ON public.family_blocklist TO service_role;
ALTER TABLE public.family_blocklist ENABLE ROW LEVEL SECURITY;
CREATE POLICY "blocklist_own" ON public.family_blocklist FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ==== family request RPCs ====
CREATE OR REPLACE FUNCTION public.accept_family_request(_connection_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _uid uuid := auth.uid(); _row record;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'unauthorized'; END IF;
  SELECT * INTO _row FROM public.family_connections WHERE id=_connection_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'not found'; END IF;
  IF _row.member_id <> _uid THEN RAISE EXCEPTION 'forbidden'; END IF;
  UPDATE public.family_connections
    SET status='accepted',
        permissions = COALESCE(permissions, '{}'::jsonb) ||
          jsonb_build_object('medicines', true, 'reminders', true, 'vault', false, 'sos', true)
    WHERE id=_connection_id;
  INSERT INTO public.notifications (user_id, title, body, type, meta)
  VALUES (_row.admin_id, 'Family request accepted', 'Your family connection request was accepted.', 'success',
          jsonb_build_object('kind','family_accepted','connection_id',_connection_id));
  INSERT INTO public.admin_audit_log (admin_user_id, target_user_id, action, details)
  VALUES (_uid, _row.admin_id, 'family_request_accepted', jsonb_build_object('connection_id', _connection_id));
END; $$;

CREATE OR REPLACE FUNCTION public.decline_family_request(_connection_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _uid uuid := auth.uid(); _row record;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'unauthorized'; END IF;
  SELECT * INTO _row FROM public.family_connections WHERE id=_connection_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'not found'; END IF;
  IF _row.member_id <> _uid THEN RAISE EXCEPTION 'forbidden'; END IF;
  UPDATE public.family_connections SET status='declined' WHERE id=_connection_id;
  INSERT INTO public.notifications (user_id, title, body, type, meta)
  VALUES (_row.admin_id, 'Family request declined', 'Your family connection request was declined.', 'info',
          jsonb_build_object('kind','family_declined','connection_id',_connection_id));
  INSERT INTO public.admin_audit_log (admin_user_id, target_user_id, action, details)
  VALUES (_uid, _row.admin_id, 'family_request_declined', jsonb_build_object('connection_id', _connection_id));
END; $$;

CREATE OR REPLACE FUNCTION public.block_family_request(_connection_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _uid uuid := auth.uid(); _row record;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'unauthorized'; END IF;
  SELECT * INTO _row FROM public.family_connections WHERE id=_connection_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'not found'; END IF;
  IF _row.member_id <> _uid THEN RAISE EXCEPTION 'forbidden'; END IF;
  UPDATE public.family_connections SET status='blocked' WHERE id=_connection_id;
  INSERT INTO public.family_blocklist (user_id, blocked_user_id)
    VALUES (_uid, _row.admin_id) ON CONFLICT DO NOTHING;
  INSERT INTO public.admin_audit_log (admin_user_id, target_user_id, action, details)
  VALUES (_uid, _row.admin_id, 'family_request_blocked', jsonb_build_object('connection_id', _connection_id));
END; $$;

-- ==== dose action RPCs ====
CREATE OR REPLACE FUNCTION public.mark_dose_taken(_dose_id uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _uid uuid := auth.uid(); _dose record; _sched record;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'unauthorized'; END IF;
  SELECT * INTO _dose FROM public.medicine_doses WHERE id=_dose_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'not found'; END IF;
  IF NOT public.can_manage_medicines(_uid, _dose.owner_id) THEN RAISE EXCEPTION 'forbidden'; END IF;
  UPDATE public.medicine_doses SET status='taken', taken_at=now() WHERE id=_dose_id;
  SELECT * INTO _sched FROM public.medicine_schedules WHERE id=_dose.schedule_id;
  INSERT INTO public.notifications (user_id, title, body, type, meta)
  SELECT admin_id, 'Dose taken', _sched.medicine_name || ' marked as taken.', 'success',
         jsonb_build_object('kind','dose_taken','dose_id',_dose_id)
  FROM public.family_connections WHERE member_id=_dose.owner_id AND status='accepted';
  INSERT INTO public.admin_audit_log (admin_user_id, target_user_id, action, details)
  VALUES (_uid, _dose.owner_id, 'dose_taken', jsonb_build_object('dose_id',_dose_id,'schedule_id',_dose.schedule_id));
END; $$;

CREATE OR REPLACE FUNCTION public.mark_dose_skipped(_dose_id uuid, _reason text DEFAULT NULL)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _uid uuid := auth.uid(); _dose record; _sched record;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'unauthorized'; END IF;
  SELECT * INTO _dose FROM public.medicine_doses WHERE id=_dose_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'not found'; END IF;
  IF NOT public.can_manage_medicines(_uid, _dose.owner_id) THEN RAISE EXCEPTION 'forbidden'; END IF;
  UPDATE public.medicine_doses SET status='skipped', notes=COALESCE(_reason, notes) WHERE id=_dose_id;
  SELECT * INTO _sched FROM public.medicine_schedules WHERE id=_dose.schedule_id;
  INSERT INTO public.notifications (user_id, title, body, type, meta)
  SELECT admin_id, 'Dose skipped', _sched.medicine_name || ' was skipped.', 'warning',
         jsonb_build_object('kind','dose_skipped','dose_id',_dose_id)
  FROM public.family_connections WHERE member_id=_dose.owner_id AND status='accepted';
  INSERT INTO public.admin_audit_log (admin_user_id, target_user_id, action, details)
  VALUES (_uid, _dose.owner_id, 'dose_skipped', jsonb_build_object('dose_id',_dose_id,'reason',_reason));
END; $$;

CREATE OR REPLACE FUNCTION public.snooze_dose(_dose_id uuid, _minutes int DEFAULT 10)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _uid uuid := auth.uid(); _dose record;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'unauthorized'; END IF;
  SELECT * INTO _dose FROM public.medicine_doses WHERE id=_dose_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'not found'; END IF;
  IF NOT public.can_manage_medicines(_uid, _dose.owner_id) THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF _minutes < 1 OR _minutes > 240 THEN RAISE EXCEPTION 'invalid minutes'; END IF;
  UPDATE public.medicine_doses
    SET status='snoozed', scheduled_at = scheduled_at + (_minutes || ' minutes')::interval
    WHERE id=_dose_id;
  INSERT INTO public.admin_audit_log (admin_user_id, target_user_id, action, details)
  VALUES (_uid, _dose.owner_id, 'dose_snoozed', jsonb_build_object('dose_id',_dose_id,'minutes',_minutes));
END; $$;

CREATE OR REPLACE FUNCTION public.send_reminder_now(_schedule_id uuid)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE _uid uuid := auth.uid(); _sched record; _dose_id uuid;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'unauthorized'; END IF;
  SELECT * INTO _sched FROM public.medicine_schedules WHERE id=_schedule_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'not found'; END IF;
  IF NOT public.can_manage_medicines(_uid, _sched.owner_id) THEN RAISE EXCEPTION 'forbidden'; END IF;
  INSERT INTO public.medicine_doses (schedule_id, owner_id, scheduled_at, status)
    VALUES (_schedule_id, _sched.owner_id, now(), 'pending')
    RETURNING id INTO _dose_id;
  INSERT INTO public.notifications (user_id, title, body, type, meta)
  VALUES (_sched.owner_id,
          'Reminder: ' || _sched.medicine_name,
          COALESCE(_sched.dosage,'') || CASE WHEN _sched.food_relation IS NOT NULL THEN ' • '||_sched.food_relation ELSE '' END,
          'info',
          jsonb_build_object('kind','dose_reminder','dose_id',_dose_id,'schedule_id',_schedule_id,
                             'medicine',_sched.medicine_name,'dosage',_sched.dosage,'purpose',_sched.purpose,
                             'quantity',_sched.quantity,'food',_sched.food_relation,'instructions',_sched.instructions));
  INSERT INTO public.admin_audit_log (admin_user_id, target_user_id, action, details)
  VALUES (_uid, _sched.owner_id, 'reminder_sent', jsonb_build_object('schedule_id',_schedule_id,'dose_id',_dose_id));
  RETURN _dose_id;
END; $$;

-- ==== realtime ====
ALTER PUBLICATION supabase_realtime ADD TABLE public.medicine_schedules;
ALTER PUBLICATION supabase_realtime ADD TABLE public.medicine_doses;
ALTER TABLE public.medicine_schedules REPLICA IDENTITY FULL;
ALTER TABLE public.medicine_doses REPLICA IDENTITY FULL;
