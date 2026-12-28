-- #12: account-scoped certified marketplace. No deposits from browser save JSON.
create schema if not exists private;
-- Certified market has its own server-controlled ledger. No browser-side
-- balance, save string, or client item JSON enters it. The bridge to the actual
-- game economy is one-way redemption only. Weekly server replay certificates
-- authorize a capped grant; browser money, loot and power are never accepted.
create table if not exists private.tb_market_gate(singleton boolean primary key default true check(singleton),enabled boolean not null default false);
insert into private.tb_market_gate(singleton,enabled) values(true,true) on conflict do nothing;
create table if not exists private.tb_market_wallets(
 user_id uuid not null references auth.users(id) on delete cascade,character_id text not null check(length(character_id) between 1 and 160),
 silver bigint not null check(silver between 0 and 1000000000000),primary key(user_id,character_id));
create table if not exists private.tb_market_assets(
 id uuid primary key default gen_random_uuid(),user_id uuid not null references auth.users(id) on delete cascade,
 character_id text not null check(length(character_id) between 1 and 160),
 kind text not null check(kind in ('materials','equipment')),
 item jsonb not null check(jsonb_typeof(item)='object' and octet_length(item::text)<=65536),
 quantity integer not null check(quantity between 1 and 1000 and (kind<>'equipment' or quantity=1)),
 source_receipt text not null unique check(length(source_receipt) between 1 and 256),version bigint not null default 1 check(version>0),redeemed_at timestamptz,redeemed_character text,
 foreign key(user_id,character_id) references private.tb_market_wallets(user_id,character_id));
create table if not exists private.tb_market_listings(
 id uuid primary key default gen_random_uuid(),asset_id uuid not null references private.tb_market_assets(id) on delete cascade,
 seller_id uuid not null references auth.users(id) on delete cascade,seller_character text not null,
 price integer not null check(price between 1 and 1000000),status text not null default 'open' check(status in ('open','sold','cancelled','reversed')),
 asset_version bigint not null,created_at timestamptz not null default clock_timestamp(),closed_at timestamptz);
create unique index if not exists tb_market_asset_open_once on private.tb_market_listings(asset_id) where status='open';
create index if not exists tb_market_open_seller on private.tb_market_listings(seller_id,created_at desc) where status='open';
create table if not exists private.tb_market_transactions(
 id uuid primary key default gen_random_uuid(),listing_id uuid not null unique references private.tb_market_listings(id) on delete cascade,
 asset_id uuid not null references private.tb_market_assets(id) on delete cascade,seller_id uuid not null references auth.users(id) on delete cascade,
 seller_character text not null,buyer_id uuid not null references auth.users(id) on delete cascade,buyer_character text not null,
 price integer not null check(price between 1 and 1000000),fee integer not null check(fee>=0 and fee<price),
 sold_asset_version bigint not null,created_at timestamptz not null default clock_timestamp(),
 status text not null default 'sold' check(status in ('sold','reversed')),reversed_at timestamptz,check(seller_id<>buyer_id));
create table if not exists private.tb_market_weekly_claims(
 user_id uuid not null references auth.users(id) on delete cascade,week date not null,character_id text not null,
 claimed_at timestamptz not null default clock_timestamp(),primary key(user_id,week));
create table if not exists private.tb_market_requests(
 user_id uuid not null references auth.users(id) on delete cascade,request_id uuid not null,
 fingerprint jsonb not null,response jsonb not null,created_at timestamptz not null default clock_timestamp(),primary key(user_id,request_id));
