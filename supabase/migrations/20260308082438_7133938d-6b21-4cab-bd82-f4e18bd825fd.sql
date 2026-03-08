
-- Add RLS policies to rate_limits table
-- rate_limits is only accessed by the check_rate_limit SECURITY DEFINER function,
-- so we add minimal policies: users can view/manage their own records

CREATE POLICY "Users can view own rate limits" ON public.rate_limits
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own rate limits" ON public.rate_limits
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own rate limits" ON public.rate_limits
  FOR UPDATE TO authenticated USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own rate limits" ON public.rate_limits
  FOR DELETE TO authenticated USING (auth.uid() = user_id);
