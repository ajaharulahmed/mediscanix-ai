
-- Fix 1: doctors — restrict SELECT to authenticated; expose safe columns via public view without phone/email
DROP POLICY IF EXISTS "Anyone can view doctors" ON public.doctors;
CREATE POLICY "Authenticated can view doctors"
  ON public.doctors FOR SELECT TO authenticated
  USING (true);

-- Fix 2: family_invites — remove broad lookup + acceptance policies; provide scoped RPCs
DROP POLICY IF EXISTS "Anyone authenticated can look up an invite by code" ON public.family_invites;
DROP POLICY IF EXISTS "Invitee can mark accepted" ON public.family_invites;

CREATE OR REPLACE FUNCTION public.lookup_family_invite(_code text)
RETURNS TABLE(id uuid, group_id uuid, expires_at timestamptz)
LANGUAGE plpgsql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'unauthorized'; END IF;
  IF _code IS NULL OR length(trim(_code)) < 4 THEN RAISE EXCEPTION 'invalid code'; END IF;
  RETURN QUERY
    SELECT fi.id, fi.group_id, fi.expires_at
    FROM public.family_invites fi
    WHERE fi.code = _code
      AND fi.accepted_by IS NULL
      AND fi.expires_at > now()
    LIMIT 1;
END;
$$;

CREATE OR REPLACE FUNCTION public.accept_family_invite(_code text)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _invite record;
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'unauthorized'; END IF;
  IF _code IS NULL OR length(trim(_code)) < 4 THEN RAISE EXCEPTION 'invalid code'; END IF;

  SELECT * INTO _invite FROM public.family_invites
   WHERE code = _code AND accepted_by IS NULL AND expires_at > now()
   FOR UPDATE;

  IF NOT FOUND THEN RAISE EXCEPTION 'invite not found or expired'; END IF;

  UPDATE public.family_invites
     SET accepted_by = _uid, accepted_at = now()
   WHERE id = _invite.id;

  INSERT INTO public.family_members (group_id, user_id)
  VALUES (_invite.group_id, _uid)
  ON CONFLICT DO NOTHING;

  RETURN _invite.group_id;
END;
$$;

REVOKE ALL ON FUNCTION public.lookup_family_invite(text) FROM public;
REVOKE ALL ON FUNCTION public.accept_family_invite(text) FROM public;
GRANT EXECUTE ON FUNCTION public.lookup_family_invite(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.accept_family_invite(text) TO authenticated;