create index if not exists tb_market_requests_recent on private.tb_market_requests(user_id,created_at desc);
create index if not exists tb_market_assets_owner_available on private.tb_market_assets(user_id) where redeemed_at is null;
alter table private.tb_market_gate enable row level security;
alter table private.tb_market_wallets enable row level security;
alter table private.tb_market_assets enable row level security;
alter table private.tb_market_listings enable row level security;
alter table private.tb_market_transactions enable row level security;
alter table private.tb_market_requests enable row level security;
alter table private.tb_market_weekly_claims enable row level security;
revoke all on private.tb_market_gate,private.tb_market_wallets,private.tb_market_assets,private.tb_market_listings,private.tb_market_transactions,private.tb_market_requests,private.tb_market_weekly_claims from public,anon,authenticated,service_role;
create or replace function private.tb_market_begin(u uuid,r uuid,f jsonb) returns jsonb language plpgsql set search_path=pg_catalog as $$
declare old private.tb_market_requests%rowtype;
begin
 if u is null then raise exception 'AUTH_REQUIRED' using errcode='28000';end if;
 if r is null then raise exception 'INVALID_REQUEST' using errcode='22023';end if;
 if not pg_try_advisory_xact_lock(hashtextextended(u::text,82174)) then raise exception 'MARKET_BUSY' using errcode='55P03';end if;
 select * into old from private.tb_market_requests where user_id=u and request_id=r;
 if found then
  if old.fingerprint is distinct from f then raise exception 'REQUEST_REUSED' using errcode='22023';end if;
  return old.response;
 end if;
 if not exists(select 1 from private.tb_market_gate where singleton and enabled) then raise exception 'MARKET_NOT_READY' using errcode='42501';end if;
 if (select count(*) from private.tb_market_requests where user_id=u and created_at>clock_timestamp()-interval '1 day')>=100 then raise exception 'MARKET_DAILY_LIMIT' using errcode='22023';end if;
 return null;
end;$$;
create or replace function private.tb_market_finish(u uuid,r uuid,f jsonb,v jsonb) returns jsonb language plpgsql set search_path=pg_catalog as $$
begin insert into private.tb_market_requests(user_id,request_id,fingerprint,response) values(u,r,f,v);return v;end;$$;

