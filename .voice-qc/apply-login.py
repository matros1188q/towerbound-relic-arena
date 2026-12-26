"""Adds login voice hook to current pinned game files; no auth field values or saves."""
import sys
from pathlib import Path
w=Path(sys.argv[1])
p=w/'aaa-character-voice.js';s=p.read_text()
assert 'loginGreeting(event,scope)' not in s
s=s.replace("activeHero=()=>null}={}){","activeHero=()=>null,authState=()=>win.TowerboundCloud?.signedIn===true}={}){")
s=s.replace("let activation=false,lastInput=-Infinity,lastPlay=-Infinity,active=null;","let activation=false,lastInput=-Infinity,lastPlay=-Infinity,active=null,loginPlayed=false,loginEpoch=0;")
s=s.replace("function cleanup(a){if(active!==a)return;active=null;","function cleanup(a){if(active!==a)return;active=null;if(a.id==='lira:login-welcome'&&authState())lastPlay=-Infinity;")
s=s.replace("function sync(){\n  const a=active;if(!a)return;","function sync(){\n  if(loginPlayed&&authState()){loginPlayed=false;loginEpoch++;if(active?.id==='lira:login-welcome')lastPlay=-Infinity;}\n  const a=active;if(!a)return;")
s=s.replace("a={audio,scope,lang,started:now(),source:null,gain:null,tick:null};","a={id,audio,scope,lang,started:now(),source:null,gain:null,tick:null};")
needle=" const identity=(c,b)=>"
add=""" function loginGreeting(event,scope){
  // Explicit trusted interaction with the visible login gate only. No credential values.
  if(typeof scope!=='function'||authState()||loginPlayed||scope()!==true||!gesture(event))return false;
  const started=play('lira:login-welcome','login|'+loginEpoch,()=>!authState()&&scope()===true,{actorName:'Лира',needsGesture:true});
  if(started)loginPlayed=true;
  return started;
 }
"""
assert needle in s;s=s.replace(needle,add+needle)
s=s.replace("Object.freeze({gesture,battleStarted","Object.freeze({gesture,loginGreeting,battleStarted")
s=s.replace("Object.freeze({clipFor,volume,createPlayer,configure,battleStarted","Object.freeze({clipFor,volume,createPlayer,configure,loginGreeting:(...a)=>player?.loginGreeting(...a)||false,battleStarted")
assert 'activeHero=()=>null,authState=' in s and 'loginGreeting:(...a)' in s
p.write_text(s)
p=w/'rpg-rework-ui.js';data=p.read_bytes()
needle=b' try{window.TowerboundCharacterVoice?.configure({prefs:settings,activeHero:live,context:()=>audioContext});}catch(_){}\n'
assert data.count(needle)==1
addition=''' try{window.TowerboundCharacterVoice?.configure({prefs:settings,activeHero:live,context:()=>audioContext,authState:()=>!!window.TowerboundCloud?.signedIn});}catch(_){}
 function loginGreetingForField(event){
  const field=event.target?.closest?.(".tb-login-gate .tb-character-login #login,.tb-login-gate .tb-character-login #pass");
  if(!field||!root.contains(field)||event.isTrusted!==true)return;
  // Do not access field values, keys, or the authentication flow.
  try{window.TowerboundCharacterVoice?.loginGreeting(event,()=>!window.TowerboundCloud?.signedIn&&!!root.querySelector(".tb-login-gate .tb-character-login"));}catch(_){}
 }
 root.addEventListener("click",loginGreetingForField,{capture:true,passive:true});
 root.addEventListener("keydown",loginGreetingForField,{capture:true,passive:true});
'''
p.write_bytes(data.replace(needle,addition.encode()))
