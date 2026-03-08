
-- Fix all RLS policies to be PERMISSIVE (they were created as RESTRICTIVE)

-- ========== favorites ==========
DROP POLICY IF EXISTS "Users can view own favorites" ON public.favorites;
DROP POLICY IF EXISTS "Users can insert own favorites" ON public.favorites;
DROP POLICY IF EXISTS "Users can delete own favorites" ON public.favorites;

CREATE POLICY "Users can view own favorites" ON public.favorites FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own favorites" ON public.favorites FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own favorites" ON public.favorites FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ========== profiles ==========
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can delete own profile" ON public.profiles;

CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins can view all profiles" ON public.profiles FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own profile" ON public.profiles FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ========== rate_limits ==========
DROP POLICY IF EXISTS "Users can view own rate limits" ON public.rate_limits;
DROP POLICY IF EXISTS "Users can insert own rate limits" ON public.rate_limits;
DROP POLICY IF EXISTS "Users can update own rate limits" ON public.rate_limits;

CREATE POLICY "Users can view own rate limits" ON public.rate_limits FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own rate limits" ON public.rate_limits FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own rate limits" ON public.rate_limits FOR UPDATE TO authenticated USING (auth.uid() = user_id);

-- ========== search_history ==========
DROP POLICY IF EXISTS "Users can view own history" ON public.search_history;
DROP POLICY IF EXISTS "Users can insert own history" ON public.search_history;
DROP POLICY IF EXISTS "Users can delete own history" ON public.search_history;

CREATE POLICY "Users can view own history" ON public.search_history FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own history" ON public.search_history FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own history" ON public.search_history FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- ========== search_logs ==========
DROP POLICY IF EXISTS "Admins can view search logs" ON public.search_logs;
DROP POLICY IF EXISTS "Users can insert search logs" ON public.search_logs;

CREATE POLICY "Admins can view search logs" ON public.search_logs FOR SELECT TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Users can insert search logs" ON public.search_logs FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- ========== user_roles ==========
DROP POLICY IF EXISTS "Users can view own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can manage roles" ON public.user_roles;

CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "Admins can manage roles" ON public.user_roles FOR ALL TO authenticated USING (public.has_role(auth.uid(), 'admin'));
