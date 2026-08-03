-- 1. Retired family IDs
CREATE TABLE public.retired_family_ids (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  family_id text NOT NULL UNIQUE,
  retired_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.retired_family_ids TO authenticated;
GRANT ALL ON public.retired_family_ids TO service_role;
ALTER TABLE public.retired_family_ids ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can view retired ids"
  ON public.retired_family_ids FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 2. MSX generator
CREATE OR REPLACE FUNCTION public.generate_family_id(_name text DEFAULT NULL::text)
RETURNS text
LANGUAGE plpgsql
SET search_path TO 'public'
AS $function$
DECLARE
  candidate TEXT;
  tries INT := 0;
BEGIN
  LOOP
    tries := tries + 1;
    candidate := 'MSX-' || (100000 + floor(random()*900000))::int::text;
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE family_id = candidate)
       AND NOT EXISTS (SELECT 1 FROM public.retired_family_ids WHERE family_id = candidate) THEN
      RETURN candidate;
    END IF;
    IF tries > 200 THEN
      RETURN 'MSX-' || lpad((floor(random()*900000)+100000)::int::text, 6, '0');
    END IF;
  END LOOP;
END;
$function$;

CREATE OR REPLACE FUNCTION public.generate_family_id()
RETURNS text
LANGUAGE sql
SET search_path TO 'public'
AS $function$ SELECT public.generate_family_id(NULL::text) $function$;

-- 3. family_connections: relationship + removed status
ALTER TABLE public.family_connections
  ADD COLUMN IF NOT EXISTS relationship text NOT NULL DEFAULT 'Other';

-- 4. Family activity log
CREATE TABLE public.family_activity_log (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  connection_id uuid NOT NULL REFERENCES public.family_connections(id) ON DELETE CASCADE,
  action text NOT NULL,
  performed_by uuid NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX idx_family_activity_connection ON public.family_activity_log(connection_id, created_at DESC);
GRANT SELECT ON public.family_activity_log TO authenticated;
GRANT ALL ON public.family_activity_log TO service_role;
ALTER TABLE public.family_activity_log ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Parties can read their connection timeline"
  ON public.family_activity_log FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.family_connections fc
    WHERE fc.id = family_activity_log.connection_id
      AND (fc.admin_id = auth.uid() OR fc.member_id = auth.uid())
  ));
CREATE POLICY "Admins can read all timelines"
  ON public.family_activity_log FOR SELECT TO authenticated
  USING (public.has_role(auth.uid(), 'admin'));

