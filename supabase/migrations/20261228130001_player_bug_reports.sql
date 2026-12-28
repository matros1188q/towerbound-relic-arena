-- User-submitted private reports. Only a deliberate authenticated RPC can write.
-- Images are bounded, re-encoded JPEGs reviewed by the reporting player.
create table if not exists public.tb_player_bug_reports_v1 (
 owner uuid not null references auth.users(id) on delete cascade,
 request_id uuid not null,
 created_at timestamptz not null default now(),
 description text not null check(length(description) between 1 and 600),
 diagnostic jsonb not null check(jsonb_typeof(diagnostic)='object' and octet_length(diagnostic::text)<=8192),
 screenshot_data text check(screenshot_data is null or octet_length(screenshot_data)<=240023),
 primary key(owner,request_id)
);
alter table public.tb_player_bug_reports_v1 enable row level security;
revoke all on public.tb_player_bug_reports_v1 from public,anon,authenticated;
grant select on public.tb_player_bug_reports_v1 to authenticated;
grant select,insert,update,delete on public.tb_player_bug_reports_v1 to service_role;
drop policy if exists tb_report_owner_select_v1 on public.tb_player_bug_reports_v1;
create policy tb_report_owner_select_v1 on public.tb_player_bug_reports_v1 for select to authenticated using (owner=auth.uid());
create index if not exists tb_player_bug_reports_owner_created_v1 on public.tb_player_bug_reports_v1(owner,created_at desc);

create or replace function public.tb_submit_bug_report_v1(p_request_id uuid,p_description text,p_diagnostic jsonb,p_screenshot text default null)
returns jsonb language plpgsql security definer set search_path='' as $$
declare
 caller uuid:=auth.uid();
 old public.tb_player_bug_reports_v1%rowtype;
 txt text;
 src jsonb:=p_diagnostic;
 clean jsonb;
 event_row jsonb;
 events jsonb:='[]'::jsonb;
 img bytea;
 created timestamptz;
 screens constant text[]:=array['map','battle','profile','characters','death','boot','unknown'];
 codes constant text[]:=array['BOOT_FAILED','LOCAL_READ_FAILED','LOCAL_WRITE_FAILED','CLOUD_LOAD_FAILED','CLOUD_SAVE_FAILED','CLOUD_BUSY','CLOUD_CONFLICT','UI_RENDER_FAILED','CARD_RECOVERY','ENEMY_RECOVERY','ENEMY_WATCHDOG','RESTORE_FAILED','GLOBAL_ERROR','GLOBAL_REJECTION','RECOVERY_BLOCKED','RECOVERY_RENDER_FAILED'];
 error_classes constant text[]:=array['Error','TypeError','SyntaxError','RangeError','ReferenceError','QuotaExceededError','SecurityError','AbortError','NetworkError','NotAllowedError','InvalidStateError','TimeoutError','Other'];
 cloud_codes constant text[]:=array['55P03','40001','PGRST002','PGRST003','23505','42501','57014','OTHER'];
