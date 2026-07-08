
-- Tighten SELECT on doctors: only owner or admin sees full row (including phone/email)
DROP POLICY IF EXISTS "Authenticated can view doctors" ON public.doctors;

CREATE POLICY "Doctor or admin can view full record"
ON public.doctors
FOR SELECT
TO authenticated
USING (auth.uid() = user_id OR public.has_role(auth.uid(), 'admin'));

-- Public-safe directory view without phone/email
CREATE OR REPLACE VIEW public.doctors_public
WITH (security_invoker = true)
AS
SELECT id, user_id, full_name, specialty, clinic_name, city, years_experience,
       rating, bio, available, created_at, updated_at
FROM public.doctors
WHERE available = true;

GRANT SELECT ON public.doctors_public TO authenticated, anon;