-- 5. Normalize default permissions on accept
CREATE OR REPLACE FUNCTION public.accept_family_request(_connection_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE _uid uuid := auth.uid(); _row record;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'unauthorized'; END IF;
  SELECT * INTO _row FROM public.family_connections WHERE id=_connection_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'not found'; END IF;
  IF _row.member_id <> _uid THEN RAISE EXCEPTION 'forbidden'; END IF;
  UPDATE public.family_connections
    SET status='accepted',
        permissions = jsonb_build_object(
          'view_schedule', true,
          'receive_reminders', false,
          'view_vault', false,
          'upload_files', false,
          'receive_sos', false,
          'trigger_sos', false,
          'view_reports', false,
          'scan_prescriptions', false
        )
    WHERE id=_connection_id;
  INSERT INTO public.family_activity_log (connection_id, action, performed_by, details)
  VALUES (_connection_id, 'connection_accepted', _uid, '{}'::jsonb);
  INSERT INTO public.notifications (user_id, title, body, type, meta)
  VALUES (_row.admin_id, 'Family request accepted', 'Your family connection request was accepted.', 'success',
          jsonb_build_object('kind','family_accepted','connection_id',_connection_id));
  INSERT INTO public.admin_audit_log (admin_user_id, target_user_id, action, details)
  VALUES (_uid, _row.admin_id, 'family_request_accepted', jsonb_build_object('connection_id', _connection_id));
END; $function$;

-- 6. Set one permission
CREATE OR REPLACE FUNCTION public.set_connection_permission(_connection_id uuid, _key text, _enabled boolean)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE _uid uuid := auth.uid(); _row record; _other uuid;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'unauthorized'; END IF;
  IF _key NOT IN ('view_schedule','receive_reminders','view_vault','upload_files',
                  'receive_sos','trigger_sos','view_reports','scan_prescriptions') THEN
    RAISE EXCEPTION 'invalid permission key';
  END IF;
  SELECT * INTO _row FROM public.family_connections WHERE id=_connection_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'not found'; END IF;
  IF _row.member_id <> _uid THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF _row.status <> 'accepted' THEN RAISE EXCEPTION 'connection not active'; END IF;

  UPDATE public.family_connections
     SET permissions = COALESCE(permissions,'{}'::jsonb) || jsonb_build_object(_key, _enabled)
   WHERE id=_connection_id;

  _other := _row.admin_id;
  INSERT INTO public.family_activity_log (connection_id, action, performed_by, details)
  VALUES (_connection_id, 'permission_changed', _uid, jsonb_build_object('key',_key,'enabled',_enabled));
  INSERT INTO public.notifications (user_id, title, body, type, meta)
  VALUES (_other, 'Permission updated',
          'A family permission was ' || CASE WHEN _enabled THEN 'granted' ELSE 'revoked' END || ': ' || _key,
          'info', jsonb_build_object('kind','permission_changed','connection_id',_connection_id));
  INSERT INTO public.admin_audit_log (admin_user_id, target_user_id, action, details)
  VALUES (_uid, _other, 'family_permission_changed',
          jsonb_build_object('connection_id',_connection_id,'key',_key,'enabled',_enabled));
END; $function$;

-- 7. Set relationship
CREATE OR REPLACE FUNCTION public.set_connection_relationship(_connection_id uuid, _relationship text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE _uid uuid := auth.uid(); _row record;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'unauthorized'; END IF;
  IF _relationship NOT IN ('Parent','Child','Spouse','Sibling','Grandparent','Caregiver','Other') THEN
    RAISE EXCEPTION 'invalid relationship';
  END IF;
  SELECT * INTO _row FROM public.family_connections WHERE id=_connection_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'not found'; END IF;
  IF _row.admin_id <> _uid AND _row.member_id <> _uid THEN RAISE EXCEPTION 'forbidden'; END IF;
  UPDATE public.family_connections SET relationship=_relationship WHERE id=_connection_id;
  INSERT INTO public.family_activity_log (connection_id, action, performed_by, details)
  VALUES (_connection_id, 'relationship_changed', _uid, jsonb_build_object('relationship',_relationship));
END; $function$;

-- 8. Remove connection
CREATE OR REPLACE FUNCTION public.remove_family_connection(_connection_id uuid, _reason text DEFAULT NULL::text)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE _uid uuid := auth.uid(); _row record; _other uuid;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'unauthorized'; END IF;
  SELECT * INTO _row FROM public.family_connections WHERE id=_connection_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'not found'; END IF;
  IF _row.admin_id <> _uid AND _row.member_id <> _uid THEN RAISE EXCEPTION 'forbidden'; END IF;

  UPDATE public.family_connections
     SET status='removed', permissions='{}'::jsonb
   WHERE id=_connection_id;

  _other := CASE WHEN _row.admin_id = _uid THEN _row.member_id ELSE _row.admin_id END;
  INSERT INTO public.family_activity_log (connection_id, action, performed_by, details)
  VALUES (_connection_id, 'connection_removed', _uid, jsonb_build_object('reason',_reason));
  INSERT INTO public.notifications (user_id, title, body, type, meta)
  VALUES (_other, 'Family connection removed',
          COALESCE(_reason, 'A family connection was removed. Shared access has been revoked.'),
          'warning', jsonb_build_object('kind','connection_removed','connection_id',_connection_id));
  INSERT INTO public.admin_audit_log (admin_user_id, target_user_id, action, details)
  VALUES (_uid, _other, 'family_connection_removed',
          jsonb_build_object('connection_id',_connection_id,'reason',_reason));
END; $function$;

-- 9. Log request creation
CREATE OR REPLACE FUNCTION public.log_family_request()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
BEGIN
  INSERT INTO public.family_activity_log (connection_id, action, performed_by, details)
  VALUES (NEW.id, 'connection_requested', NEW.admin_id,
          jsonb_build_object('relationship', NEW.relationship));
  RETURN NEW;
END; $function$;

CREATE TRIGGER trg_log_family_request
AFTER INSERT ON public.family_connections
FOR EACH ROW EXECUTE FUNCTION public.log_family_request();

-- 10. Lock down execute
REVOKE EXECUTE ON FUNCTION public.set_connection_permission(uuid, text, boolean) FROM anon;
REVOKE EXECUTE ON FUNCTION public.set_connection_relationship(uuid, text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.remove_family_connection(uuid, text) FROM anon;
REVOKE EXECUTE ON FUNCTION public.generate_family_id(text) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.generate_family_id() FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.log_family_request() FROM anon, authenticated;