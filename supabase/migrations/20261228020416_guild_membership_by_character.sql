-- Keep rewards and contribution limits account-wide. Membership belongs to a hero.
alter table public.tb_guild_members add column character_id text;
alter table public.tb_guild_boss_attempts add column character_id text;
-- Prefer a verified weekly contract, then the earliest guild message, before the mutable leaderboard nickname.
with owners as (
 select m.id, x.h from public.tb_guild_members m join public.player_saves s using(user_id)
 cross join lateral (
 select h from jsonb_array_elements((s.save_data#>>'{keys,tb-rpg-v2}')::jsonb->'characters') with ordinality as ch(h,pos)
 where length(h->>'id') between 1 and 128
 order by exists(select from public.tb_guild_class_tasks t where t.membership_id=m.id and t.hero_id=h->>'id') desc,
 (h->>'name'=(select nickname from public.tb_guild_messages where guild_id=m.guild_id and user_id=m.user_id and created_at>=m.joined_at order by created_at limit 1)) desc nulls last,
 (h->>'name'=m.nickname) desc nulls last,pos limit 1) x where m.left_at is null)
update public.tb_guild_members m set character_id=h->>'id',nickname=h->>'name',class_id=h->>'classId',level=(h->>'level')::int from owners where owners.id=m.id;
alter table public.tb_guild_members add constraint tb_active_hero_required check(left_at is not null or character_id is not null);
create unique index tb_guild_one_active_per_character on public.tb_guild_members(user_id,character_id) where left_at is null;
drop index public.tb_guild_one_active_membership;
update public.tb_guild_boss_attempts a set character_id=m.character_id from public.tb_guild_members m where a.guild_id=m.guild_id and a.user_id=m.user_id and m.left_at is null;
create or replace function public.tb_current_guild_hero() returns jsonb language plpgsql stable security definer set search_path='' as $$
declare game jsonb; hero jsonb;
begin
 select (save_data#>>'{keys,tb-rpg-v2}')::jsonb into game from public.player_saves where user_id=auth.uid();
 select h into hero from jsonb_array_elements(game->'characters') h where h->>'id'=game->>'activeCharacterId' and length(h->>'id') between 1 and 128;
 if hero is null then raise exception 'GUILD_HERO_SYNC'; end if;
 return hero;
end $$;
revoke all on function public.tb_current_guild_hero() from public,anon,authenticated;
CREATE OR REPLACE FUNCTION public.tb_guild_snapshot()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_user uuid:=auth.uid();v_guild uuid;v_week date;v_json jsonb;v_day date:=(now() at time zone 'Europe/Berlin')::date;
begin
 if v_user is null then raise exception 'AUTH_REQUIRED';end if;
 select guild_id into v_guild from public.tb_guild_members where user_id=v_user and character_id=(public.tb_current_guild_hero()->>'id') and left_at is null;
 if v_guild is null then
  return jsonb_build_object('member',false,'guilds',(select coalesce(jsonb_agg(jsonb_build_object('id',g.id,'name',g.name,'tag',g.tag,'members',(select count(*) from public.tb_guild_members m where m.guild_id=g.id and m.left_at is null),'leader',g.leader_user_id)),'[]'::jsonb) from public.tb_guilds g where g.is_open));
 end if;
 update public.tb_guild_members m set last_seen_at=now(),nickname=h->>'name',class_id=h->>'classId',level=(h->>'level')::int
 from public.tb_current_guild_hero() h where m.guild_id=v_guild and m.user_id=v_user and m.character_id=h->>'id' and m.left_at is null;
 v_week:=public.tb_guild_ensure_week(v_guild);
 select jsonb_build_object(
  'member',true,'guild',jsonb_build_object('id',g.id,'name',g.name,'tag',g.tag,'leader_user_id',g.leader_user_id,'created_at',g.created_at,'is_leader',exists(select from public.tb_guild_members where guild_id=g.id and user_id=v_user and character_id=(public.tb_current_guild_hero()->>'id') and role='leader' and left_at is null)),
  'members',(select coalesce(jsonb_agg(jsonb_build_object('user_id',m.user_id,'character_id',m.character_id,'nickname',m.nickname,'class_id',m.class_id,'level',m.level,'role',m.role,'online',(m.last_seen_at>now()-interval '90 seconds'),'joined_at',m.joined_at) order by (m.role='leader') desc,m.level desc,m.nickname),'[]'::jsonb) from public.tb_guild_members m where m.guild_id=g.id and m.left_at is null),
  'treasury',(select to_jsonb(t) from public.tb_guild_treasuries t where t.guild_id=g.id),
  'buffs',(select coalesce(jsonb_object_agg(b.buff_key,b.level),'{}'::jsonb) from public.tb_guild_buffs b where b.guild_id=g.id),
  'daily_bonus',(select coalesce(to_jsonb(d),'{}'::jsonb) from public.tb_guild_daily_bonuses d where d.guild_id=g.id and d.day=v_day),
  'contributions_today',jsonb_build_object('silver',(select count(*) from public.tb_guild_contributions c where c.user_id=v_user and c.currency='silver' and (c.created_at at time zone 'Europe/Berlin')::date=v_day),'diamonds',(select count(*) from public.tb_guild_contributions c where c.user_id=v_user and c.currency='diamonds' and (c.created_at at time zone 'Europe/Berlin')::date=v_day)),
  'boss',(select to_jsonb(b) from public.tb_guild_boss_weeks b where b.guild_id=g.id and b.week_start=v_week),
  'leaderboard',(select coalesce(jsonb_agg(x),'[]'::jsonb) from (select a.user_id,a.character_id,m.nickname,sum(a.damage)::bigint damage from public.tb_guild_boss_attempts a left join lateral (select nickname from public.tb_guild_members where guild_id=a.guild_id and user_id=a.user_id and character_id=a.character_id order by joined_at desc limit 1) m on true where a.guild_id=g.id and a.week_start=v_week and a.status='finished' group by a.user_id,a.character_id,m.nickname order by sum(a.damage) desc,min(a.finished_at) asc,a.user_id limit 20)x),
  'my_last_attempt',(select max(a.started_at) from public.tb_guild_boss_attempts a where a.guild_id=g.id and a.user_id=v_user),
  'chat',(select coalesce(jsonb_agg(x order by x.created_at),'[]'::jsonb) from (select id,nickname,body,created_at,user_id from public.tb_guild_messages where guild_id=g.id order by created_at desc limit 60)x)
 ) into v_json from public.tb_guilds g where g.id=v_guild;
 return coalesce(v_json,jsonb_build_object('member',false));
end $function$;
create or replace function public.tb_hero_guild_snapshot(p_character_id text) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.player_saves where user_id=auth.uid() for update;
 if p_character_id is distinct from (public.tb_current_guild_hero()->>'id') then raise exception 'GUILD_HERO_SYNC'; end if;
 return public.tb_guild_snapshot();
end $$;
revoke all on function public.tb_hero_guild_snapshot(p_character_id text) from public, anon;
grant execute on function public.tb_hero_guild_snapshot(p_character_id text) to authenticated;
CREATE OR REPLACE FUNCTION public.tb_guild_create(p_name text, p_tag text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_user uuid:=auth.uid();v_id uuid;v_nick text;v_class text;v_level integer:=1;
begin
 if v_user is null then raise exception 'AUTH_REQUIRED';end if;
 if exists(select 1 from public.tb_guild_members where user_id=v_user and character_id=(public.tb_current_guild_hero()->>'id') and left_at is null) then raise exception 'ALREADY_IN_GUILD';end if;
 if char_length(trim(p_name)) not between 3 and 24 then raise exception 'GUILD_NAME_LENGTH';end if;
 if char_length(trim(p_tag)) not between 2 and 5 then raise exception 'GUILD_TAG_LENGTH';end if;
 select h->>'name',h->>'classId',(h->>'level')::int into v_nick,v_class,v_level from public.tb_current_guild_hero() as h;
 insert into public.tb_guilds(name,tag,leader_user_id) values(trim(p_name),upper(trim(p_tag)),v_user) returning id into v_id;
 insert into public.tb_guild_members(guild_id,user_id,character_id,role,nickname,class_id,level) values(v_id,v_user,(public.tb_current_guild_hero()->>'id'),'leader',v_nick,v_class,v_level);
 insert into public.tb_guild_treasuries(guild_id) values(v_id);
 insert into public.tb_guild_boss_weeks(guild_id,week_start,leader_user_id) values(v_id,public.tb_guild_week_start(),v_user);
 return jsonb_build_object('guild_id',v_id,'name',trim(p_name),'tag',upper(trim(p_tag)));
end $function$;
create or replace function public.tb_hero_guild_create(p_character_id text, p_name text, p_tag text) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.player_saves where user_id=auth.uid() for update;
 if p_character_id is distinct from (public.tb_current_guild_hero()->>'id') then raise exception 'GUILD_HERO_SYNC'; end if;
 return public.tb_guild_create(p_name,p_tag);
end $$;
revoke all on function public.tb_hero_guild_create(p_character_id text, p_name text, p_tag text) from public, anon;
grant execute on function public.tb_hero_guild_create(p_character_id text, p_name text, p_tag text) to authenticated;
CREATE OR REPLACE FUNCTION public.tb_guild_join(p_guild uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_user uuid:=auth.uid();v_nick text;v_class text;v_level integer:=1;
begin
 if v_user is null then raise exception 'AUTH_REQUIRED';end if;
 if exists(select 1 from public.tb_guild_members where user_id=v_user and character_id=(public.tb_current_guild_hero()->>'id') and left_at is null) then raise exception 'ALREADY_IN_GUILD';end if;
 if not exists(select 1 from public.tb_guilds where id=p_guild and is_open) then raise exception 'GUILD_NOT_FOUND';end if;
 select h->>'name',h->>'classId',(h->>'level')::int into v_nick,v_class,v_level from public.tb_current_guild_hero() as h;
 insert into public.tb_guild_members(guild_id,user_id,character_id,role,nickname,class_id,level) values(p_guild,v_user,(public.tb_current_guild_hero()->>'id'),'member',coalesce(v_nick,'Герой'),coalesce(v_class,''),coalesce(v_level,1));
end $function$;
create or replace function public.tb_hero_guild_join(p_character_id text, p_guild uuid) returns void language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.player_saves where user_id=auth.uid() for update;
 if p_character_id is distinct from (public.tb_current_guild_hero()->>'id') then raise exception 'GUILD_HERO_SYNC'; end if;
 perform public.tb_guild_join(p_guild);
end $$;
revoke all on function public.tb_hero_guild_join(p_character_id text, p_guild uuid) from public, anon;
grant execute on function public.tb_hero_guild_join(p_character_id text, p_guild uuid) to authenticated;
CREATE OR REPLACE FUNCTION public.tb_guild_leave()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin update public.tb_guild_members set left_at=now() where user_id=auth.uid() and character_id=(public.tb_current_guild_hero()->>'id') and left_at is null and role<>'leader';if not found then raise exception 'LEADER_CANNOT_LEAVE';end if;end $function$;
create or replace function public.tb_hero_guild_leave(p_character_id text) returns void language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.player_saves where user_id=auth.uid() for update;
 if p_character_id is distinct from (public.tb_current_guild_hero()->>'id') then raise exception 'GUILD_HERO_SYNC'; end if;
 perform public.tb_guild_leave();
end $$;
revoke all on function public.tb_hero_guild_leave(p_character_id text) from public, anon;
grant execute on function public.tb_hero_guild_leave(p_character_id text) to authenticated;
CREATE OR REPLACE FUNCTION public.tb_guild_disband()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_guild uuid;begin select id into v_guild from public.tb_guilds where leader_user_id=auth.uid() and id in (select guild_id from public.tb_guild_members where user_id=auth.uid() and character_id=(public.tb_current_guild_hero()->>'id') and role='leader' and left_at is null) for update;if not found then raise exception 'LEADER_ONLY';end if;delete from public.tb_guilds where id=v_guild;end $function$;
create or replace function public.tb_hero_guild_disband(p_character_id text) returns void language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.player_saves where user_id=auth.uid() for update;
 if p_character_id is distinct from (public.tb_current_guild_hero()->>'id') then raise exception 'GUILD_HERO_SYNC'; end if;
 perform public.tb_guild_disband();
end $$;
revoke all on function public.tb_hero_guild_disband(p_character_id text) from public, anon;
grant execute on function public.tb_hero_guild_disband(p_character_id text) to authenticated;
CREATE OR REPLACE FUNCTION public.tb_guild_buy_buff(p_buff_key text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_user uuid:=auth.uid();v_guild uuid;v_level integer;v_cost bigint;v_currency text;
begin
 select id into v_guild from public.tb_guilds where leader_user_id=v_user and id in (select guild_id from public.tb_guild_members where user_id=auth.uid() and character_id=(public.tb_current_guild_hero()->>'id') and role='leader' and left_at is null) for update;if v_guild is null then raise exception 'LEADER_ONLY';end if;
 if p_buff_key not in ('attack','magic_attack','crit_damage','crit_chance','hp','defense','drop','experience','poison_resist','bleed_resist') then raise exception 'INVALID_BUFF';end if;
 insert into public.tb_guild_buffs(guild_id,buff_key,level) values(v_guild,p_buff_key,0) on conflict do nothing;
 select level into v_level from public.tb_guild_buffs where guild_id=v_guild and buff_key=p_buff_key for update;if v_level>=5 then raise exception 'BUFF_MAX_LEVEL';end if;
 if v_level<2 then v_currency:='silver';v_cost:=500000;else v_currency:='diamonds';v_cost:=case v_level when 2 then 1000 when 3 then 2000 else 4000 end;end if;
 if v_currency='silver' then update public.tb_guild_treasuries set silver=silver-v_cost,updated_at=now() where guild_id=v_guild and silver>=v_cost;
 else update public.tb_guild_treasuries set diamonds=diamonds-v_cost,updated_at=now() where guild_id=v_guild and diamonds>=v_cost;end if;
 if not found then raise exception 'TREASURY_NOT_ENOUGH';end if;
 update public.tb_guild_buffs set level=level+1,updated_at=now() where guild_id=v_guild and buff_key=p_buff_key returning level into v_level;
 return jsonb_build_object('ok',true,'buff',p_buff_key,'level',v_level,'currency',v_currency,'cost',v_cost);
end $function$;
create or replace function public.tb_hero_guild_buy_buff(p_character_id text, p_buff_key text) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.player_saves where user_id=auth.uid() for update;
 if p_character_id is distinct from (public.tb_current_guild_hero()->>'id') then raise exception 'GUILD_HERO_SYNC'; end if;
 return public.tb_guild_buy_buff(p_buff_key);
end $$;
revoke all on function public.tb_hero_guild_buy_buff(p_character_id text, p_buff_key text) from public, anon;
grant execute on function public.tb_hero_guild_buy_buff(p_character_id text, p_buff_key text) to authenticated;
CREATE OR REPLACE FUNCTION public.tb_guild_deposit(p_currency text, p_amount bigint)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_user uuid:=auth.uid();v_guild uuid;v_today date:=(now() at time zone 'Europe/Berlin')::date;v_count integer;
begin
 select guild_id into v_guild from public.tb_guild_members where user_id=v_user and character_id=(public.tb_current_guild_hero()->>'id') and left_at is null;
 if v_guild is null then raise exception 'NOT_IN_GUILD';end if;
 perform pg_advisory_xact_lock(hashtextextended(v_user::text||':'||p_currency,31));
 if p_currency='silver' then
  if p_amount not between 1000 and 100000 then raise exception 'SILVER_RANGE';end if;
 else
  if p_currency<>'diamonds' or p_amount not between 5 and 100 then raise exception 'DIAMOND_RANGE';end if;
 end if;
 select count(*) into v_count from public.tb_guild_contributions where user_id=v_user and currency=p_currency and (created_at at time zone 'Europe/Berlin')::date=v_today;
 if v_count>=5 then raise exception 'DAILY_DEPOSIT_LIMIT';end if;
 if p_currency='silver' then perform public.tb_guild_adjust_wallet(v_user,-p_amount,0);
 else perform public.tb_guild_adjust_wallet(v_user,0,-p_amount::integer);end if;
 insert into public.tb_guild_contributions(guild_id,user_id,currency,amount) values(v_guild,v_user,p_currency,p_amount);
 insert into public.tb_guild_treasuries(guild_id) values(v_guild) on conflict do nothing;
 if p_currency='silver' then
  update public.tb_guild_treasuries set silver=silver+p_amount,updated_at=now() where guild_id=v_guild;
  insert into public.tb_guild_daily_bonuses(guild_id,day,exp_bonus_percent) values(v_guild,v_today,2)
  on conflict(guild_id,day) do update set exp_bonus_percent=tb_guild_daily_bonuses.exp_bonus_percent+2;
 else
  update public.tb_guild_treasuries set diamonds=diamonds+p_amount,updated_at=now() where guild_id=v_guild;
  insert into public.tb_guild_daily_bonuses(guild_id,day,drop_bonus_percent) values(v_guild,v_today,5)
  on conflict(guild_id,day) do update set drop_bonus_percent=tb_guild_daily_bonuses.drop_bonus_percent+5;
 end if;
 return jsonb_build_object('ok',true,'currency',p_currency,'amount',p_amount,'daily_count',v_count+1);
end $function$;
create or replace function public.tb_hero_guild_deposit(p_character_id text, p_currency text, p_amount bigint) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.player_saves where user_id=auth.uid() for update;
 if p_character_id is distinct from (public.tb_current_guild_hero()->>'id') then raise exception 'GUILD_HERO_SYNC'; end if;
 return public.tb_guild_deposit(p_currency,p_amount);
end $$;
revoke all on function public.tb_hero_guild_deposit(p_character_id text, p_currency text, p_amount bigint) from public, anon;
grant execute on function public.tb_hero_guild_deposit(p_character_id text, p_currency text, p_amount bigint) to authenticated;
CREATE OR REPLACE FUNCTION public.tb_guild_send_message(p_body text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_user uuid:=auth.uid();v_guild uuid;v_nick text;v_id bigint;
begin
 select guild_id,nickname into v_guild,v_nick from public.tb_guild_members where user_id=v_user and character_id=(public.tb_current_guild_hero()->>'id') and left_at is null;
 if v_guild is null then raise exception 'NOT_IN_GUILD';end if;
 perform pg_advisory_xact_lock(hashtextextended(v_user::text||':guild-chat',32));
 if char_length(trim(p_body)) not between 1 and 500 then raise exception 'MESSAGE_LENGTH';end if;
 if exists(select 1 from public.tb_guild_messages where guild_id=v_guild and user_id=v_user and created_at>now()-interval '5 seconds') then raise exception 'CHAT_COOLDOWN';end if;
 insert into public.tb_guild_messages(guild_id,user_id,nickname,body) values(v_guild,v_user,v_nick,trim(p_body)) returning id into v_id;
 return jsonb_build_object('id',v_id);
end $function$;
create or replace function public.tb_hero_guild_send_message(p_character_id text, p_body text) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.player_saves where user_id=auth.uid() for update;
 if p_character_id is distinct from (public.tb_current_guild_hero()->>'id') then raise exception 'GUILD_HERO_SYNC'; end if;
 return public.tb_guild_send_message(p_body);
end $$;
revoke all on function public.tb_hero_guild_send_message(p_character_id text, p_body text) from public, anon;
grant execute on function public.tb_hero_guild_send_message(p_character_id text, p_body text) to authenticated;
CREATE OR REPLACE FUNCTION public.tb_guild_begin_raid()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_user uuid:=auth.uid();v_guild uuid;v_week date;v_boss public.tb_guild_boss_weeks%rowtype;v_last timestamptz;v_attempt uuid;
begin
 if v_user is null then raise exception 'AUTH_REQUIRED';end if;
 select guild_id into v_guild from public.tb_guild_members where user_id=v_user and character_id=(public.tb_current_guild_hero()->>'id') and left_at is null;
 if v_guild is null then raise exception 'NOT_IN_GUILD';end if;
 perform pg_advisory_xact_lock(hashtextextended(v_user::text,17));
 v_week:=public.tb_guild_ensure_week(v_guild);
 select * into v_boss from public.tb_guild_boss_weeks where guild_id=v_guild and week_start=v_week for update;
 if v_boss.rewards_distributed then raise exception 'RAID_WEEK_CLOSED';end if;
 if v_boss.killed or v_boss.hp<=0 then raise exception 'BOSS_DEFEATED';end if;
 select max(started_at) into v_last from public.tb_guild_boss_attempts where guild_id=v_guild and user_id=v_user;
 if v_last is not null and v_last>now()-interval '60 minutes' then raise exception 'RAID_COOLDOWN';end if;
 update public.tb_guild_boss_attempts set status='abandoned',finished_at=now() where guild_id=v_guild and user_id=v_user and status='active';
 insert into public.tb_guild_boss_attempts(guild_id,week_start,user_id,character_id) values(v_guild,v_week,v_user,(public.tb_current_guild_hero()->>'id')) returning id into v_attempt;
 return jsonb_build_object('attempt_id',v_attempt,'guild_id',v_guild,'week_start',v_week,'boss_name',v_boss.boss_name,'boss_hp',v_boss.hp,'boss_max_hp',v_boss.max_hp,'cooldown_seconds',3600);
end $function$;
create or replace function public.tb_hero_guild_begin_raid(p_character_id text) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.player_saves where user_id=auth.uid() for update;
 if p_character_id is distinct from (public.tb_current_guild_hero()->>'id') then raise exception 'GUILD_HERO_SYNC'; end if;
 return public.tb_guild_begin_raid();
end $$;
revoke all on function public.tb_hero_guild_begin_raid(p_character_id text) from public, anon;
grant execute on function public.tb_hero_guild_begin_raid(p_character_id text) to authenticated;
CREATE OR REPLACE FUNCTION public.tb_guild_finish_raid(p_attempt_id uuid, p_damage bigint, p_card_ids jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare
 v_user uuid:=auth.uid();v_attempt public.tb_guild_boss_attempts%rowtype;v_boss public.tb_guild_boss_weeks%rowtype;
 v_new_hp bigint;v_cap bigint;v_leader uuid;
begin
 if v_user is null then raise exception 'AUTH_REQUIRED';end if;
 if coalesce(jsonb_typeof(p_card_ids),'')<>'array' or jsonb_array_length(p_card_ids)<>3 then raise exception 'EXACTLY_THREE_CARDS_REQUIRED';end if;
 if p_damage is null or p_damage<0 then raise exception 'INVALID_DAMAGE';end if;
 select * into v_attempt from public.tb_guild_boss_attempts where id=p_attempt_id and user_id=v_user and character_id=(public.tb_current_guild_hero()->>'id') and status='active' for update;
 if not found then raise exception 'RAID_ATTEMPT_NOT_FOUND';end if;
 if v_attempt.started_at<now()-interval '2 hours' then
  update public.tb_guild_boss_attempts set status='abandoned',finished_at=now() where id=p_attempt_id;
  raise exception 'RAID_ATTEMPT_EXPIRED';
 end if;
 select * into v_boss from public.tb_guild_boss_weeks where guild_id=v_attempt.guild_id and week_start=v_attempt.week_start for update;
 if v_boss.rewards_distributed then raise exception 'RAID_WEEK_CLOSED';end if;
 if v_boss.killed or v_boss.hp<=0 then raise exception 'BOSS_DEFEATED';end if;
 select greatest(10000,least(100000000,coalesce(l.battle_power,0)::bigint*30+coalesce(l.max_stage,0)::bigint*100000+100000))
 into v_cap from public.tb_guild_members m left join public.leaderboard l on l.user_id=m.user_id
 where m.guild_id=v_attempt.guild_id and m.user_id=v_user and m.character_id=(public.tb_current_guild_hero()->>'id') and m.left_at is null;
 if v_cap is null then raise exception 'NOT_IN_GUILD';end if;
 p_damage:=least(p_damage,v_cap,v_boss.hp);
 v_new_hp:=greatest(0,v_boss.hp-p_damage);
 update public.tb_guild_boss_attempts set damage=p_damage,card_ids=p_card_ids,status='finished',finished_at=now() where id=p_attempt_id;
 update public.tb_guild_boss_weeks set hp=v_new_hp,killed=(v_new_hp=0),last_hit_user_id=case when v_new_hp=0 then v_user else last_hit_user_id end where guild_id=v_attempt.guild_id and week_start=v_attempt.week_start;
 if v_new_hp=0 then select leader_user_id into v_leader from public.tb_guilds where id=v_attempt.guild_id;perform public.tb_guild_distribute_kill_rewards(v_attempt.guild_id,v_attempt.week_start,v_leader,v_user);end if;
 return jsonb_build_object('ok',true,'damage',p_damage,'boss_hp',v_new_hp,'boss_max_hp',v_boss.max_hp,'killed',(v_new_hp=0),'guild_id',v_attempt.guild_id,'week_start',v_attempt.week_start);
end $function$;
create or replace function public.tb_hero_guild_finish_raid(p_character_id text, p_attempt_id uuid, p_damage bigint, p_card_ids jsonb) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.player_saves where user_id=auth.uid() for update;
 if p_character_id is distinct from (public.tb_current_guild_hero()->>'id') then raise exception 'GUILD_HERO_SYNC'; end if;
 return public.tb_guild_finish_raid(p_attempt_id,p_damage,p_card_ids);
end $$;
revoke all on function public.tb_hero_guild_finish_raid(p_character_id text, p_attempt_id uuid, p_damage bigint, p_card_ids jsonb) from public, anon;
grant execute on function public.tb_hero_guild_finish_raid(p_character_id text, p_attempt_id uuid, p_damage bigint, p_card_ids jsonb) to authenticated;
CREATE OR REPLACE FUNCTION public.tb_guild_class_task_status(p_expected_user uuid, p_expected_guild uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare uid uuid:=auth.uid(); m public.tb_guild_members%rowtype; wk date; task public.tb_guild_class_tasks%rowtype; grouped jsonb; hero record; progress integer:=0; active_match boolean:=false; mine jsonb:=null;
begin
 if uid is null or uid is distinct from p_expected_user then raise exception 'AUTH_REQUIRED' using errcode='28000'; end if;
 select * into m from public.tb_guild_members where user_id=uid and character_id=(public.tb_current_guild_hero()->>'id') and guild_id=p_expected_guild and left_at is null for share;
 if not found then raise exception 'NOT_IN_GUILD' using errcode='42501'; end if;
 wk:=date_trunc('week',(clock_timestamp() at time zone 'Europe/Berlin'))::date;
 select coalesce(jsonb_object_agg(x.class_id,x.n),'{}'::jsonb) into grouped from (select t.class_id,count(*) n from public.tb_guild_class_tasks t where t.guild_id=m.guild_id and t.week_start=wk and t.completed_at is not null group by t.class_id)x;
 select * into task from public.tb_guild_class_tasks t where t.week_start=wk and t.user_id=uid;
 if found then
  if task.guild_id<>m.guild_id or task.membership_id<>m.id then mine:=jsonb_build_object('locked',true);
  else
   if task.completed_at is not null then progress:=task.target;active_match:=true;
   else
    begin
     select * into hero from public.tb_guild_class_task_hero(uid);
     active_match:=hero.hero_id=task.hero_id and hero.class_id=task.class_id and hero.metric>=task.baseline;
     if active_match then progress:=least(task.target,hero.metric-task.baseline);end if;
    exception when sqlstate '22023' then active_match:=false;progress:=0;end;
   end if;
   mine:=jsonb_build_object('locked',false,'class_id',task.class_id,'progress',progress,'target',task.target,'completed',task.completed_at is not null,'active_match',active_match);
  end if;
 end if;
 return jsonb_build_object('week_start',wk,'classes',grouped,'mine',mine,'verification','cloud_snapshot_not_anticheat');
end $function$;
create or replace function public.tb_hero_guild_class_task_status(p_character_id text, p_expected_user uuid, p_expected_guild uuid) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.player_saves where user_id=auth.uid() for update;
 if p_character_id is distinct from (public.tb_current_guild_hero()->>'id') then raise exception 'GUILD_HERO_SYNC'; end if;
 return public.tb_guild_class_task_status(p_expected_user,p_expected_guild);
end $$;
revoke all on function public.tb_hero_guild_class_task_status(p_character_id text, p_expected_user uuid, p_expected_guild uuid) from public, anon;
grant execute on function public.tb_hero_guild_class_task_status(p_character_id text, p_expected_user uuid, p_expected_guild uuid) to authenticated;
CREATE OR REPLACE FUNCTION public.tb_guild_class_task_action(p_expected_user uuid, p_expected_guild uuid, p_expected_joined_at timestamp with time zone, p_expected_week date, p_expected_hero text, p_action text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare uid uuid:=auth.uid(); m public.tb_guild_members%rowtype; wk date; task public.tb_guild_class_tasks%rowtype; hero record; goal integer;
begin
 if uid is null or uid is distinct from p_expected_user then raise exception 'AUTH_REQUIRED' using errcode='28000'; end if;
 if p_action is null or p_action not in ('enroll','claim') or p_expected_hero is null or char_length(p_expected_hero) not between 1 and 128 then raise exception 'INVALID_ACTION' using errcode='22023'; end if;
 -- Serialize enrollment/claim per account, including simultaneous guild changes.
 perform pg_advisory_xact_lock(hashtextextended(uid::text,560000));
 select * into m from public.tb_guild_members where user_id=uid and character_id=(public.tb_current_guild_hero()->>'id') and guild_id=p_expected_guild and joined_at=p_expected_joined_at and left_at is null for share;
 if not found then raise exception 'NOT_IN_GUILD' using errcode='42501'; end if;
 wk:=date_trunc('week',(clock_timestamp() at time zone 'Europe/Berlin'))::date;
 if wk is distinct from p_expected_week then raise exception 'TASK_WEEK_CHANGED' using errcode='22023';end if;
 select * into task from public.tb_guild_class_tasks t where t.week_start=wk and t.user_id=uid for update;
 if found then
  if task.guild_id<>m.guild_id or task.membership_id<>m.id then raise exception 'TASK_ALREADY_ASSIGNED' using errcode='22023'; end if;
  if task.hero_id<>p_expected_hero then raise exception 'TASK_HERO_MISMATCH' using errcode='22023'; end if;
  if p_action='enroll' or task.completed_at is not null then return public.tb_guild_class_task_status(uid,m.guild_id);end if;
 elsif p_action='claim' then raise exception 'TASK_NOT_ENROLLED' using errcode='22023';
 end if;
 select * into hero from public.tb_guild_class_task_hero(uid);
 if wk is distinct from date_trunc('week',(clock_timestamp() at time zone 'Europe/Berlin'))::date then raise exception 'TASK_WEEK_CHANGED' using errcode='22023';end if;
 if hero.hero_id<>p_expected_hero then raise exception 'TASK_HERO_MISMATCH' using errcode='22023'; end if;
 if p_action='enroll' then
  goal:=case hero.class_id when 'assassin' then 12 when 'bishop' then 3 when 'dragonkin' then 1 when 'destroyer' then 2 when 'elemental' then 10 when 'duelist' then 3 when 'shaman' then 3 end;
  if hero.metric>1000000000-goal then raise exception 'INVALID_TASK_COUNTER' using errcode='22023'; end if;
  insert into public.tb_guild_class_tasks(week_start,user_id,guild_id,membership_id,hero_id,class_id,baseline,target,baseline_revision)
  values(wk,uid,m.guild_id,m.id,hero.hero_id,hero.class_id,hero.metric,goal,hero.revision);
 else
  if hero.class_id<>task.class_id or hero.metric<task.baseline then raise exception 'TASK_HERO_MISMATCH' using errcode='22023'; end if;
  if hero.revision<=task.baseline_revision or hero.metric-task.baseline<task.target then raise exception 'TASK_NOT_COMPLETE' using errcode='22023'; end if;
  update public.tb_guild_class_tasks set completed_at=clock_timestamp(),completed_revision=hero.revision where week_start=wk and user_id=uid and completed_at is null;
 end if;
 return public.tb_guild_class_task_status(uid,m.guild_id);
end $function$;
create or replace function public.tb_hero_guild_class_task_action(p_character_id text, p_expected_user uuid, p_expected_guild uuid, p_expected_joined_at timestamp with time zone, p_expected_week date, p_expected_hero text, p_action text) returns jsonb language plpgsql security definer set search_path='' as $$
begin
 perform 1 from public.player_saves where user_id=auth.uid() for update;
 if p_character_id is distinct from (public.tb_current_guild_hero()->>'id') then raise exception 'GUILD_HERO_SYNC'; end if;
 return public.tb_guild_class_task_action(p_expected_user,p_expected_guild,p_expected_joined_at,p_expected_week,p_expected_hero,p_action);
end $$;
revoke all on function public.tb_hero_guild_class_task_action(p_character_id text, p_expected_user uuid, p_expected_guild uuid, p_expected_joined_at timestamp with time zone, p_expected_week date, p_expected_hero text, p_action text) from public, anon;
grant execute on function public.tb_hero_guild_class_task_action(p_character_id text, p_expected_user uuid, p_expected_guild uuid, p_expected_joined_at timestamp with time zone, p_expected_week date, p_expected_hero text, p_action text) to authenticated;
CREATE OR REPLACE FUNCTION public.tb_guild_distribute_kill_rewards(p_guild uuid, p_week date, p_leader uuid, p_last_hit uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_rank record;v_pos integer;
begin
 perform public.tb_guild_award(p_guild,p_week,p_leader,'guild_boss_leader',100);
 perform public.tb_guild_award(p_guild,p_week,p_last_hit,'guild_boss_last_hit',500);
 v_pos:=0;
 for v_rank in
  select a.user_id,sum(a.damage)::bigint damage
  from public.tb_guild_boss_attempts a
  where a.guild_id=p_guild and a.week_start=p_week and a.status='finished'
  group by a.user_id order by sum(a.damage) desc,min(a.finished_at) asc
 loop
  v_pos:=v_pos+1;
  if v_pos<=5 then perform public.tb_guild_award(p_guild,p_week,v_rank.user_id,'guild_boss_top5',50);end if;
 end loop;
 for v_rank in
  select distinct m.user_id from public.tb_guild_members m
  where m.guild_id=p_guild and m.left_at is null
   and m.user_id is distinct from p_leader
   and m.user_id is distinct from p_last_hit
   and not exists(select 1 from public.tb_guild_reward_ledger l where l.guild_id=p_guild and l.week_start=p_week and l.user_id=m.user_id and l.reward_key='guild_boss_top5')
 loop
  perform public.tb_guild_award(p_guild,p_week,v_rank.user_id,'guild_boss_member',10);
 end loop;
 update public.tb_guild_boss_weeks set rewards_distributed=true,closed_at=now() where guild_id=p_guild and week_start=p_week;
end $function$;
