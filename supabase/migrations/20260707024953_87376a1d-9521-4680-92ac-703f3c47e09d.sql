
-- Family ID: prefix = first 2 uppercase letters of user's full name (fallback random letters), then unique 6-digit number
CREATE OR REPLACE FUNCTION public.generate_family_id(_name TEXT DEFAULT NULL)
RETURNS TEXT
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  letters TEXT;
  cleaned TEXT;
  candidate TEXT;
  tries INT := 0;
  num TEXT;
BEGIN
  -- Extract only A-Z letters from name, uppercase
  cleaned := upper(regexp_replace(COALESCE(_name, ''), '[^A-Za-z]', '', 'g'));
  IF length(cleaned) >= 2 THEN
    letters := substr(cleaned, 1, 2);
  ELSIF length(cleaned) = 1 THEN
    letters := cleaned || chr(65 + floor(random()*26)::int);
  ELSE
    letters := chr(65 + floor(random()*26)::int) || chr(65 + floor(random()*26)::int);
  END IF;

  LOOP
    tries := tries + 1;
    -- 6-digit number, no leading zero
    num := (100000 + floor(random()*900000))::int::text;
    candidate := letters || '-' || num;
    IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE family_id = candidate) THEN
      RETURN candidate;
    END IF;
    IF tries > 100 THEN
      RETURN letters || '-' || lpad((floor(random()*900000)+100000)::int::text, 6, '0') || floor(random()*10)::text;
    END IF;
  END LOOP;
END;
$$;

-- Update signup trigger to pass user's name
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name, family_id)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    public.generate_family_id(NEW.raw_user_meta_data->>'full_name')
  );
  RETURN NEW;
END;
$$;

-- Prevent Family ID from ever being changed after creation
CREATE OR REPLACE FUNCTION public.protect_family_id()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF OLD.family_id IS NOT NULL AND NEW.family_id IS DISTINCT FROM OLD.family_id THEN
    RAISE EXCEPTION 'family_id is permanent and cannot be modified';
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS protect_family_id_trg ON public.profiles;
CREATE TRIGGER protect_family_id_trg
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_family_id();

-- Backfill any missing family_ids using existing full_name
UPDATE public.profiles
SET family_id = public.generate_family_id(full_name)
WHERE family_id IS NULL;
