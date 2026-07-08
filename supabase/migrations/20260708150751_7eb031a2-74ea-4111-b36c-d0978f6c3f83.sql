
REVOKE EXECUTE ON FUNCTION public.can_manage_medicines(uuid,uuid) FROM public;
REVOKE EXECUTE ON FUNCTION public.accept_family_request(uuid) FROM public;
REVOKE EXECUTE ON FUNCTION public.decline_family_request(uuid) FROM public;
REVOKE EXECUTE ON FUNCTION public.block_family_request(uuid) FROM public;
REVOKE EXECUTE ON FUNCTION public.mark_dose_taken(uuid) FROM public;
REVOKE EXECUTE ON FUNCTION public.mark_dose_skipped(uuid,text) FROM public;
REVOKE EXECUTE ON FUNCTION public.snooze_dose(uuid,int) FROM public;
REVOKE EXECUTE ON FUNCTION public.send_reminder_now(uuid) FROM public;

GRANT EXECUTE ON FUNCTION public.can_manage_medicines(uuid,uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.accept_family_request(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.decline_family_request(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.block_family_request(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_dose_taken(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.mark_dose_skipped(uuid,text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.snooze_dose(uuid,int) TO authenticated;
GRANT EXECUTE ON FUNCTION public.send_reminder_now(uuid) TO authenticated;
