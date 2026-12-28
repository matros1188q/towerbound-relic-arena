-- #24: bounded same-account manual salvage and 10-minute undo.
-- No historical save is changed by migration; no cross-account transfers.
create schema if not exists private;

create table if not exists private.tb_inventory_disposals(
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 character_id text not null check(length(character_id) between 1 and 160),
 request_id uuid not null,
 item_id text not null check(length(item_id) between 1 and 160),
 item jsonb not null check(jsonb_typeof(item)='object' and octet_length(item::text)<=65536),
 quantity integer not null check(quantity between 1 and 50),
 week text not null,
 created_at timestamptz not null default clock_timestamp(),
 revision_applied bigint not null check(revision_applied>=2),
 status text not null default 'applied' check(status in ('applied','undone')),
 undo_request_id uuid,
 revision_undone bigint,
 undone_at timestamptz,
 unique(user_id,request_id), unique(user_id,undo_request_id)
);
create unique index if not exists tb_inventory_disposal_once_item on private.tb_inventory_disposals(user_id,item_id) where status='applied';
create index if not exists tb_inventory_disposal_recent on private.tb_inventory_disposals(user_id,character_id,created_at desc);
alter table private.tb_inventory_disposals enable row level security;
revoke all on private.tb_inventory_disposals from public,anon,authenticated,service_role;

create or replace function private.tb_inv_int(p_value jsonb,p_max bigint default 1000000000000) returns bigint
language plpgsql immutable set search_path=pg_catalog as $$
declare n numeric;
begin
 if p_value is null then return 0; end if;
 if jsonb_typeof(p_value)<>'number' then raise exception 'INVALID_ECONOMY_STATE' using errcode='22023';end if;
 n:=(p_value::text)::numeric;
 if n<0 or n>p_max or trunc(n)<>n then raise exception 'INVALID_ECONOMY_STATE' using errcode='22023';end if;
 return n::bigint;
end;$$;