-- Check active hero identity only; no amount, power or ownership provenance is
-- inferred from the client-authored save.
create or replace function private.tb_market_hero(u uuid,cid text) returns jsonb
language plpgsql stable set search_path=pg_catalog as $$
declare g jsonb;h jsonb;n integer;
begin
 select (save_data#>>'{keys,tb-rpg-v2}')::jsonb into g from public.player_saves where user_id=u;
 if g->>'activeCharacterId' is distinct from cid or cid is null or length(cid) not between 1 and 160
    or jsonb_typeof(g->'characters') is distinct from 'array' then raise exception 'CHARACTER_SCOPE' using errcode='42501';end if;
 select count(*) into n from jsonb_array_elements(g->'characters') x where x->>'id'=cid;
 select x into h from jsonb_array_elements(g->'characters') x where x->>'id'=cid;
 if n<>1 or h->>'classId' not in ('assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman')
    or h->>'classId' is null then raise exception 'CHARACTER_SCOPE' using errcode='42501';end if;
 return h;
end;$$;

-- Server certificate: best_score is set only by tb_weekly_private.act after a
-- replayed win, and is retained across restarts. No user-provided score/trace.
create or replace function public.tb_player_market_claim(p_character_id text,p_request_id uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare u uuid:=auth.uid(); f jsonb:=jsonb_build_array('claim',p_character_id);v jsonb;w date;h jsonb; gear_id text:='market-'||gen_random_uuid()::text;cls text;
begin
 v:=private.tb_market_begin(u,p_request_id,f);if v is not null then return v;end if;
 h:=private.tb_market_hero(u,p_character_id);cls:=h->>'classId';w:=tb_weekly_private.week();
 if exists(select 1 from private.tb_market_weekly_claims where user_id=u and week=w) then
   raise exception 'MARKET_ALREADY_CLAIMED' using errcode='22023';end if;
 if not exists(select 1 from tb_weekly_private.attempts where user_id=u and week=w and ruleset=2 and best_score is not null and best_at is not null) then
   raise exception 'MARKET_WEEKLY_WIN_REQUIRED' using errcode='42501';end if;
 if (select count(*) from private.tb_market_assets where user_id=u and redeemed_at is null)>197 then raise exception 'MARKET_STOCK_LIMIT' using errcode='22023';end if;
 if tb_weekly_private.week() is distinct from w then raise exception 'MARKET_WEEK_CHANGED' using errcode='22023';end if;
 insert into private.tb_market_weekly_claims(user_id,week,character_id) values(u,w,p_character_id);
 insert into private.tb_market_wallets(user_id,character_id,silver) values(u,'@account',100)
 on conflict(user_id,character_id) do update set silver=private.tb_market_wallets.silver+100;
 insert into private.tb_market_assets(user_id,character_id,kind,item,quantity,source_receipt)
 select u,'@account','materials',jsonb_build_object('name','Ядро монстра','type','craft_material'),10,
   'weekly:'||u::text||':'||to_char(w,'YYYY-MM-DD')||':cores:'||i::text from generate_series(1,2) i;
 -- Existing ordinary level-one jewelry template (nativeJewelryStats).
 insert into private.tb_market_assets(user_id,character_id,kind,item,quantity,source_receipt)
 values(u,'@account','equipment',jsonb_build_object('id',gear_id,'type','equipment','name','Обычное · Кольцо',
   'rarity','Обычная','classId',cls,'branch',null,'branchId',null,'setId',cls||'.set.common','equipmentSet',true,
   'equipmentVersion',3,'itemLevel',1,'slot','ring','stats',jsonb_build_object('critDamage',0.025,'damageBonus',0.02),
   'refine',0,'sockets','[]'::jsonb,'socketsAvailable',0,'enchant',null,'bossLoot',false,'uniqueEffects',null),
   1,'weekly:'||u::text||':'||to_char(w,'YYYY-MM-DD')||':ring');
 return private.tb_market_finish(u,p_request_id,f,jsonb_build_object('status','claimed','silver',100,'cores',20,'ring',true,'week',w));
end;$$;

create or replace function public.tb_player_market_state() returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare u uuid:=auth.uid();
begin
 if u is null then raise exception 'AUTH_REQUIRED' using errcode='28000';end if;
 if not exists(select 1 from private.tb_market_gate where singleton and enabled) then
  return jsonb_build_object('enabled',false,'reason','MARKET_REQUIRES_AUTHORITATIVE_ECONOMY','listings','[]'::jsonb);
 end if;
 return jsonb_build_object('enabled',true,'server_time',clock_timestamp(),'week',tb_weekly_private.week(),
  'can_claim',exists(select 1 from tb_weekly_private.attempts where user_id=u and week=tb_weekly_private.week() and ruleset=2 and best_score is not null and best_at is not null) and not exists(select 1 from private.tb_market_weekly_claims where user_id=u and week=tb_weekly_private.week()),
  'claimed',exists(select 1 from private.tb_market_weekly_claims where user_id=u and week=tb_weekly_private.week()),
  'wallets',coalesce((select jsonb_agg(jsonb_build_object('character_id',character_id,'silver',silver)) from private.tb_market_wallets where user_id=u),'[]'::jsonb),
  'assets',coalesce((select jsonb_agg(jsonb_build_object('id',a.id,'character_id',a.character_id,'kind',a.kind,'quantity',a.quantity,'name',left(coalesce(a.item->>'name','Материалы'),100),'class_id',a.item->>'classId','escrow',exists(select 1 from private.tb_market_listings l where l.asset_id=a.id and l.status='open'))) from private.tb_market_assets a where a.user_id=u and a.redeemed_at is null),'[]'::jsonb),
  'listings',coalesce((select jsonb_agg(l) from (select jsonb_build_object('id',m.id,'price',m.price,'name',left(coalesce(a.item->>'name','Материалы'),100),'rarity',left(coalesce(a.item->>'rarity',''),30),'kind',a.kind,'class_id',a.item->>'classId','quantity',a.quantity,'mine',m.seller_id=u) l from private.tb_market_listings m join private.tb_market_assets a on a.id=m.asset_id where m.status='open' order by (m.seller_id=u) desc,m.created_at desc limit 100) v),'[]'::jsonb),
  'transactions',coalesce((select jsonb_agg(t) from (select jsonb_build_object('id',id,'price',price,'fee',fee,'status',status,'seller',seller_id=u,'item_name',(select left(a.item->>'name',100) from private.tb_market_assets a where a.id=asset_id),'expires_at',created_at+interval '10 minutes') t from private.tb_market_transactions where seller_id=u or buyer_id=u order by created_at desc limit 50) rows),'[]'::jsonb));
end;$$;

create or replace function public.tb_player_market_list(p_asset_id uuid,p_price integer,p_request_id uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare u uuid:=auth.uid(); f jsonb:=jsonb_build_array('list',p_asset_id,p_price); v jsonb; a private.tb_market_assets%rowtype;l uuid;
begin
 v:=private.tb_market_begin(u,p_request_id,f);if v is not null then return v;end if;
 if p_price is null or p_price not between 1 and 1000000 then raise exception 'INVALID_PRICE' using errcode='22023';end if;
 select * into a from private.tb_market_assets where id=p_asset_id and user_id=u and redeemed_at is null for update;
 if not found or exists(select 1 from private.tb_market_listings where asset_id=a.id and status='open') then raise exception 'ASSET_NOT_AVAILABLE' using errcode='42501';end if;
 if a.item->>'locked'='true' or a.item->>'soulbound'='true' or a.item->>'bound'='true' or a.item->>'tradeable'='false' or a.item->>'bossLoot'='true' or nullif(a.item->>'uniqueId','') is not null then raise exception 'ITEM_PROTECTED' using errcode='42501';end if;
 if (select count(*) from private.tb_market_listings where seller_id=u and status='open')>=20 then raise exception 'MARKET_LISTING_LIMIT' using errcode='22023';end if;
 insert into private.tb_market_listings(asset_id,seller_id,seller_character,price,asset_version) values(a.id,u,a.character_id,p_price,a.version) returning id into l;
 return private.tb_market_finish(u,p_request_id,f,jsonb_build_object('listing_id',l,'status','open','price',p_price));
end;$$;

create or replace function public.tb_player_market_cancel(p_listing_id uuid,p_request_id uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare u uuid:=auth.uid(); f jsonb:=jsonb_build_array('cancel',p_listing_id);v jsonb; a uuid;l private.tb_market_listings%rowtype;
begin
 v:=private.tb_market_begin(u,p_request_id,f);if v is not null then return v;end if;
 select asset_id into a from private.tb_market_listings where id=p_listing_id and seller_id=u;
 if not found then raise exception 'LISTING_NOT_AVAILABLE' using errcode='42501';end if;
 perform 1 from private.tb_market_assets where id=a for update;
 select * into l from private.tb_market_listings where id=p_listing_id and seller_id=u for update;
 if not found or l.status<>'open' then raise exception 'LISTING_NOT_AVAILABLE' using errcode='42501';end if;
 update private.tb_market_listings set status='cancelled',closed_at=clock_timestamp() where id=l.id;
 return private.tb_market_finish(u,p_request_id,f,jsonb_build_object('listing_id',l.id,'status','cancelled'));
end;$$;

create or replace function public.tb_player_market_buy(p_listing_id uuid,p_character_id text,p_request_id uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare u uuid:=auth.uid(); f jsonb:=jsonb_build_array('buy',p_listing_id,p_character_id);v jsonb;l private.tb_market_listings%rowtype;a private.tb_market_assets%rowtype;
 ai uuid;buyer_silver bigint;seller_silver bigint;tax integer;tid uuid;
begin
 v:=private.tb_market_begin(u,p_request_id,f);if v is not null then return v;end if;
 select asset_id into ai from private.tb_market_listings where id=p_listing_id;
 if not found then raise exception 'LISTING_NOT_AVAILABLE' using errcode='42501';end if;
 select * into a from private.tb_market_assets where id=ai for update;
 select * into l from private.tb_market_listings where id=p_listing_id for update;
 if not found or l.status<>'open' or a.user_id<>l.seller_id or a.character_id<>l.seller_character or a.version<>l.asset_version then raise exception 'LISTING_NOT_AVAILABLE' using errcode='42501';end if;
 if u=l.seller_id then raise exception 'SELF_PURCHASE' using errcode='42501';end if;
 perform private.tb_market_hero(u,p_character_id);
 if a.redeemed_at is not null then raise exception 'ASSET_NOT_AVAILABLE' using errcode='42501';end if;
 if (select count(*) from private.tb_market_assets where user_id=u and redeemed_at is null)>=200 then raise exception 'MARKET_STOCK_LIMIT' using errcode='22023';end if;
 perform 1 from private.tb_market_wallets where (user_id=u and character_id='@account') or (user_id=l.seller_id and character_id=l.seller_character) order by user_id,character_id for update;
 select silver into buyer_silver from private.tb_market_wallets where user_id=u and character_id='@account';
 select silver into seller_silver from private.tb_market_wallets where user_id=l.seller_id and character_id=l.seller_character;
 tax:=least(l.price-1,ceil(l.price::numeric*0.05)::integer);
 if buyer_silver is null or seller_silver is null or buyer_silver<l.price or seller_silver+l.price-tax>1000000000000 then raise exception 'MARKET_INSUFFICIENT_SILVER' using errcode='22023';end if;
 update private.tb_market_wallets set silver=silver-l.price where user_id=u and character_id='@account';
 update private.tb_market_wallets set silver=silver+l.price-tax where user_id=l.seller_id and character_id=l.seller_character;
 update private.tb_market_assets set user_id=u,character_id='@account',version=version+1 where id=a.id;
 update private.tb_market_listings set status='sold',closed_at=clock_timestamp() where id=l.id;
 insert into private.tb_market_transactions(listing_id,asset_id,seller_id,seller_character,buyer_id,buyer_character,price,fee,sold_asset_version)
 values(l.id,a.id,l.seller_id,l.seller_character,u,'@account',l.price,tax,a.version+1) returning id into tid;
 return private.tb_market_finish(u,p_request_id,f,jsonb_build_object('transaction_id',tid,'status','sold','price',l.price,'fee',tax));
end;$$;

-- Only if the exact certified asset remains in the buyer's inventory, has not
-- moved since purchase and is not in escrow. Reverse gross price and fee once.
-- Buyers must be informed of this 10 minute policy before bridge activation.
create or replace function public.tb_player_market_reverse(p_transaction_id uuid,p_request_id uuid) returns jsonb
language plpgsql security definer set search_path=pg_catalog as $$
declare u uuid:=auth.uid();f jsonb:=jsonb_build_array('reverse',p_transaction_id);v jsonb;
 t private.tb_market_transactions%rowtype;a private.tb_market_assets%rowtype;ai uuid;seller_silver bigint;buyer_silver bigint;
begin
 v:=private.tb_market_begin(u,p_request_id,f);if v is not null then return v;end if;
 select asset_id into ai from private.tb_market_transactions where id=p_transaction_id and seller_id=u;
 if not found then raise exception 'TRANSACTION_NOT_AVAILABLE' using errcode='42501';end if;
 select * into a from private.tb_market_assets where id=ai for update;
 select * into t from private.tb_market_transactions where id=p_transaction_id and seller_id=u for update;
 if not found or t.status<>'sold' then raise exception 'TRANSACTION_NOT_AVAILABLE' using errcode='42501';end if;
 if clock_timestamp()>=t.created_at+interval '10 minutes' then raise exception 'UNDO_EXPIRED' using errcode='22023';end if;
 if a.redeemed_at is not null or a.user_id<>t.buyer_id or a.character_id<>t.buyer_character or a.version<>t.sold_asset_version or exists(select 1 from private.tb_market_listings where asset_id=a.id and status='open') then raise exception 'REFUND_ASSET_UNAVAILABLE' using errcode='22023';end if;
 perform 1 from private.tb_market_wallets where (user_id=u and character_id=t.seller_character) or (user_id=t.buyer_id and character_id=t.buyer_character) order by user_id,character_id for update;
 select silver into seller_silver from private.tb_market_wallets where user_id=u and character_id=t.seller_character;
 select silver into buyer_silver from private.tb_market_wallets where user_id=t.buyer_id and character_id=t.buyer_character;
 if clock_timestamp()>=t.created_at+interval '10 minutes' then raise exception 'UNDO_EXPIRED' using errcode='22023';end if;
 if (select count(*) from private.tb_market_assets where user_id=u and redeemed_at is null)>=200 then raise exception 'MARKET_STOCK_LIMIT' using errcode='22023';end if;
 if seller_silver is null or buyer_silver is null or seller_silver<t.price-t.fee or buyer_silver+t.price>1000000000000 then raise exception 'REFUND_RESOURCES_UNAVAILABLE' using errcode='22023';end if;
 update private.tb_market_wallets set silver=silver-t.price+t.fee where user_id=u and character_id=t.seller_character;
 update private.tb_market_wallets set silver=silver+t.price where user_id=t.buyer_id and character_id=t.buyer_character;
 update private.tb_market_assets set user_id=u,character_id=t.seller_character,version=version+1 where id=a.id;
 update private.tb_market_transactions set status='reversed',reversed_at=clock_timestamp() where id=t.id;
 update private.tb_market_listings set status='reversed',closed_at=clock_timestamp() where id=t.listing_id;
 return private.tb_market_finish(u,p_request_id,f,jsonb_build_object('transaction_id',t.id,'status','reversed'));
end;$$;

-- One-way delivery. Same-account save owner + exact revision + account lock,
-- resource is consumed in certified ledger before canonical save is changed
-- within the same transaction. No import and no ordinary silver withdrawal.
create or replace function public.tb_player_market_redeem(p_asset_id uuid,p_character_id text,p_expected_revision bigint,p_request_id uuid)
returns jsonb language plpgsql security definer set search_path=pg_catalog as $$
declare u uuid:=auth.uid();f jsonb:=jsonb_build_array('redeem',p_asset_id,p_character_id,p_expected_revision);v jsonb;
 a private.tb_market_assets%rowtype;doc jsonb;game jsonb;hero jsonb;idx integer;bag jsonb;
begin
 v:=private.tb_market_begin(u,p_request_id,f);if v is not null then return v;end if;
 if not pg_try_advisory_xact_lock(hashtextextended(u::text,0)) then raise exception 'SAVE_BUSY' using errcode='55P03';end if;
 select * into a from private.tb_market_assets where id=p_asset_id and user_id=u and redeemed_at is null for update;
 if not found or exists(select 1 from private.tb_market_listings where asset_id=a.id and status='open') then raise exception 'ASSET_NOT_AVAILABLE' using errcode='42501';end if;
 select s.doc,s.game,s.hero,s.hero_idx into doc,game,hero,idx from private.tb_inv_scope(u,p_character_id,p_expected_revision) s;
 if a.kind='materials' and a.item->>'type'='craft_material' then
   bag:=private.tb_inv_cores(hero->'bag',a.quantity);
 elsif a.kind='equipment' and a.quantity=1 and a.item->>'type'='equipment' and a.item->>'classId'=hero->>'classId' and private.tb_inv_item_count(game,a.item->>'id')=0 then
   bag:=(hero->'bag')||jsonb_build_array(a.item);
 else raise exception 'MARKET_REDEEM_NOT_ELIGIBLE' using errcode='22023';end if;
 hero:=jsonb_set(hero,'{bag}',bag);game:=jsonb_set(game,array['characters',idx::text],hero);
 doc:=jsonb_set(doc,'{keys,tb-rpg-v2}',to_jsonb(game::text));
 if octet_length(doc::text)>3000000 then raise exception 'SAVE_TOO_LARGE' using errcode='22001';end if;
 update private.tb_market_assets set redeemed_at=clock_timestamp(),redeemed_character=p_character_id,version=version+1 where id=a.id;
 update public.player_saves set save_data=doc,revision=revision+1,updated_at=clock_timestamp() where user_id=u and revision=p_expected_revision;
 if not found then raise exception 'SAVE_CONFLICT' using errcode='PT409';end if;
 return private.tb_market_finish(u,p_request_id,f,jsonb_build_object('status','redeemed','asset_id',a.id,'quantity',a.quantity,'revision',p_expected_revision+1));
end;$$;

revoke all on function private.tb_market_begin(uuid,uuid,jsonb),private.tb_market_finish(uuid,uuid,jsonb,jsonb),private.tb_market_hero(uuid,text) from public,anon,authenticated,service_role;
revoke all on function public.tb_player_market_state(),public.tb_player_market_list(uuid,integer,uuid),public.tb_player_market_cancel(uuid,uuid),public.tb_player_market_buy(uuid,text,uuid),public.tb_player_market_reverse(uuid,uuid),public.tb_player_market_claim(text,uuid),public.tb_player_market_redeem(uuid,text,bigint,uuid) from public,anon;
grant execute on function public.tb_player_market_state(),public.tb_player_market_list(uuid,integer,uuid),public.tb_player_market_cancel(uuid,uuid),public.tb_player_market_buy(uuid,text,uuid),public.tb_player_market_reverse(uuid,uuid),public.tb_player_market_claim(text,uuid),public.tb_player_market_redeem(uuid,text,bigint,uuid) to authenticated;
