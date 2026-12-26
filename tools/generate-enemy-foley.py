#!/usr/bin/env python3
"""TowerBound original creature Foley, modal/acoustic synthesis. No samples or music."""
import numpy as np
from scipy import signal
from pathlib import Path
import base64, hashlib, json, math, wave
SR=24000
OUT=Path(__file__).parent
TAU=2*np.pi
FAMILIES={
 'humanoid': {'pitch':142,'form':[620,1400,2610],'voice':.68,'material':'cloth','design':'short gravelly breath, fabric and dull body impact'},
 'armored': {'pitch':105,'form':[480,1140,2380],'voice':.38,'material':'metal','design':'helmet-muffled grunt, armor ringing and collapsing metal plates'},
 'undead': {'pitch':91,'form':[520,2100,3710],'voice':.22,'material':'bone','design':'dry hollow rasp and bone clacks, scattering bones'},
 'spectral': {'pitch':230,'form':[980,2070,3600],'voice':.30,'material':'wind','design':'thin breath resonance, reverse air and spectral dissipation'},
 'beast': {'pitch':74,'form':[390,970,2050],'voice':1.0,'material':'earth','design':'rough animal growl, paw skids and heavy fall'},
 'chitin': {'pitch':242,'form':[1350,2900,4700],'voice':.48,'material':'shell','design':'insect stridulation, chitin clicks and shell fracture'},
 'stone': {'pitch':50,'form':[260,680,1410],'voice':.05,'material':'rock','design':'stone scrape, resonant impact and granular stone collapse'},
 'root': {'pitch':58,'form':[360,780,1800],'voice':.18,'material':'wood','design':'strained timber creak, root snapping and wood debris'},
 'mystic': {'pitch':155,'form':[750,1670,2750],'voice':.66,'material':'arcane','design':'sharp breath, cloth and dissipating inharmonic magic dust'},
 'serpent': {'pitch':92,'form':[690,2100,4000],'voice':.28,'material':'hiss','design':'serpentine hiss, scales and rattle with fading breath'},
 'avian': {'pitch':320,'form':[950,2300,4200],'voice':.82,'material':'feather','design':'avian croak, wing flap and feather rustle'},
 'aquatic': {'pitch':76,'form':[320,840,1640],'voice':.72,'material':'water','design':'submerged guttural bubbles, liquid slap and sinking exhale'},
 'infernal': {'pitch':64,'form':[430,1120,2680],'voice':.92,'material':'fire','design':'rough growl under sparks, ember hiss and crumbling ash'},
 'massive': {'pitch':48,'form':[280,650,1450],'voice':.80,'material':'earth','design':'large creature chest resonance, heavy ground impact'}
}
MOBS={
 'shadow-goblin':'humanoid','grave-archer':'undead','ash-imp':'infernal','ash-wolf':'beast','cursed-alchemist':'mystic','plague-witch':'mystic','swamp-reaper':'aquatic','spider-matron':'chitin','blind-monk':'humanoid','rune-golem':'stone','stone-minotaur':'stone','root-colossus':'root','abyss-knight':'armored','soul-harvester':'spectral','void-hunter':'spectral',
 'cursed-knight':'armored','phantom-duelist':'spectral','crimson-executioner':'armored','forest-horror':'root','bone-warden':'undead',
 **{'sentry-'+str(i):f for i,f in enumerate(['mystic','undead','avian','root','infernal','mystic','chitin','armored','aquatic','aquatic','aquatic','stone','armored','spectral','serpent','armored','spectral','undead','undead','humanoid'])}
}
# Every actual native and gate archetype has its own sound design. Additional
# temporary encounters only get a generic cue unless the runtime supplies an explicit known ID.
# name, family, seconds, vocal start/end multipliers, thematic foley sequence, descriptor
BOSSES={
 'abyss-queen':('Королева Бездны','spectral',1.14,1.35,.48,['hiss','arcane','wind'],'piercing spectral hiss rings out then folds into an abyssal breath'),
 'ash-patriarch':('Пепельный патриарх','infernal',1.17,.92,.57,['fire','rock','fire'],'ember rush and hoarse furnace breath over falling ash'),
 'bone-colossus':('Костяной колосс','undead',1.05,.60,.37,['bone','rock','bone'],'clattering skeletal ribs, giant jaw knock and bone mass settling'),
 'ice-abbot':('Ледяной аббат','mystic',1.10,.88,.57,['glass','wind','glass'],'frost fractures and cold exhalation'),
 'mirror-executioner':('Зеркальный палач','armored',1.13,.91,.68,['glass','metal','glass'],'shattering reflections around an armor-masked growl'),
 'root-titan':('Корневой титан','root',1.15,.62,.47,['wood','earth','wood'],'massive timber straining, root ripping and heavy earth tremor'),
 'soul-devourer':('Пожиратель душ','spectral',1.21,.66,.33,['wind','arcane','earth'],'vacuum pull, deep hollow wail and falling dust'),
 'void-hunter-boss':('Охотник Бездны','beast',1.04,1.22,.71,['wind','hiss','earth'],'quick stalking inhale, predatory bark and dissonant air tearing'),
 'crimson-regent':('Багровый регент','humanoid',1.08,.87,.62,['cloth','metal','arcane'],'regal restrained growl, crown scrape and blood-magic pressure'),
 'heart-of-tower':('Сердце Башни','massive',1.19,.43,.31,['heart','rock','heart'],'slow organic heartbeat rupture, masonry groan and deep chest pressure'),
 'warden-20':('Аурея Восковая','mystic',1.12,1.31,.76,['fire','bell','wind'],'candle flame gust, wax-like sizzle and resonant ritual exhale'),
 'warden-21':('Бурый звонарь','massive',1.23,.57,.45,['bell','metal','bell'],'two distinct funeral-bell strikes and low gravelly breath'),
 'warden-22':('Судья без лица','armored',1.07,.62,.46,['metal','chain','earth'],'chain lever, weighing-scale strike and helmet-muffled growl'),
 'warden-23':('Король терний','root',1.17,.78,.36,['wood','hiss','wood'],'thorn whip and splitting wood with a gnarled breath'),
 'warden-24':('Вулканар','infernal',1.22,.68,.39,['rock','fire','earth'],'caldera rumble erupting into a rough fire roar'),
 'warden-25':('Феникс Алара','avian',1.18,1.66,.86,['feather','fire','wind'],'fiery wing burst and high avian cry decaying into cinders'),
 'warden-26':('Бык Каторги','beast',1.24,.63,.40,['chain','earth','metal'],'dragged shackles, bovine-like snort and huge hoof landing'),
 'warden-27':('Аспид пепла','serpent',1.09,1.11,.75,['hiss','fire','shell'],'crackling serpent hiss and sharp scale rattle'),
 'warden-28':('Адмирал Нерей','armored',1.14,.80,.58,['water','chain','metal'],'water pours from a dragging ship chain before submerged growl'),
 'warden-29':('Отец глубин','aquatic',1.24,.48,.30,['water','heart','water'],'deep pressure bubble burst and rushing abyssal gurgle'),
 'warden-30':('Чёрная Жемчужина','mystic',1.08,1.08,.58,['water','glass','arcane'],'wet pearls scattering and brittle underwater magical breath'),
 'warden-31':('Водолаз Тартар','armored',1.18,.54,.36,['water','metal','chain'],'heavy pressurized helmet release and corroded metal clunk'),
 'warden-32':('Ковач небес','stone',1.15,.50,.40,['metal','metal','earth'],'staggered smith hammer strikes and furnace-stone resonance'),
 'warden-33':('Серафим часов','spectral',1.14,1.44,.55,['clock','bell','glass'],'irregular mechanical ticks, escapement jerk and spectral inhale'),
 'warden-34':('Иней Вечный','stone',1.20,.42,.29,['glass','ice','wind'],'crystalline slab cracking, cold wind and glacial rumble'),
 'warden-35':('Змей Грозовых Врат','serpent',1.19,.68,.50,['hiss','storm','earth'],'coiling hiss, sudden thunder crack and ground hiss'),
 'warden-36':('Мать затмения','spectral',1.22,1.08,.29,['wind','arcane','heart'],'air darkens, broad descending breath and deep pressure pulse'),
 'warden-37':('Древо плача','root',1.25,.78,.47,['wood','wind','wood'],'groaning deep roots and hollow wind through split timber'),
 'warden-38':('Князь Кровавой Клятвы','humanoid',1.11,.78,.53,['chain','metal','heart'],'chain oath with armored sword strike, restrained threatening growl'),
 'warden-39':('Оракул орбит','mystic',1.22,1.45,.57,['arcane','glass','wind'],'inharmonic orbiting resonances, crystal air and spectral breath')
}
BOSSES['generic']=('Неопознанный босс','massive',.97,.70,.47,['earth','wind','rock'],'unclassified massive entrance, not a fictional specific roster identity')
def clip(t,a=0,d=.1):
 return np.where(t>=0,np.minimum(np.maximum(t,0)/max(.001,a),1)*np.exp(-np.maximum(t,0)/d),0)