-- Enumerate each accessible inventory location once. Optional legacy fields
-- may be absent, null or another JSON type; treat those as empty locations,
-- just as runtime normalization does. A checkpoint item is not available for
-- a second dissolution while its identity could be restored.
create or replace function private.tb_inv_items(p_game jsonb) returns table(item_id text)
language sql stable set search_path=pg_catalog as $$
 select all_items.item->>'id' from (
   select x.item from jsonb_array_elements(case when jsonb_typeof(p_game->'stash')='array' then p_game->'stash' else '[]'::jsonb end) x(item)
   union all
   select x.item from jsonb_array_elements(case when jsonb_typeof(p_game->'characters')='array' then p_game->'characters' else '[]'::jsonb end) h(hero)
   cross join lateral jsonb_array_elements(
     (case when jsonb_typeof(h.hero->'bag')='array' then h.hero->'bag' else '[]'::jsonb end)||
     (case when jsonb_typeof(h.hero->'gear')='array' then h.hero->'gear' else '[]'::jsonb end)||
     (case when jsonb_typeof(h.hero#>'{run,snapshot,gear}')='array' then h.hero#>'{run,snapshot,gear}' else '[]'::jsonb end)
   ) x(item)
 ) all_items where all_items.item->>'id' is not null
$$;
create or replace function private.tb_inv_item_count(p_game jsonb,p_item_id text) returns integer
language sql stable set search_path=pg_catalog as $$
 select count(*)::integer from private.tb_inv_items(p_game) i where i.item_id=p_item_id
$$;

-- Only accounts with actual server-recorded disposals are inspected; do not
-- parse/transform the inventory or historical saves of unrelated accounts.
-- Enumerate current item IDs once and probe the indexed active tombstones.
-- A stale archive must not reintroduce a disposed ID via an explicit save choice.
create or replace function private.tb_inv_disposed_save_guard() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
declare v_game jsonb;
begin
 if new.save_data is not distinct from old.save_data then return new; end if;
 if not exists(select 1 from private.tb_inventory_disposals d where d.user_id=new.user_id and d.status='applied') then return new; end if;
 v_game:=(new.save_data#>>'{keys,tb-rpg-v2}')::jsonb;
 if jsonb_typeof(v_game->'characters') is distinct from 'array' then raise exception 'INVALID_SAVE_PAYLOAD' using errcode='22023';end if;
 if exists(select 1 from private.tb_inv_items(v_game) i join private.tb_inventory_disposals d
            on d.user_id=new.user_id and d.status='applied' and d.item_id=i.item_id) then
   raise exception 'DISPOSED_ITEM_REAPPEARED' using errcode='PT409';
 end if;
 return new;
end;$$;
drop trigger if exists tb_inventory_disposed_save_guard on public.player_saves;
create trigger tb_inventory_disposed_save_guard before update of save_data on public.player_saves for each row execute function private.tb_inv_disposed_save_guard();

-- Same advisory lock as save_player_game and exact row CAS. The public RPCs
-- check idempotency before calling this guard so a lost response is retryable.
create or replace function private.tb_inv_scope(p_uid uuid,p_hero text,p_expected_revision bigint)
returns table(doc jsonb,game jsonb,hero jsonb,hero_idx integer) language plpgsql set search_path=pg_catalog as $$
declare v_revision bigint; v_n integer;
begin
 select ps.save_data,ps.revision into doc,v_revision from public.player_saves ps where ps.user_id=p_uid for update;
 if not found or p_expected_revision is null or p_expected_revision<>v_revision then raise exception 'SAVE_CONFLICT' using errcode='PT409';end if;
 game:=(doc#>>'{keys,tb-rpg-v2}')::jsonb;
 if jsonb_typeof(game->'characters') is distinct from 'array' or jsonb_typeof(game->'account') is distinct from 'object'
    or p_hero is null or p_hero is distinct from game->>'activeCharacterId' then raise exception 'CHARACTER_SCOPE' using errcode='42501';end if;
 select count(*),min((h.ordinality-1)::integer) into v_n,hero_idx
 from jsonb_array_elements(game->'characters') with ordinality h(value,ordinality) where h.value->>'id'=p_hero;
 if v_n<>1 then raise exception 'CHARACTER_SCOPE' using errcode='42501';end if;
 hero:=game->'characters'->hero_idx;
 if jsonb_typeof(hero->'bag') is distinct from 'array' or jsonb_typeof(hero->'gear') is distinct from 'array'
    or jsonb_typeof(hero->'stats') is distinct from 'object'
    or (hero#>'{run,stage}') is not null and (hero#>'{run,stage}')<>'null'::jsonb
    or hero#>>'{run,dailyChallengeActive}'='true' then raise exception 'INVENTORY_NOT_AVAILABLE' using errcode='22023';end if;
 return next;
end;$$;

-- Exact monster-core deltas; preserve stack metadata and order, never spend a
-- protected stack. Current runtime normalizes cores to a maximum of 1000.
create or replace function private.tb_inv_cores(p_bag jsonb,p_delta integer) returns jsonb
language plpgsql set search_path=pg_catalog as $$
declare v_bag jsonb:=p_bag; v_i integer; v_item jsonb; v_current integer; v_n integer; v_left integer:=abs(p_delta);
begin
 if p_delta=0 then return p_bag;end if;
 if jsonb_typeof(p_bag) is distinct from 'array' then raise exception 'INVALID_ECONOMY_STATE' using errcode='22023';end if;
 if p_delta>0 then
  for v_i in 0..jsonb_array_length(v_bag)-1 loop
   v_item:=v_bag->v_i;
   if v_item->>'type' is distinct from 'craft_material' or v_item->>'locked'='true' then continue;end if;
   v_current:=private.tb_inv_int(v_item->'quantity',1000);
   v_n:=least(1000-v_current,v_left);
   if v_n>0 then v_bag:=jsonb_set(v_bag,array[v_i::text,'quantity'],to_jsonb(v_current+v_n));v_left:=v_left-v_n;end if;
   exit when v_left=0;
  end loop;
  if v_left>0 then v_bag:=v_bag||jsonb_build_array(jsonb_build_object('id','undo-core-'||gen_random_uuid()::text,'type','craft_material','quantity',v_left));end if;
 else
  for v_i in reverse jsonb_array_length(v_bag)-1..0 loop
   v_item:=v_bag->v_i;
   if v_item->>'type' is distinct from 'craft_material' or v_item->>'locked'='true' then continue;end if;
   v_current:=private.tb_inv_int(v_item->'quantity',1000);
   v_n:=least(v_current,v_left);
   if v_n>0 then
    if v_current=v_n then v_bag:=v_bag-v_i;else v_bag:=jsonb_set(v_bag,array[v_i::text,'quantity'],to_jsonb(v_current-v_n));end if;
    v_left:=v_left-v_n;
   end if;
   exit when v_left=0;
  end loop;
  if v_left>0 then raise exception 'REFUND_RESOURCES_UNAVAILABLE' using errcode='22023';end if;
 end if;
 return v_bag;
end;$$;

create or replace function private.tb_inv_disposal_result(p_rec private.tb_inventory_disposals) returns jsonb
language sql stable set search_path=pg_catalog as $$
 select jsonb_build_object('receipt_id',p_rec.id,'item_name',left(coalesce(p_rec.item->>'name','Предмет'),100),
  'status',p_rec.status,'quantity',p_rec.quantity,'created_at',p_rec.created_at,'expires_at',p_rec.created_at+interval '10 minutes',
  'revision',coalesce(p_rec.revision_undone,p_rec.revision_applied))
$$;

create or replace function public.tb_inventory_salvage(p_character_id text,p_item_id text,p_expected_revision bigint,p_request_id uuid,p_confirmed boolean)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare u uuid:=auth.uid(); r private.tb_inventory_disposals%rowtype;
 doc jsonb; game jsonb; hero jsonb; idx integer; item jsonb; bag jsonb; w jsonb;
 amount integer; n bigint; week text:=to_char(date_trunc('week',clock_timestamp() at time zone 'UTC'),'YYYY-MM-DD');
begin
 if u is null then raise exception 'AUTH_REQUIRED' using errcode='28000';end if;
 if p_request_id is null or p_item_id is null or length(p_item_id) not between 1 and 160 then raise exception 'INVALID_REQUEST' using errcode='22023';end if;
 if not pg_try_advisory_xact_lock(hashtextextended(u::text,0)) then raise exception 'SAVE_BUSY' using errcode='55P03';end if;
 select * into r from private.tb_inventory_disposals d where d.user_id=u and d.request_id=p_request_id;
 if found then
  if r.character_id is distinct from p_character_id or r.item_id is distinct from p_item_id then raise exception 'REQUEST_REUSED' using errcode='22023';end if;
  return private.tb_inv_disposal_result(r);
 end if;
 select s.doc,s.game,s.hero,s.hero_idx into doc,game,hero,idx from private.tb_inv_scope(u,p_character_id,p_expected_revision) s;
 if private.tb_inv_item_count(game,p_item_id)<>1 then raise exception 'ITEM_NOT_AVAILABLE' using errcode='22023';end if;
 select x.value into item from jsonb_array_elements(hero->'bag') x(value) where x.value->>'id'=p_item_id;
 if item is null or item->>'type' is distinct from 'equipment' or jsonb_typeof(item->'stats') is distinct from 'object'
    or private.tb_inv_int(coalesce(item->'quantity','1'::jsonb),1000)<>1 then raise exception 'ITEM_NOT_AVAILABLE' using errcode='22023';end if;
 amount:=case item->>'rarity' when 'Обычная' then 1 when 'common' then 1 when 'Редкая' then 3 when 'rare' then 3 when 'Эпическая' then 10 when 'epic' then 10 when 'Легендарная' then 25 when 'legendary' then 25 when 'Богоподобная' then 50 when 'Godlike' then 50 else null end;
 if amount is null then raise exception 'ITEM_NOT_AVAILABLE' using errcode='22023';end if;
 if item->>'locked'='true' or item->>'bossLoot'='true' or item->>'soulbound'='true'
    or item->>'bound'='true' or item->>'tradeable'='false' or nullif(item->>'uniqueId','') is not null
    or (item->'uniqueEffects' is not null and item->'uniqueEffects'<>'null'::jsonb)
    or exists(select 1 from jsonb_array_elements(coalesce(hero->'equipmentPresets','[]'::jsonb)) p(value)
               cross join lateral jsonb_array_elements(coalesce(p.value->'slots','[]'::jsonb)) x(value)
               where x.value=to_jsonb(p_item_id)) then raise exception 'ITEM_PROTECTED' using errcode='42501';end if;
 if (amount>=10 or private.tb_inv_int(coalesce(item->'refine','0'::jsonb),100000)>0
    or jsonb_array_length(coalesce(item->'sockets','[]'::jsonb))>0
    or jsonb_array_length(coalesce(item->'installedGems','[]'::jsonb))>0
    or (item->'enchant' is not null and item->'enchant'<>'null'::jsonb))
    and p_confirmed is not true then raise exception 'CONFIRM_REQUIRED' using errcode='22023';end if;
 select coalesce(jsonb_agg(x.value order by x.ordinality) filter(where x.value->>'id' is distinct from p_item_id),'[]'::jsonb)
 into bag from jsonb_array_elements(hero->'bag') with ordinality x(value,ordinality);
 bag:=private.tb_inv_cores(bag,amount);
 n:=private.tb_inv_int(hero#>'{stats,items_salvaged}');
 hero:=jsonb_set(jsonb_set(hero,'{bag}',bag),'{stats,items_salvaged}',to_jsonb(n+1),true);
 w:=game#>'{account,weekly}';
 if w->>'week' is distinct from week then w:=jsonb_build_object('week',week,'progress','{}'::jsonb,'claimed','[]'::jsonb);end if;
 if jsonb_typeof(w->'progress') is distinct from 'object' or jsonb_typeof(w->'claimed') is distinct from 'array' then raise exception 'INVALID_ECONOMY_STATE' using errcode='22023';end if;
 n:=private.tb_inv_int(w#>'{progress,items_salvaged}');
 w:=jsonb_set(w,'{progress,items_salvaged}',to_jsonb(n+1),true);
 game:=jsonb_set(jsonb_set(game,array['characters',idx::text],hero),'{account,weekly}',w,true);
 doc:=jsonb_set(doc,'{keys,tb-rpg-v2}',to_jsonb(game::text));
 if octet_length(doc::text)>3000000 then raise exception 'SAVE_TOO_LARGE' using errcode='22001';end if;
 insert into private.tb_inventory_disposals(user_id,character_id,request_id,item_id,item,quantity,week,revision_applied)
 values(u,p_character_id,p_request_id,p_item_id,item,amount,week,p_expected_revision+1) returning * into r;
 update public.player_saves set save_data=doc,revision=revision+1,updated_at=clock_timestamp() where user_id=u and revision=p_expected_revision;
 if not found then raise exception 'SAVE_CONFLICT' using errcode='PT409';end if;
 return private.tb_inv_disposal_result(r);
end;$$;

create or replace function public.tb_inventory_undo(p_receipt_id uuid,p_character_id text,p_expected_revision bigint,p_request_id uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare u uuid:=auth.uid(); r private.tb_inventory_disposals%rowtype;
 doc jsonb;game jsonb;hero jsonb;idx integer;bag jsonb;w jsonb;
 n bigint; wn bigint; slug text;
begin
 if u is null then raise exception 'AUTH_REQUIRED' using errcode='28000';end if;
 if p_receipt_id is null or p_request_id is null then raise exception 'INVALID_REQUEST' using errcode='22023';end if;
 if not pg_try_advisory_xact_lock(hashtextextended(u::text,0)) then raise exception 'SAVE_BUSY' using errcode='55P03';end if;
 select * into r from private.tb_inventory_disposals d where d.user_id=u and d.id=p_receipt_id and d.character_id=p_character_id for update;
 if not found then raise exception 'RECEIPT_NOT_AVAILABLE' using errcode='42501';end if;
 if r.status='undone' and r.undo_request_id=p_request_id then return private.tb_inv_disposal_result(r);end if;
 if r.status<>'applied' then raise exception 'RECEIPT_NOT_AVAILABLE' using errcode='42501';end if;
 if clock_timestamp()>=r.created_at+interval '10 minutes' then raise exception 'UNDO_EXPIRED' using errcode='22023';end if;
 select s.doc,s.game,s.hero,s.hero_idx into doc,game,hero,idx from private.tb_inv_scope(u,p_character_id,p_expected_revision) s;
 if private.tb_inv_item_count(game,r.item_id)<>0 then raise exception 'ITEM_ALREADY_PRESENT' using errcode='22023';end if;
 -- Never undo an achievement/weekly threshold for which the associated reward
 -- has already been claimed. Other progress is decremented only by this action.
 n:=private.tb_inv_int(hero#>'{stats,items_salvaged}');
 if n<1 then raise exception 'REFUND_PROGRESS_CHANGED' using errcode='22023';end if;
 if coalesce(hero->'achievements','[]'::jsonb)?'achievement_04' and n-1<1 then raise exception 'REFUND_REWARD_CLAIMED' using errcode='22023';end if;
 w:=game#>'{account,weekly}';
 slug:=to_char(date_trunc('week',clock_timestamp() at time zone 'UTC'),'YYYY-MM-DD');
 if r.week is distinct from slug or w->>'week' is distinct from r.week or jsonb_typeof(w->'progress') is distinct from 'object' or jsonb_typeof(w->'claimed') is distinct from 'array' then
   raise exception 'REFUND_PROGRESS_CHANGED' using errcode='22023';
 end if;
 wn:=private.tb_inv_int(w#>'{progress,items_salvaged}');
 if wn<1 then raise exception 'REFUND_PROGRESS_CHANGED' using errcode='22023';end if;
 if w->'claimed'?'salvage' and wn-1<25 then raise exception 'REFUND_REWARD_CLAIMED' using errcode='22023';end if;
 bag:=private.tb_inv_cores(hero->'bag',-r.quantity)||jsonb_build_array(r.item);
 hero:=jsonb_set(jsonb_set(hero,'{bag}',bag),'{stats,items_salvaged}',to_jsonb(n-1));
 w:=jsonb_set(w,'{progress,items_salvaged}',to_jsonb(wn-1));
 game:=jsonb_set(jsonb_set(game,array['characters',idx::text],hero),'{account,weekly}',w);
 doc:=jsonb_set(doc,'{keys,tb-rpg-v2}',to_jsonb(game::text));
 if octet_length(doc::text)>3000000 then raise exception 'SAVE_TOO_LARGE' using errcode='22001';end if;
 -- The tombstone guard sees the consumed receipt and accepts this one exact
 -- server-driven restoration. Any failure rolls receipt and save back together.
 update private.tb_inventory_disposals set status='undone',undo_request_id=p_request_id,revision_undone=p_expected_revision+1,undone_at=clock_timestamp() where id=r.id returning * into r;
 update public.player_saves set save_data=doc,revision=revision+1,updated_at=clock_timestamp() where user_id=u and revision=p_expected_revision;
 if not found then raise exception 'SAVE_CONFLICT' using errcode='PT409';end if;
 return private.tb_inv_disposal_result(r);
end;$$;

create or replace function public.tb_inventory_undo_receipts(p_character_id text) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare u uuid:=auth.uid(); game jsonb;
begin
 if u is null then raise exception 'AUTH_REQUIRED' using errcode='28000';end if;
 select (ps.save_data#>>'{keys,tb-rpg-v2}')::jsonb into game from public.player_saves ps where ps.user_id=u;
 if p_character_id is null or game->>'activeCharacterId' is distinct from p_character_id then raise exception 'CHARACTER_SCOPE' using errcode='42501';end if;
 return jsonb_build_object('enabled',true,'server_time',clock_timestamp(),'rows',coalesce((
  select jsonb_agg(private.tb_inv_disposal_result(r) order by r.created_at desc) from
    (select * from private.tb_inventory_disposals where user_id=u and character_id=p_character_id and status='applied' and created_at+interval '10 minutes'>clock_timestamp() order by created_at desc limit 30) r
 ),'[]'::jsonb));
end;$$;

-- Only browser-callable RPCs; no access to the private receipt table.
revoke all on function private.tb_inv_int(jsonb,bigint),private.tb_inv_items(jsonb),private.tb_inv_item_count(jsonb,text),private.tb_inv_disposed_save_guard(),private.tb_inv_scope(uuid,text,bigint),private.tb_inv_cores(jsonb,integer),private.tb_inv_disposal_result(private.tb_inventory_disposals) from public,anon,authenticated,service_role;
revoke all on function public.tb_inventory_salvage(text,text,bigint,uuid,boolean),public.tb_inventory_undo(uuid,text,bigint,uuid),public.tb_inventory_undo_receipts(text) from public,anon;
grant execute on function public.tb_inventory_salvage(text,text,bigint,uuid,boolean),public.tb_inventory_undo(uuid,text,bigint,uuid),public.tb_inventory_undo_receipts(text) to authenticated;
