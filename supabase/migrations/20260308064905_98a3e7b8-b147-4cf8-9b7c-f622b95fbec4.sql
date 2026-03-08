
-- Fix 1: Convert profiles RLS policies from RESTRICTIVE to PERMISSIVE
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can delete own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;

CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own profile" ON public.profiles FOR DELETE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT TO authenticated USING (has_role(auth.uid(), 'admin'::app_role));

-- Fix 2: Add ownership guard to check_rate_limit to prevent cross-user abuse
CREATE OR REPLACE FUNCTION public.check_rate_limit(
  _user_id uuid,
  _function_name text,
  _max_calls integer,
  _window_ms integer DEFAULT 3600000
)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _window_start timestamptz := now() - (_window_ms || ' milliseconds')::interval;
  _result record;
BEGIN
  -- Ownership guard: only allow checking own rate limit
  IF _user_id <> auth.uid() THEN
    RAISE EXCEPTION 'forbidden';
  END IF;

  DELETE FROM public.rate_limits
  WHERE user_id = _user_id
    AND function_name = _function_name
    AND window_start < _window_start;

  INSERT INTO public.rate_limits (user_id, function_name, window_start, call_count)
  VALUES (_user_id, _function_name, now(), 1)
  ON CONFLICT (user_id, function_name)
  DO UPDATE SET call_count = rate_limits.call_count + 1
  WHERE rate_limits.call_count < _max_calls
  RETURNING call_count INTO _result;

  RETURN _result.call_count IS NOT NULL;
END;
$$;