def smooth(t):
 x=np.clip(t,0,1);return x*x*(3-2*x)
def band(x,lo,hi):
 if hi>=SR/2-2: return signal.sosfilt(signal.butter(2,lo,'highpass',fs=SR,output='sos'),x)
 if lo<=1: return signal.sosfilt(signal.butter(2,hi,'lowpass',fs=SR,output='sos'),x)
 return signal.sosfilt(signal.butter(2,[lo,hi],'bandpass',fs=SR,output='sos'),x)
def rn(n,r):return r.normal(0,1,n)
def strike(t,f,d=.08,a=.002):
 return (np.sin(TAU*f*np.maximum(t,0))+.34*np.sin(TAU*2.39*f*np.maximum(t,0))+.17*np.sin(TAU*4.76*f*np.maximum(t,0)))*clip(t,a,d)
def mode(t,freqs,dec=.1,a=.002):
 return sum(np.sin(TAU*f*np.maximum(t,0)+.18*j)*clip(t,a,dec/(1+j*.35))/(1+j*.62) for j,f in enumerate(freqs))
def sweep(t,f0,f1,length):
 u=np.maximum(t,0); k=(f1-f0)/max(.01,length)
 return np.sin(TAU*(f0*u+.5*k*u*u))
def foley(kind,t,r,scale=1):
 n=len(t);noise=rn(n,r);low=band(noise,50,260);grit=band(noise,350,2400);air=band(noise,2600,9500)
 A=lambda a,d,dt=0:clip(t-dt,a,d)
 if kind=='cloth': return .48*grit*A(.016,.052)+.68*low*A(.003,.060)+.12*air*A(.004,.026,.008)
 if kind=='metal': return .53*mode(t,[420,1040,2180,4277],.115)+.34*grit*A(.0015,.028)+.53*low*A(.004,.045)+.21*mode(t-.057,[731,1907,3472],.067)
 if kind=='chain':
  arr=0
  for i in range(5):arr+=.26*mode(t-i*.026,[685+i*37,1750+i*71,3120+i*61],.044)+.09*air*A(.002,.021,i*.026)
  return arr+.25*low*A(.004,.088)
 if kind=='bone':return .52*mode(t,[342,789,1762,2845],.043)+.28*mode(t-.047,[731,1691,3273],.038)+.25*mode(t-.092,[411,1199,2597],.030)+grit*.38*A(.002,.024)
 if kind=='wind': return (.57*grit+.29*air+.23*low)*A(.055,.20)*(1+.15*np.sin(24*t))
 if kind=='earth': return .80*sweep(t,116,43,.13)*A(.007,.062)+.77*low*A(.005,.15)+.37*grit*A(.003,.035)
 if kind=='rock':
  arr=.76*sweep(t,87,31,.18)*A(.003,.108)+.85*low*A(.004,.095)+.47*grit*A(.005,.11)
  for i in range(4):arr+=.17*mode(t-(.035+.035*i),[310+i*83,882+i*117,1931+i*101],.038)
  return arr
 if kind=='wood':
  u=t-.012;v=sweep(u,155,57,.22)*clip(u,.018,.12)
  cracks=sum(.19*mode(t-(.012+i*.034),[397+i*43,1023+i*49,2210+i*75],.039) for i in range(4))
  return .47*v+.49*grit*A(.026,.11)+.53*low*A(.007,.069)+cracks
 if kind=='shell': return .64*mode(t,[875,2288,4487],.039)+.38*mode(t-.041,[1029,2698,4972],.037)+.19*mode(t-.081,[554,1510,4200],.042)+.33*air*A(.004,.062)
 if kind=='arcane':return .18*mode(t,[233,619,1123,2291,3290],.19,.024)+.34*band(noise,620,1700)*A(.042,.23)+.23*sweep(t,760,189,.28)*A(.050,.19)
 if kind in ('glass','ice'):
  f=1 if kind=='glass' else .72
  return .48*mode(t,[f*954,f*1831,f*3429,f*5217],.13)+.29*mode(t-.067,[f*1217,f*2399,f*4781],.083)+.35*air*A(.003,.069)+.19*grit*A(.006,.21)
 if kind=='hiss':return (.75*air+.47*band(noise,1000,4700))*A(.013,.18)*(1+.22*np.sin(TAU*31*t))
 if kind=='feather': return (.55*grit+.31*air+.25*low)*A(.015,.057)+(.31*grit+.41*low)*A(.023,.067,.067)
 if kind=='water':
  bubbles=sum(.22*sweep(t-i*.035,195+i*56,90+i*23,.035)*A(.006,.026,i*.035) for i in range(5))
  return .66*band(noise,150,920)*A(.012,.13)+.34*grit*A(.004,.077)+bubbles
 if kind=='fire':
  crackles=np.zeros(n)
  for j in range(6):
   d=.008+j*.025+r.uniform(-.005,.005);crackles+=.20*air*A(.002,.012,d)
  return .54*band(noise,55,460)*A(.021,.19)+.34*air*A(.007,.17)+crackles
 if kind=='bell':return .54*mode(t,[201,381,558,1061,2077],.25,.007)+.20*grit*A(.003,.058)
 if kind=='heart':return .75*sweep(t,82,42,.11)*A(.012,.058)+.44*sweep(t-.15,70,39,.11)*A(.009,.058,.15)+.32*low*A(.01,.17)
 if kind=='clock':return sum(.35*mode(t-d,[860,1873,3609],.03) for d in (0,.061,.17,.242))
 if kind=='storm':return .85*low*A(.006,.25)+.46*grit*A(.003,.11)+.18*air*A(.004,.043)+.45*sweep(t,97,30,.28)*A(.005,.16)
 raise ValueError(kind)
