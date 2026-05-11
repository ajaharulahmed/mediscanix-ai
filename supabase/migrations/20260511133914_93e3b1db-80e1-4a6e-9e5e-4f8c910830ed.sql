CREATE OR REPLACE FUNCTION public.get_public_reviews(_limit int DEFAULT 30)
RETURNS TABLE (id uuid, rating smallint, comment text, created_at timestamptz, display_name text)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT f.id, f.rating, f.comment, f.created_at,
         COALESCE(NULLIF(p.full_name, ''), 'Anonymous') AS display_name
  FROM public.feedback f
  LEFT JOIN public.profiles p ON p.user_id = f.user_id
  WHERE f.rating >= 1
  ORDER BY f.created_at DESC
  LIMIT GREATEST(1, LEAST(_limit, 100));
$$;

GRANT EXECUTE ON FUNCTION public.get_public_reviews(int) TO anon, authenticated;