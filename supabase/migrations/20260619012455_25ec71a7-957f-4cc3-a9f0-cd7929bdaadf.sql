
-- 1) Tighten blood_donors SELECT: drop the broad authenticated-read policy
DROP POLICY IF EXISTS "Authenticated users can view donors" ON public.blood_donors;

-- Users can read only their own donor row
CREATE POLICY "Donors can view own record"
ON public.blood_donors
FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Admins can view all donor rows (for moderation)
CREATE POLICY "Admins can view all donors"
ON public.blood_donors
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- 2) Secure discovery RPC for receivers (returns matched donors by blood group + PIN)
CREATE OR REPLACE FUNCTION public.search_blood_donors(
  _blood_group text,
  _pin_code text,
  _limit int DEFAULT 50
)
RETURNS TABLE (
  id uuid,
  name text,
  blood_group text,
  gender text,
  age int,
  phone text,
  pin_code text,
  city text
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Require authenticated session
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'unauthorized';
  END IF;

  -- Require precise filter so this cannot be used to dump the table
  IF _blood_group IS NULL OR _pin_code IS NULL
     OR length(trim(_blood_group)) = 0 OR length(trim(_pin_code)) <> 6 THEN
    RAISE EXCEPTION 'invalid filter';
  END IF;

  RETURN QUERY
    SELECT d.id, d.name, d.blood_group, d.gender, d.age, d.phone, d.pin_code, d.city
    FROM public.blood_donors d
    WHERE d.blood_group = _blood_group
      AND d.pin_code = _pin_code
    ORDER BY d.created_at DESC
    LIMIT GREATEST(1, LEAST(_limit, 100));
END;
$$;

REVOKE ALL ON FUNCTION public.search_blood_donors(text, text, int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.search_blood_donors(text, text, int) TO authenticated;