def vocal(t,r,f,start,end,length,rough=1):
 n=len(t);u=np.maximum(t,0);active=smooth(t/.025)*smooth((length-t)/.075)
 drift=1+(.08+.06*rough)*np.sin(TAU*(4+r.uniform(0,3))*u)+.038*np.sin(TAU*31*u)+.024*rn(n,r)
 # Glottal pulse train with irregular subharmonics and breath/noise; not speaking or singing.
 pitch=np.clip(f['pitch']*(start+(end-start)*np.clip(u/length,0,1))*drift,26,820)
 phase=np.cumsum(pitch)/SR
 pulse=np.exp(-((phase%1-.20)*7.5)**2)-.20
 sub=.22*np.sin(TAU*phase*.47)
 breath=rn(n,r)
 trem=1+.22*np.sin(TAU*(16+3*rough)*u)
 excitation=(pulse*.89+sub*.43+breath*(.33+.36*rough))*active*trem
 forms=f['form']
 filtered=0
 for i,freq in enumerate(forms):
  q=max(1.7,freq/(170+i*100));b,a=signal.iirpeak(min(freq,SR*.46),q,fs=SR)
  filtered+=signal.lfilter(b,a,excitation)*[1.0,.62,.25][i]
 if f['material']=='wind':filtered*=.45
 if f['material']=='hiss':filtered*=.52
 body=(.18*pulse+.12*sub)*active*(1 if rough>.7 else .6)
 return .68*filtered+body+.08*band(breath,1000,8500)*active
