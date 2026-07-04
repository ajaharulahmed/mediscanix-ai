
-- Make the directory view use the caller's RLS
ALTER VIEW public.family_id_directory SET (security_invoker = true);

-- Lock down SECURITY DEFINER functions that should not be callable by end users
REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.generate_family_id() FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_family_admin(uuid, uuid) FROM anon, PUBLIC;
REVOKE EXECUTE ON FUNCTION public.is_family_member(uuid, uuid) FROM anon, PUBLIC;
