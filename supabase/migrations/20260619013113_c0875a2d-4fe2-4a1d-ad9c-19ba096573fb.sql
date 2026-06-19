-- Restrict trigger-only function from API callers.
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.handle_new_user() TO service_role;

-- Keep role checks callable only by signed-in users and service/admin infrastructure.
REVOKE ALL ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

-- Keep rate limiting backend-only.
REVOKE ALL ON FUNCTION public.check_rate_limit(uuid, text, integer, integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_rate_limit(uuid, text, integer, integer) TO service_role;

-- Donor search requires auth and a precise filter.
REVOKE ALL ON FUNCTION public.search_blood_donors(text, text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.search_blood_donors(text, text, integer) TO authenticated, service_role;

-- Public reviews don't need elevated privileges because the feedback/profile data
-- they return is already constrained by the query itself. Make the function invoker-safe.
CREATE OR REPLACE FUNCTION public.get_public_reviews(_limit integer DEFAULT 30)
RETURNS TABLE(id uuid, rating smallint, comment text, created_at timestamp with time zone, display_name text)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path TO 'public'
AS $function$
  SELECT f.id, f.rating, f.comment, f.created_at,
         COALESCE(NULLIF(p.full_name, ''), 'Anonymous') AS display_name
  FROM public.feedback f
  LEFT JOIN public.profiles p ON p.user_id = f.user_id
  WHERE f.rating >= 1
  ORDER BY f.created_at DESC
  LIMIT GREATEST(1, LEAST(_limit, 100));
$function$;

REVOKE ALL ON FUNCTION public.get_public_reviews(integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_reviews(integer) TO anon, authenticated, service_role;