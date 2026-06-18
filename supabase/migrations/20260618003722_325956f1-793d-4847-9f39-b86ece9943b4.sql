DROP POLICY IF EXISTS "Users can insert own rate limits" ON public.rate_limits;
DROP POLICY IF EXISTS "Users can update own rate limits" ON public.rate_limits;
REVOKE INSERT, UPDATE, DELETE ON public.rate_limits FROM authenticated;
REVOKE INSERT, UPDATE, DELETE ON public.rate_limits FROM anon;

DROP POLICY IF EXISTS "Donors can update own record" ON public.blood_donors;
CREATE POLICY "Donors can update own record"
ON public.blood_donors FOR UPDATE TO authenticated
USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Receivers can update own request" ON public.blood_receivers;
CREATE POLICY "Receivers can update own request"
ON public.blood_receivers FOR UPDATE TO authenticated
USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);