def stereo(v,secondary,t,peak,r):
 n=len(v);v=np.tanh(v*1.1);secondary=np.tanh(secondary*.24)
 l=v+secondary*.10;r2=v-secondary*.10
 for d,g1,g2 in ((.013,.079,.031),(.027,.032,.066),(.043,.024,.016)):
  delay=round(SR*d);l[delay:]+=v[:-delay]*g1;r2[delay:]+=v[:-delay]*g2
 fade=smooth(t/.003)*smooth((t[-1]-t)/.030)
 arr=np.stack([l*fade,r2*fade],axis=1);arr-=np.mean(arr,axis=0)*fade[:,None]
 arr*=peak/max(1e-10,np.max(np.abs(arr)))
 return arr
def cue(family,death,seed):
 f=FAMILIES[family];duration=(.58 if death else .28)+(.10 if family in ('stone','massive','root','aquatic') and death else 0)+(.045 if family in ('spectral','avian','serpent','infernal') else 0)
 n=round(SR*duration);t=np.arange(n)/SR;r=np.random.default_rng(seed)
 material=foley(f['material'],t,r);rough=1.0 if family in ('beast','infernal','massive','undead') else .61
 if death:
  vocal0=vocal(t-.025,r,f,1.04,.47,.36,rough)*f['voice']*.88;vocal0*=np.exp(-t*.8)
  body=foley('rock' if family=='stone' else 'wood' if family=='root' else 'water' if family=='aquatic' else 'earth' if family in ('massive','beast','armored') else f['material'],t-.23,r)
  v=.55*material+.8*vocal0+.72*body+.11*foley(f['material'],t-.36,r)
  # Spectral and arcane creatures dissipate; hard creatures truly collapse.
  if family in ('spectral','mystic'):v+=.34*foley('wind',t-.13,r)
  peak=.60
 else:
  vocal0=vocal(t-.019,r,f,1.15,.82,.18,rough)*f['voice']
  v=.69*material+vocal0+.22*foley('earth' if family in ('stone','root','massive') else 'cloth',t,r)
  peak=.49
 return stereo(v,material,t,peak,r),f['design']+(' / death' if death else ' / hurt'),duration,peak
