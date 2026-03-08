
-- Add unique constraint needed for atomic upsert
ALTER TABLE public.rate_limits ADD CONSTRAINT rate_limits_user_function_unique UNIQUE (user_id, function_name);

-- Create atomic rate limit check function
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
  -- Delete old windows
  DELETE FROM public.rate_limits
  WHERE user_id = _user_id
    AND function_name = _function_name
    AND window_start < _window_start;

  -- Atomic upsert with conditional increment
  INSERT INTO public.rate_limits (user_id, function_name, window_start, call_count)
  VALUES (_user_id, _function_name, now(), 1)
  ON CONFLICT (user_id, function_name)
  DO UPDATE SET call_count = rate_limits.call_count + 1
  WHERE rate_limits.call_count < _max_calls
  RETURNING call_count INTO _result;

  -- If no row returned, limit exceeded
  RETURN _result.call_count IS NOT NULL;
END;
$$;
