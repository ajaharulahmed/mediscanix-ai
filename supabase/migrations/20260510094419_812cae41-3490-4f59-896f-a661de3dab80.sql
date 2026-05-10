
ALTER TABLE public.feedback ADD COLUMN IF NOT EXISTS image_url text;

INSERT INTO storage.buckets (id, name, public)
VALUES ('feedback-images', 'feedback-images', true)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Anyone can upload feedback images"
ON storage.objects FOR INSERT TO anon, authenticated
WITH CHECK (bucket_id = 'feedback-images');

CREATE POLICY "Public can view feedback images"
ON storage.objects FOR SELECT TO anon, authenticated
USING (bucket_id = 'feedback-images');

CREATE POLICY "Admins can delete feedback images"
ON storage.objects FOR DELETE TO authenticated
USING (bucket_id = 'feedback-images' AND public.has_role(auth.uid(), 'admin'));
