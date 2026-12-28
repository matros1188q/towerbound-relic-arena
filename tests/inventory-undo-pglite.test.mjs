import fs from 'node:fs';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';
const root=path.resolve(import.meta.dirname,'..');
const {PGlite}=await import(process.env.TB_PGLITE_MODULE?pathToFileURL(process.env.TB_PGLITE_MODULE).href:'@electric-sql/pglite');
const db=new PGlite();
const A='a0000000-0000-4000-8000-000000000001', B='a0000000-0000-4000-8000-000000000002';
let counter=100;
const req=()=>`a0000000-0000-4000-8000-${String(++counter).padStart(12,'0')}`;
const q=async(sql,params=[])=>db.query(sql,params);
const rpc=async(name,...args)=>(await q('select public.'+name+'('+args.map((_,i)=>'$'+(i+1)).join(',')+') as data',args)).rows[0].data;
const as=async(uid,role='authenticated')=>{await db.exec('reset role');await q("select set_config('request.jwt.claim.sub',$1,false)",[uid]);await db.exec('set role '+role);};
const admin=()=>db.exec('reset role');
const expect=async(fn,pattern)=>assert.rejects(fn,pattern);
const game=async(uid=A)=>{await admin();const r=(await q('select save_data,revision from public.player_saves where user_id=$1',[uid])).rows[0];return {state:JSON.parse(r.save_data.keys['tb-rpg-v2']),revision:Number(r.revision),payload:r.save_data};};
const item=(id,extra={})=>({id,type:'equipment',slot:'weapon',name:'Клинок',rarity:'Редкая',stats:{attack:12},refine:2,sockets:[{type:'weapon'}],...extra});
const get=(g,id)=>g.state.characters[0].bag.find(x=>x.id===id);
const cores=g=>g.state.characters[0].bag.filter(x=>x.type==='craft_material').reduce((n,x)=>n+x.quantity,0);
const write=async(g)=>{
 const p={...g.payload,keys:{...g.payload.keys,'tb-rpg-v2':JSON.stringify(g.state)}};
 await as(A);return q('select * from public.save_player_game($1,$2)',[p,g.revision]);
};
await db.waitReady;
try{
 await db.exec("create role anon nologin;create role authenticated nologin;create role service_role nologin;create schema auth;create table auth.users(id uuid primary key);create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;grant usage on schema auth to authenticated,anon;grant execute on function auth.uid() to authenticated,anon;");
 for(const file of ['202611090001_cloud_saves.sql','202611240004_durable_player_save_history.sql','202612060001_player_save_history_all_mutations.sql','20261228060349_save_conflict_http409_stop_transaction_retry.sql']) await db.exec(fs.readFileSync(path.join(root,'supabase/migrations',file),'utf8'));
 await db.exec(fs.readFileSync(path.join(root,'supabase/migrations','20261228130000_inventory_undo.sql'),'utf8'));
 await q('insert into auth.users values($1),($2)',[A,B]);
 const base={activeCharacterId:'hero-a',account:{diamonds:99,weekly:{week:'2026-12-28',progress:{items_salvaged:0},claimed:[]}},stash:[],characters:[
  {id:'hero-a',silver:111,stats:{items_salvaged:0},achievements:[],gear:[],bag:[item('gear-original'),item('protected',{locked:true}),item('reward',{bossLoot:true}),item('preset'),item('spend'),item('expired'),item('claimed'),{id:'cores-1',type:'craft_material',quantity:999}],equipmentPresets:[{id:'preset-a',slots:['preset']}],run:{stage:null}},
  {id:'hero-other',silver:33,bag:[],gear:[],stats:{},run:{stage:null}}]};
 await q('insert into public.player_saves(user_id,save_data,revision) values($1,$2,1),($3,$4,1)',[A,{keys:{'tb-rpg-v2':JSON.stringify(base),other:'unchanged'}},B,{keys:{'tb-rpg-v2':JSON.stringify({activeCharacterId:'hero-b',account:{},characters:[{id:'hero-b',silver:5,bag:[],gear:[],run:{stage:null}}],stash:[]})}}]);
 await as(A);
 await expect(()=>rpc('tb_inventory_salvage','hero-other','gear-original',1,req(),true),/CHARACTER_SCOPE/);
 await expect(()=>rpc('tb_inventory_salvage','hero-a','protected',1,req(),true),/ITEM_PROTECTED/);
 await expect(()=>rpc('tb_inventory_salvage','hero-a','reward',1,req(),true),/ITEM_PROTECTED/);
 await expect(()=>rpc('tb_inventory_salvage','hero-a','preset',1,req(),true),/ITEM_PROTECTED/);
 await expect(()=>rpc('tb_inventory_salvage','hero-a','gear-original',1,req(),false),/CONFIRM_REQUIRED/);
 const op=req();
 const r=await rpc('tb_inventory_salvage','hero-a','gear-original',1,op,true);
 assert.equal(r.quantity,3); assert.equal(Date.parse(r.expires_at)-Date.parse(r.created_at),600000);
 const retry=await rpc('tb_inventory_salvage','hero-a','gear-original',1,op,true);
 assert.equal(retry.receipt_id,r.receipt_id);assert.equal(retry.revision,r.revision);
 let g=await game();assert.equal(g.revision,2);assert.equal(get(g,'gear-original'),undefined);assert.equal(cores(g),1002);assert.ok(g.state.characters[0].bag.filter(x=>x.type==='craft_material').every(x=>x.quantity<=1000));assert.equal(g.payload.keys.other,'unchanged');assert.equal(g.state.characters[1].silver,33);
 await as(B);await expect(()=>rpc('tb_inventory_undo',r.receipt_id,'hero-b',1,req()),/RECEIPT_NOT_AVAILABLE/);
 await as(A);await expect(()=>rpc('tb_inventory_undo',r.receipt_id,'hero-a',1,req()),/SAVE_CONFLICT/);
 // Cannot resurrect a known disposed item even by submitting fresh revision.
 g.state.characters[0].bag.push(item('gear-original'));
 await expect(()=>write(g),/DISPOSED_ITEM_REAPPEARED/);
 await as(A);const uop=req();const u=await rpc('tb_inventory_undo',r.receipt_id,'hero-a',2,uop);
 assert.equal(u.status,'undone');
 const ur=await rpc('tb_inventory_undo',r.receipt_id,'hero-a',2,uop);assert.equal(ur.revision,u.revision);
 g=await game();assert.equal(g.revision,3);assert.deepEqual(get(g,'gear-original'),item('gear-original'));assert.equal(cores(g),999);assert.equal(g.state.characters[0].stats.items_salvaged,0);
 await as(A);await expect(()=>rpc('tb_inventory_undo',r.receipt_id,'hero-a',3,req()),/RECEIPT_NOT_AVAILABLE/);
 // Valid revision after resource spending, but refund must not restore item or mint cores.
 const s=await rpc('tb_inventory_salvage','hero-a','spend',3,req(),true);
 g=await game();g.state.characters[0].bag=g.state.characters[0].bag.filter(x=>x.type!=='craft_material');await write(g);
 g=await game();await as(A);await expect(()=>rpc('tb_inventory_undo',s.receipt_id,'hero-a',g.revision,req()),/REFUND_RESOURCES_UNAVAILABLE/);
 let e=await rpc('tb_inventory_salvage','hero-a','expired',g.revision,req(),true);
 await admin();await q("update private.tb_inventory_disposals set created_at=clock_timestamp()-interval '10 minutes' where id=$1",[e.receipt_id]);
 g=await game();await as(A);await expect(()=>rpc('tb_inventory_undo',e.receipt_id,'hero-a',g.revision,req()),/UNDO_EXPIRED/);
 // Claimed reward cannot be minted again by reversing its qualifying disposal.
 await as(A);const claim=await rpc('tb_inventory_salvage','hero-a','claimed',g.revision,req(),true);
 g=await game();g.state.characters[0].stats.items_salvaged=1;g.state.characters[0].achievements=['achievement_04'];await write(g);
 g=await game();await as(A);await expect(()=>rpc('tb_inventory_undo',claim.receipt_id,'hero-a',g.revision,req()),/REFUND_REWARD_CLAIMED/);
 await as(A);assert.ok((await rpc('tb_inventory_undo_receipts','hero-a')).enabled);
 await expect(()=>q('select * from private.tb_inventory_disposals'),/permission denied/);
 await as('', 'anon');await expect(()=>rpc('tb_inventory_undo_receipts','hero-a'),/permission denied/);
 console.log('PASS real PGlite: exact item, canonical CAS, protection, resource compensation, idempotency, privacy, 10-minute expiry, anti-resurrection');
}finally{await db.close();}
