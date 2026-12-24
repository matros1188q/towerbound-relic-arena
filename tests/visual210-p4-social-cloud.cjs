'use strict';
const assert=require('node:assert/strict');
const {runNative}=require('./visual210-p2-native.cjs');
function fakeCloud(){
 const uid='qa-community-user',gid='qa-guild',since='2026-01-01T00:00:00.123456Z',expiry=new Date(Date.now()+5*86400000).toISOString();
 const friends=[{user_id:'qa-friend-1',nickname:'Северный Страж',class:'bishop',battle_power:19230,max_stage:60,since},{user_id:'qa-friend-2',nickname:'Морозная Луна',class:'shaman',battle_power:12440,max_stage:42,since}];
 const ranking=[{user_id:'qa-friend-1',nickname:'Северный Страж',class:'bishop',battle_power:19230,max_stage:60},{user_id:'qa-friend-2',nickname:'Морозная Луна',class:'shaman',battle_power:12440,max_stage:42},{user_id:'qa-rank-3',nickname:'Багровый клинок',class:'duelist',battle_power:9850,max_stage:35},{user_id:uid,nickname:'Артур',class:'assassin',battle_power:8670,max_stage:25},{user_id:'qa-rank-5',nickname:'Следопыт Пепла',class:'assassin',battle_power:7210,max_stage:19}];
 const guild={member:true,guild:{id:gid,name:'Стражи Алого Дозора',tag:'TWR',is_leader:true,leader_user_id:uid},members:[{user_id:uid,nickname:'Артур',role:'leader',class_id:'assassin',level:55,online:true,joined_at:since},{user_id:friends[0].user_id,nickname:friends[0].nickname,role:'member',class_id:'bishop',level:34,online:true,joined_at:since},{user_id:friends[1].user_id,nickname:friends[1].nickname,role:'member',class_id:'shaman',level:29,online:false,joined_at:since}],treasury:{silver:24200,diamonds:25},daily_bonus:{exp_bonus_percent:4,drop_bonus_percent:5},contributions_today:{silver:2,diamonds:1},buffs:{attack:2,hp:1},boss:{boss_name:'Древний Пожиратель',hp:41800000,max_hp:50000000,killed:false},leaderboard:[{nickname:friends[0].nickname,damage:2800000},{nickname:'Артур',damage:1200000}],chat:[{id:1,nickname:'Северный Страж',created_at:since,body:'Собираемся на рейд вечером.'}]};
 const row={user_id:friends[0].user_id,class_id:'bishop',level:34,event_floor:56,outcome:'defeat',heroic:false,expires_at:expiry};
 const outgoing={user_id:friends[1].user_id,class_id:'assassin',level:55,event_floor:41,outcome:'defeat',heroic:false,expires_at:expiry};
 const now=Date.now(),season={seasonId:Math.floor(now/2592000000),startAt:now-5*86400000,endAt:now+25*86400000,verification:'cloud_snapshot_not_anticheat',rows:[{rank:1,nickname:'Северный Страж',class:'bishop',stage:60},{rank:2,nickname:'Артур',class:'assassin',stage:41,isMe:true}],mine:{rank:2,stage:41},awards:[{awardKey:"season_champion",seasonId:Math.floor(now/2592000000)-1,rank:1},{awardKey:"season_podium",seasonId:Math.floor(now/2592000000)-2,rank:3},{awardKey:"season_top10",seasonId:Math.floor(now/2592000000)-3,rank:7}],previous:{seasonId:Math.floor(now/2592000000)-1,rank:1,claimed:true,eligible:true}};
 const client={
  // Production online module registers this listener before exporting its API.
  auth:{onAuthStateChange(){return{data:{subscription:{unsubscribe(){}}}}},getSession:async()=>({data:{session:{user:{id:uid}}},error:null})},
  rpc:async(name,args)=>{
   window.__communityCalls.push({name,args});
   const data=({
    tb_friend_list:friends,tb_friend_requests_list:{incoming:[{id:'qa-req',user_id:'qa-rank-3',nickname:'Багровый клинок',class:'duelist',battle_power:9850,max_stage:35}],outgoing:[]},
    tb_friend_gift_inbox:[{sender_name:friends[0].nickname,item_name:'Лечебное зелье',quantity:1,created_at:since}],
    tb_friend_run_ghost_list:{incoming:[row],outgoing:[outgoing]},
    tb_guild_snapshot:guild,tb_guild_class_task_status:{week_start:'2026-12-21',classes:{assassin:0,bishop:2,shaman:1},mine:{class_id:'assassin',progress:7,target:12,completed:false,active_match:true,locked:false},verification:'cloud_snapshot_not_anticheat'},
    tb_season_rank_status:season
   })[name];
   return data===undefined?{data:null,error:{message:'Blocked synthetic RPC: '+name}}:{data,error:null};
  },
  from(name){
   const q={select(){return q},order(){return q},eq(){return q},limit(){return Promise.resolve({data:name==='leaderboard'?ranking:[],error:null})},upsert(){return Promise.resolve({data:null,error:null})}};return q;
  }
 };
 window.__communityCalls=[];window.TowerboundCloud={signedIn:true,savesReady:true,configured:true,client,session:{user:{id:uid}},revision:1,queueSave:()=>{},flushSave:async()=>true,syncNow:async()=>({revision:1}),refreshFromServer:async()=>{},loadGame:async()=>({revision:1}),status:()=>({kind:window.__p4CloudKind||"online",text:"QA локальная копия"})};
 localStorage.setItem('tb-cloud-user-id',uid);window.TowerboundCloudReady=Promise.resolve(window.TowerboundCloud);
}

module.exports={fakeCloud};
