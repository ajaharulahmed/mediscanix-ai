-- Storage RLS for health-vault: files stored under {user_id}/...
CREATE POLICY "Users manage own vault files" ON storage.objects
  FOR ALL TO authenticated
  USING (
    bucket_id = 'health-vault'
    AND auth.uid()::text = (storage.foldername(name))[1]
  )
  WITH CHECK (
    bucket_id = 'health-vault'
    AND auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Family members can read shared vault files" ON storage.objects
  FOR SELECT TO authenticated
  USING (
    bucket_id = 'health-vault'
    AND EXISTS (
      SELECT 1 FROM public.vault_documents v
      WHERE v.storage_path = storage.objects.name
        AND v.shared_with_family = true
        AND v.group_id IS NOT NULL
        AND public.is_family_member(v.group_id, auth.uid())
    )
  );