def boss(id,cfg,seed):
 name,family,duration,start,end,seq,design=cfg;n=round(SR*duration);t=np.arange(n)/SR;r=np.random.default_rng(seed)
 f=FAMILIES[family];v=np.zeros(n);se=np.zeros(n)
 # Each entrance has individually tuned foley order and evolving resonances.
 # The roars are short nonverbal creatures, not actor voices; constructs are mostly mechanical.
 delays=[.008,.145+float(r.uniform(0,.040)),.47+float(r.uniform(0,.065))]
 for idx,(material,delay) in enumerate(zip(seq,delays)):
  m=foley(material,t-delay,r)
  v+=m*[.55,.60,.46][idx]
  se+=m*(1 if idx%2 else -1)
 voice_factor=max(.17,f['voice'])
 rough=1.0 if family in ('infernal','beast','massive','aquatic') else .58
 # Most material signature starts sooner; vocal is fore- and aft-contoured.
 span=.55+float(r.uniform(0,.13));at=.087+float(r.uniform(0,.06))
 scaled={**f,'pitch':f['pitch']*(1+r.uniform(-.07,.07)), 'form':[x*(1+r.uniform(-.052,.052)) for x in f['form']]}
 throat=vocal(t-at,r,scaled,start,end,span,rough)
 v+=.95*voice_factor*throat
 if family in ('beast','infernal','massive','avian','serpent','aquatic'):
  v+=.38*voice_factor*vocal(t-at-.23,r,scaled,start*.88,end*.72,.41,rough)
 if family in ('stone','undead','root','armored'):
  v+=.20*foley(f['material'],t-.60,r)
 v+=.16*foley('earth',t-.045,r)
 peak=.66
 return stereo(v,se,t,peak,r),name+': '+design,duration,peak
def code_asset(arr):
 y=arr.reshape(-1)
 z=np.sign(y)*np.log1p(np.abs(y)*255)/math.log(256)
 q=np.rint((z+1)*127.5).astype(np.uint8)
 dec=np.sign(q.astype(float)/127.5-1)*np.expm1(np.abs(q.astype(float)/127.5-1)*math.log(256))/255
 snr=10*np.log10(np.sum(y*y)/max(1e-12,np.sum((dec-y)**2)))
 enc=base64.b64encode(q.tobytes()).decode()
 return enc,dec.reshape(-1,2),snr
data={};meta={};audit={}
def add(id,arr,design,seconds,peak):
 enc,decoded,snr=code_asset(arr);assert len(decoded)==round(SR*seconds)
 p=float(np.max(np.abs(decoded)));rms=float(np.sqrt(np.mean(decoded**2)));assert .30<p<.80 and .015<rms<.40 and snr>29,(id,p,rms,snr)
 # Distinct PCM contents, normal headroom, smooth edges; no silent or clipped cues.
 assert not np.any(~np.isfinite(decoded));assert np.max(np.abs(decoded[:5]))<.004 and np.max(np.abs(decoded[-5:]))<.004
 assert hashlib.sha256(enc.encode()).hexdigest() not in [v['packed_sha256'] for v in audit.values()]
 data[id]=enc;meta[id]={'seconds':len(arr)/SR,'peak':peak,'design':design};audit[id]={'frames':len(arr),'peak':p,'rms':rms,'snr_db':float(snr),'packed_sha256':hashlib.sha256(enc.encode()).hexdigest()}
for i,f in enumerate(FAMILIES):
 for j,event in enumerate(('hurt','death')):
  add('enemy-'+event+'-'+f,*cue(f,event=='death',1169+i*231+j*111))
