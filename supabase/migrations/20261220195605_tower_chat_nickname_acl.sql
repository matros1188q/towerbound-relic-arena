-- The nickname helper is only called internally by the authenticated chat RPCs.
-- Do not expose it as a standalone SECURITY DEFINER endpoint.
revoke execute on function public.tb_chat_nickname(uuid) from authenticated;
