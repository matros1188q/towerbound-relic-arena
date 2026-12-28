-- Only expose the caller's own membership for the character deletion dialog.
create or replace function public.tb_hero_guild_deletion_check(p_character_id text)
returns text language sql stable security definer set search_path = '' as $$
 select coalesce((select case when m.role='leader' then 'leader' else 'member' end
 from public.tb_guild_members m
 where m.user_id=auth.uid() and m.character_id=p_character_id and m.left_at is null),
 'none')
$$;
revoke all on function public.tb_hero_guild_deletion_check(text) from public,anon;
grant execute on function public.tb_hero_guild_deletion_check(text) to authenticated;