for i,(id,cfg) in enumerate(BOSSES.items()):add('boss-intro-'+id,*boss(id,cfg,21043+i*263))
# Small script chunks, each under 450KB, packed identical to existing game custom codec.
batches=[];chunk={};size=0
for k,v in data.items():
 if size+len(v)>400000 and chunk:batches.append(chunk);chunk={};size=0
 chunk[k]=v;size+=len(v)
if chunk:batches.append(chunk)
for i,chunk in enumerate(batches,1):
 path=OUT/f'enemy-extra-{i}.js'
 path.write_text('/* Original TowerBound creature Foley: deterministic source-filter and modal synthesis. */\n(function(w){"use strict";w.TowerboundGameplayPcm=Object.assign(w.TowerboundGameplayPcm||{},'+json.dumps(chunk,separators=(',',':'))+');w.TowerboundExtraSfx=Object.assign(w.TowerboundExtraSfx||{},'+json.dumps({k:meta[k] for k in chunk},separators=(',',':'),ensure_ascii=False)+');})(window);\n')
# Resolver is pure side-effect-free identity routing. No stage guessing or generic boss mistaken as a real archetype.
bossfamilies={id:cfg[1] for id,cfg in BOSSES.items()}
resolver='''/* Canonical enemy IDs from configs/balance/chapters.json, bosses.json and engine sentries/keepers. */
(function(w){"use strict";
const mobFamilies=Object.freeze(MOBS_JSON),bossFamilies=Object.freeze(BOSSES_JSON);
const roles={healer:"mystic",poison:"serpent",tank:"armored",normal:"humanoid",saboteur:"humanoid",boss:"massive"};
const norm=id=>typeof id==="string"?id.trim().toLowerCase().replace(/_/g,"-"):"";
const bossLike=e=>e?.type==="boss"||e?.role==="boss";
function bossIdentity(e,explicit){if(!bossLike(e))return null;for(const value of [e?.mobId,explicit,e?.bossId,e?.id]){const k=norm(value);if(Object.hasOwn(bossFamilies,k))return k;}return "generic";}
function family(e,explicit){if(!e)return null;if(bossLike(e))return bossFamilies[bossIdentity(e,explicit)]||"massive";const id=norm(e.mobId||e.id);return mobFamilies[id]||roles[e.role]||"humanoid";}
function cue(event,e,explicit){const f=family(e,explicit);return f?"enemy-"+event+"-"+f:null;}
const api=Object.freeze({mobFamilies,bossFamilies,bossIdentity,family,hurt:(e,id)=>cue("hurt",e,id),death:(e,id)=>cue("death",e,id),intro:(e,id)=>{const actual=bossIdentity(e,id);return actual?"boss-intro-"+actual:null;}});
if(typeof module!=="undefined"&&module.exports)module.exports=api;if(w)w.TowerboundEnemySfx=api;
})(typeof window==="undefined"?null:window);\n'''
resolver=resolver.replace('MOBS_JSON',json.dumps(MOBS,separators=(',',':'))).replace('BOSSES_JSON',json.dumps(bossfamilies,separators=(',',':')))
(OUT/'enemy-sfx-resolver.js').write_text(resolver)
(OUT/'enemy-sfx-audit.json').write_text(json.dumps({'sample_rate':SR,'channels':2,'codec':'stereo interleaved µ-law 8-bit, original deterministic numpy/scipy Foley','families':FAMILIES,'mob_families':MOBS,'boss_profiles':{k:{'name':v[0],'family':v[1],'design':v[-1]} for k,v in BOSSES.items()},'assets':audit},ensure_ascii=False,indent=2)+'\n')
# A nonmusical contact reel for optional review; not a runtime asset.
with wave.open(str(OUT/'enemy-review.wav'),'wb') as f:
 f.setparams((2,2,SR,0,'NONE','not compressed'));silence=np.zeros((round(SR*.18),2),dtype='<i2').tobytes()
 for key in meta:
  q=np.frombuffer(base64.b64decode(data[key]),dtype=np.uint8).astype(float);z=q/127.5-1;v=np.sign(z)*np.expm1(abs(z)*math.log(256))/255
  f.writeframes((v*32767).astype('<i2').tobytes());f.writeframes(silence)
print('generated',len(data),'cues in',len(batches),'chunks, bytes:',sum(x.stat().st_size for x in OUT.glob('enemy-extra-*.js')),'SNR min',round(min(v['snr_db'] for v in audit.values()),3),'RMS range',min(v['rms'] for v in audit.values()),max(v['rms'] for v in audit.values()))
