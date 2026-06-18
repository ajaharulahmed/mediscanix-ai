
-- blood_donors: require auth + ownership
DROP POLICY IF EXISTS "Anyone can view donors" ON public.blood_donors;
DROP POLICY IF EXISTS "Anyone can register as donor" ON public.blood_donors;

CREATE POLICY "Authenticated users can view donors"
  ON public.blood_donors FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can register as donor"
  ON public.blood_donors FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- blood_receivers: require auth + ownership; add self-view
DROP POLICY IF EXISTS "Anyone can submit receiver request" ON public.blood_receivers;

CREATE POLICY "Authenticated users can submit receiver request"
  ON public.blood_receivers FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can view own receiver requests"
  ON public.blood_receivers FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- feedback: require auth + ownership for INSERT
DROP POLICY IF EXISTS "Anyone can submit feedback" ON public.feedback;

CREATE POLICY "Authenticated users can submit feedback"
  ON public.feedback FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- storage.objects: lock down feedback-images
DROP POLICY IF EXISTS "Anyone can upload feedback images" ON storage.objects;
DROP POLICY IF EXISTS "Public can view feedback images" ON storage.objects;

CREATE POLICY "Authenticated users upload own feedback images"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'feedback-images'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

CREATE POLICY "Owners can view their feedback images"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'feedback-images'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.has_role(auth.uid(), 'admin'::public.app_role)
    )
  );

-- Revoke EXECUTE on SECURITY DEFINER functions from anon (and authenticated where unnecessary)
REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM anon;
REVOKE EXECUTE ON FUNCTION public.check_rate_limit(uuid, text, integer, integer) FROM anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.get_public_reviews(integer) FROM authenticated;
-- keep anon EXECUTE on get_public_reviews for the public reviews section
GRANT EXECUTE ON FUNCTION public.get_public_reviews(integer) TO anon;
GRANT EXECUTE ON FUNCTION public.check_rate_limit(uuid, text, integer, integer) TO service_role;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated;
