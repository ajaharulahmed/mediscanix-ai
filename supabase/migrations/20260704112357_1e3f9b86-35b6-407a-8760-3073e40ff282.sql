
-- Family ID + plan columns on profiles
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS family_id TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS plan TEXT NOT NULL DEFAULT 'free',
  ADD COLUMN IF NOT EXISTS plan_activated_at TIMESTAMPTZ;

-- Generator: AJ-NNNNNN, 6 unique digits (no repeated digit)
CREATE OR REPLACE FUNCTION public.generate_family_id()
RETURNS TEXT
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  digits INT[] := ARRAY[0,1,2,3,4,5,6,7,8,9];
  shuffled INT[];
  candidate TEXT;
  tries INT := 0;
BEGIN
  LOOP
    tries := tries + 1;
    -- Shuffle digits
    SELECT array_agg(d ORDER BY random()) INTO shuffled FROM unnest(digits) d;
    candidate := 'AJ-' ||
      shuffled[1]::TEXT || shuffled[2]::TEXT || shuffled[3]::TEXT ||
      shuffled[4]::TEXT || shuffled[5]::TEXT || shuffled[6]::TEXT;
    -- Ensure leading digit not zero (optional aesthetic)
    IF shuffled[1] = 0 THEN CONTINUE; END IF;
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE family_id = candidate) THEN
      RETURN candidate;
    END IF;
    IF tries > 50 THEN
      -- Extremely unlikely; fall back to random 6 unique-digit combo without leading-zero constraint
      RETURN 'AJ-' || lpad((floor(random()*900000)+100000)::INT::TEXT, 6, '0');
    END IF;
  END LOOP;
END;
$$;

-- Backfill existing users without family_id
DO $$
DECLARE r RECORD;
BEGIN
  FOR r IN SELECT user_id FROM public.profiles WHERE family_id IS NULL LOOP
    UPDATE public.profiles SET family_id = public.generate_family_id() WHERE user_id = r.user_id;
  END LOOP;
END $$;

-- Update handle_new_user trigger to also set family_id
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, family_id)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', ''), public.generate_family_id());
  RETURN NEW;
END;
$$;

-- Allow anyone authenticated to look up a profile by family_id (limited fields via view)
CREATE OR REPLACE VIEW public.family_id_directory AS
  SELECT user_id, family_id, full_name, avatar_url
  FROM public.profiles
  WHERE family_id IS NOT NULL;

GRANT SELECT ON public.family_id_directory TO authenticated;

-- family_connections
CREATE TABLE IF NOT EXISTS public.family_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  member_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','rejected','blocked')),
  permissions JSONB NOT NULL DEFAULT '{"medicines":true,"reminders":true,"vault":false,"sos":true}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(admin_id, member_id),
  CHECK (admin_id <> member_id)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.family_connections TO authenticated;
GRANT ALL ON public.family_connections TO service_role;

ALTER TABLE public.family_connections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Both parties can view connection"
  ON public.family_connections FOR SELECT TO authenticated
  USING (auth.uid() = admin_id OR auth.uid() = member_id OR public.has_role(auth.uid(),'admin'));

CREATE POLICY "Admin creates connection"
  ON public.family_connections FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = admin_id);

CREATE POLICY "Admin or member updates connection"
  ON public.family_connections FOR UPDATE TO authenticated
  USING (auth.uid() = admin_id OR auth.uid() = member_id OR public.has_role(auth.uid(),'admin'))
  WITH CHECK (auth.uid() = admin_id OR auth.uid() = member_id OR public.has_role(auth.uid(),'admin'));

CREATE POLICY "Admin deletes connection"
  ON public.family_connections FOR DELETE TO authenticated
  USING (auth.uid() = admin_id OR public.has_role(auth.uid(),'admin'));

CREATE TRIGGER family_connections_updated_at
  BEFORE UPDATE ON public.family_connections
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- payment_requests
CREATE TABLE IF NOT EXISTS public.payment_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  amount NUMERIC(10,2) NOT NULL DEFAULT 46.00,
  currency TEXT NOT NULL DEFAULT 'INR',
  txn_id TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  reviewed_by UUID REFERENCES auth.users(id),
  reviewed_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.payment_requests TO authenticated;
GRANT ALL ON public.payment_requests TO service_role;

ALTER TABLE public.payment_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "User views own payment requests"
  ON public.payment_requests FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.has_role(auth.uid(),'admin'));

CREATE POLICY "User creates own payment request"
  ON public.payment_requests FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND status = 'pending');

CREATE POLICY "Admin updates payment request"
  ON public.payment_requests FOR UPDATE TO authenticated
  USING (public.has_role(auth.uid(),'admin'))
  WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TRIGGER payment_requests_updated_at
  BEFORE UPDATE ON public.payment_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Realtime
ALTER PUBLICATION supabase_realtime ADD TABLE public.family_connections;
ALTER PUBLICATION supabase_realtime ADD TABLE public.payment_requests;
