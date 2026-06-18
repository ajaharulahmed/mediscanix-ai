DO $$ BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'search_logs' AND column_name = 'user_id' AND is_nullable = 'YES'
  ) THEN
    DELETE FROM public.search_logs WHERE user_id IS NULL;
    ALTER TABLE public.search_logs ALTER COLUMN user_id SET NOT NULL;
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='public' AND tablename='blood_donors' AND policyname='Donors can delete own record'
  ) THEN
    CREATE POLICY "Donors can delete own record"
      ON public.blood_donors
      FOR DELETE
      TO authenticated
      USING (auth.uid() = user_id);
  END IF;
END $$;

DO $$ BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname='storage' AND tablename='objects' AND policyname='feedback_images_update_own'
  ) THEN
    CREATE POLICY "feedback_images_update_own"
      ON storage.objects
      FOR UPDATE
      TO authenticated
      USING (bucket_id = 'feedback-images' AND auth.uid()::text = (storage.foldername(name))[1])
      WITH CHECK (bucket_id = 'feedback-images' AND auth.uid()::text = (storage.foldername(name))[1]);
  END IF;
END $$;