begin
 if caller is null then raise exception 'AUTH_REQUIRED';end if;
 if p_request_id is null then raise exception 'INVALID_REQUEST';end if;
 -- Transaction lock prevents two tabs bypassing the hourly request cap.
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(caller::text,771909));
 select * into old from public.tb_player_bug_reports_v1 where owner=caller and request_id=p_request_id;
 if found then return jsonb_build_object('reportId',old.request_id,'createdAt',old.created_at);end if;
 if (select count(*) from public.tb_player_bug_reports_v1 where owner=caller and created_at>=now()-interval '1 hour')>=5 then raise exception 'TOO_MANY_REPORTS';end if;
 if (select count(*) from public.tb_player_bug_reports_v1 where owner=caller)>=1000 then raise exception 'TOO_MANY_REPORTS';end if;
 if octet_length(coalesce(p_description,''))>16000 then raise exception 'DESCRIPTION_TOO_LONG';end if;
 txt:=substring(coalesce(p_description,'') from 1 for 4000);
 -- A second layer of server redaction. URL paths/query, auth tokens, email,
 -- password-like fields and control codes are not retained from free text.
 txt:=regexp_replace(txt,'https?://[^[:space:]<>"'']+','[ссылка скрыта]','gi');
 txt:=regexp_replace(txt,'[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}','[адрес скрыт]','gi');
 txt:=regexp_replace(txt,'Bearer[[:space:]]+[^[:space:],;]+','[токен скрыт]','gi');
 txt:=regexp_replace(txt,'eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+','[токен скрыт]','g');
 txt:=regexp_replace(txt,'(password|passwd|passphrase|access[_ -]?token|refresh[_ -]?token|token|session([_ -]?id)?|api[_ -]?key|authorization|пароль|токен|сессия)[[:space:]]*[:=][[:space:]]*("[^"]*"|''[^'']*''|[^[:space:],;]+)','[секрет скрыт]','gi');
 txt:=trim(substring(regexp_replace(txt,'[[:cntrl:]]',' ','g') from 1 for 600));
 if txt='' then raise exception 'DESCRIPTION_REQUIRED';end if;
 if src is null or jsonb_typeof(src)<>'object' or octet_length(src::text)>8192 then raise exception 'INVALID_DIAGNOSTIC';end if;
 if jsonb_typeof(src->'events')='array' then
  for event_row in select value from jsonb_array_elements(src->'events') limit 16 loop
   if (event_row->>'code')=any(codes) then
    events:=events||jsonb_build_array(jsonb_build_object(
      'code',event_row->>'code',
      'count',case when event_row->>'count'~'^[0-9]{1,2}$' then greatest(1,(event_row->>'count')::int) else 1 end,
      'screen',case when (event_row->>'screen')=any(screens) then event_row->>'screen' else 'unknown' end,
      'errorClass',case when (event_row->>'errorClass')=any(error_classes) then event_row->>'errorClass' else 'Other' end,
      'cloudCode',case when (event_row->>'cloudCode')=any(cloud_codes) then event_row->>'cloudCode' else 'OTHER' end));
   end if;
  end loop;
 end if;
 clean:=jsonb_build_object(
  'schema',1,
  'release',case when src->>'release'~'^[0-9]{1,6}$' then (src->>'release')::int else 0 end,
  'screen',case when (src->>'screen')=any(screens) then src->>'screen' else 'unknown' end,
  'width',case when src->>'width'~'^[0-9]{1,5}$' then least(10000,(src->>'width')::int) else 0 end,
  'height',case when src->>'height'~'^[0-9]{1,5}$' then least(10000,(src->>'height')::int) else 0 end,
  'browser',case when src->>'browser'=any(array['Firefox','Edge','Chromium','Safari','Other']) then src->>'browser' else 'Other' end,
  'online',coalesce(src->'online'='true'::jsonb,false),'events',events);
 if p_screenshot is not null then
  if octet_length(p_screenshot)>240023 or p_screenshot !~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$' then raise exception 'INVALID_IMAGE';end if;
  begin img:=decode(substring(p_screenshot from 24),'base64');exception when others then raise exception 'INVALID_IMAGE';end;
  if octet_length(img)<4 or octet_length(img)>180000 or get_byte(img,0)<>255 or get_byte(img,1)<>216 or get_byte(img,2)<>255 or get_byte(img,octet_length(img)-2)<>255 or get_byte(img,octet_length(img)-1)<>217 then raise exception 'INVALID_IMAGE';end if;
 end if;
 insert into public.tb_player_bug_reports_v1(owner,request_id,description,diagnostic,screenshot_data)
 values(caller,p_request_id,txt,clean,p_screenshot) returning created_at into created;
 return jsonb_build_object('reportId',p_request_id,'createdAt',created);
end $$;
revoke all on function public.tb_submit_bug_report_v1(uuid,text,jsonb,text) from public,anon,authenticated;
grant execute on function public.tb_submit_bug_report_v1(uuid,text,jsonb,text) to authenticated;
