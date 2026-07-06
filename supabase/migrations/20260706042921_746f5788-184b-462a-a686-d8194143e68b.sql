
CREATE TABLE IF NOT EXISTS public.reminder_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_id uuid NOT NULL,
  recipient_id uuid NOT NULL,
  medicine_name text,
  message text,
  channel text NOT NULL DEFAULT 'in_app',
  delivery_status text NOT NULL DEFAULT 'sent',
  scheduled_for timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT ON public.reminder_history TO authenticated;
GRANT ALL ON public.reminder_history TO service_role;
ALTER TABLE public.reminder_history ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Sender or recipient can view history" ON public.reminder_history;
CREATE POLICY "Sender or recipient can view history"
  ON public.reminder_history FOR SELECT TO authenticated
  USING (sender_id = auth.uid() OR recipient_id = auth.uid() OR public.has_role(auth.uid(),'admin'));

DROP POLICY IF EXISTS "Only through RPC (deny direct insert)" ON public.reminder_history;
CREATE POLICY "Only through RPC (deny direct insert)"
  ON public.reminder_history FOR INSERT TO authenticated
  WITH CHECK (false);

CREATE INDEX IF NOT EXISTS reminder_history_recipient_idx ON public.reminder_history (recipient_id, created_at DESC);
CREATE INDEX IF NOT EXISTS reminder_history_sender_idx ON public.reminder_history (sender_id, created_at DESC);

DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.reminder_history;
  EXCEPTION WHEN duplicate_object THEN NULL; END;
END $$;

CREATE OR REPLACE FUNCTION public.can_send_reminder(_sender uuid, _recipient uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.family_connections
    WHERE admin_id = _sender AND member_id = _recipient AND status = 'accepted'
  ) OR EXISTS (
    SELECT 1 FROM public.caregiver_permissions
    WHERE caregiver_id = _sender AND owner_id = _recipient AND can_view_reminders = true
  )
$$;

CREATE OR REPLACE FUNCTION public.send_manual_reminder(
  _recipient uuid,
  _medicine_name text,
  _message text,
  _scheduled_for timestamptz DEFAULT NULL
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _uid uuid := auth.uid();
  _hist_id uuid;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'unauthorized'; END IF;
  IF _recipient IS NULL OR _recipient = _uid THEN RAISE EXCEPTION 'invalid recipient'; END IF;
  IF NOT public.can_send_reminder(_uid, _recipient) THEN
    RAISE EXCEPTION 'forbidden';
  END IF;
  IF _message IS NULL OR length(trim(_message)) = 0 THEN RAISE EXCEPTION 'message required'; END IF;
  IF length(_message) > 500 THEN RAISE EXCEPTION 'message too long'; END IF;

  INSERT INTO public.reminder_history (sender_id, recipient_id, medicine_name, message, scheduled_for, delivery_status)
  VALUES (_uid, _recipient, _medicine_name, _message, _scheduled_for, 'sent')
  RETURNING id INTO _hist_id;

  INSERT INTO public.notifications (user_id, title, body, type, meta)
  VALUES (
    _recipient,
    COALESCE('Reminder: ' || _medicine_name, 'Family reminder'),
    _message,
    'info',
    jsonb_build_object('kind','reminder','from', _uid, 'history_id', _hist_id, 'scheduled_for', _scheduled_for)
  );

  INSERT INTO public.admin_audit_log (admin_user_id, target_user_id, action, details)
  VALUES (_uid, _recipient, 'send_reminder', jsonb_build_object('medicine', _medicine_name, 'history_id', _hist_id));

  RETURN _hist_id;
END;
$$;
REVOKE ALL ON FUNCTION public.send_manual_reminder(uuid, text, text, timestamptz) FROM public;
GRANT EXECUTE ON FUNCTION public.send_manual_reminder(uuid, text, text, timestamptz) TO authenticated;

CREATE OR REPLACE FUNCTION public.review_payment_request(
  _request_id uuid,
  _approve boolean,
  _notes text DEFAULT NULL
) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  _uid uuid := auth.uid();
  _req record;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'unauthorized'; END IF;
  IF NOT public.has_role(_uid, 'admin') THEN RAISE EXCEPTION 'forbidden'; END IF;

  SELECT * INTO _req FROM public.payment_requests WHERE id = _request_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'not found'; END IF;
  IF _req.status <> 'pending' THEN RAISE EXCEPTION 'already reviewed'; END IF;

  UPDATE public.payment_requests
    SET status = CASE WHEN _approve THEN 'approved' ELSE 'rejected' END,
        reviewed_by = _uid, reviewed_at = now(),
        notes = COALESCE(_notes, notes)
    WHERE id = _request_id;

  IF _approve THEN
    UPDATE public.profiles SET plan = 'premium', plan_activated_at = now() WHERE user_id = _req.user_id;
  END IF;

  INSERT INTO public.notifications (user_id, title, body, type, meta)
  VALUES (
    _req.user_id,
    CASE WHEN _approve THEN 'Premium activated' ELSE 'Payment rejected' END,
    CASE WHEN _approve
      THEN 'Your MediScanix AI premium plan is now active. Enjoy unlimited family connections!'
      ELSE COALESCE(_notes, 'Your payment could not be verified. Please contact support.')
    END,
    CASE WHEN _approve THEN 'success' ELSE 'warning' END,
    jsonb_build_object('kind','payment_review','request_id', _request_id, 'approved', _approve)
  );

  INSERT INTO public.admin_audit_log (admin_user_id, target_user_id, action, details)
  VALUES (_uid, _req.user_id, CASE WHEN _approve THEN 'payment_approved' ELSE 'payment_rejected' END,
          jsonb_build_object('request_id', _request_id, 'txn_id', _req.txn_id, 'amount', _req.amount));
END;
$$;
REVOKE ALL ON FUNCTION public.review_payment_request(uuid, boolean, text) FROM public;
GRANT EXECUTE ON FUNCTION public.review_payment_request(uuid, boolean, text) TO authenticated;
