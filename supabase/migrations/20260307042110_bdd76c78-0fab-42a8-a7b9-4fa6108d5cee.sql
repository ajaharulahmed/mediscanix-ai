CREATE TABLE public.rate_limits (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  function_name text NOT NULL,
  window_start timestamp with time zone NOT NULL DEFAULT now(),
  call_count integer NOT NULL DEFAULT 1
);

ALTER TABLE public.rate_limits ENABLE ROW LEVEL SECURITY;

CREATE INDEX idx_rate_limits_user_fn_window ON public.rate_limits (user_id, function_name, window_start);

-- Only service role will access this table from edge functions
-- No user-facing policies needed