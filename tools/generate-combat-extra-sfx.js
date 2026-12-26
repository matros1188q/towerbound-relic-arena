/* Original TowerBound: combat extra sound design. Deterministic short stereo Foley,
 physical model/noise/metal modal layers; no recorded samples, copied themes,
 voices, copyrighted music, paid service or external sound library. */
(function(w){"use strict";
const SR=24000,P=2*Math.PI;
const entries=[
 ["attack-assassin",.32,.56,201,"Twin dagger passes, swift leather pull and close metal slice"],
 ["attack-bishop",.46,.57,202,"Consecrated mace weight, bronze relic resonance and radiant air"],
 ["attack-dragonkin",.43,.59,203,"Scaled breath burst, deep claw rake and heavy plate"],
 ["attack-destroyer",.43,.64,204,"Massive weapon downswing, dense wood-steel impact"],
 ["attack-elemental",.39,.53,205,"Charged rune release, crackling electric rush, airy burst"],
 ["attack-duelist",.28,.56,206,"Rapier thrust, thin edge whistle and guard flick"],
 ["attack-shaman",.44,.55,207,"Rootwood strike, chattering bone beads and deep spirit breath"],
 ["crit",.30,.72,208,"Hard layered steel fracture, bass accent and sharp shatter"],
 ["miss",.23,.42,209,"Blade cuts empty air, no body/contact transient"],
 ["parry",.34,.60,210,"Two offset steel edges collide with bright ringing release"],
 ["poison",.37,.43,211,"Uneven acidic bubbles, viscous hiss and low sputtering"],
 ["bleed",.29,.43,212,"Brief tearing swish with muted wet impact"],
 ["burn",.36,.42,213,"Small ember ignition and crisp sputter tail"],
 ["freeze",.40,.43,214,"Crystalline formation ticks, brittle crystalline locking"],
 ["weak",.32,.40,215,"Air pressure loss and filtered breath of exhaustion"],
 ["vulnerable",.33,.43,216,"Armor seal opens, metal stress fissure and short resonance"],
 ["stun",.31,.43,217,"Dull head impact and spinning high metallic rattle"],
 ["physical",.24,.61,218,"Dense physical contact, flesh/metal impact and short tail"],
 ["fire",.38,.55,219,"Projected hot air rush and layered flame snap"],
 ["ice",.36,.55,220,"Fast ice projectile, glass fracture and scattering grains"],
 ["light",.41,.51,221,"Soft bright shockwave and polished resonant crystal"],
 ["dark",.43,.52,222,"Hollow low shadow pressure with inverted airy sweep"],
 ["water",.38,.53,223,"Fluid mass slosh then broken droplet splash"],
 ["earth",.39,.60,224,"Rock thump and grainy debris train"],
 ["lightning",.28,.58,225,"Snap arc and rapid irregular electrical crackles"],
 ["arcane",.41,.53,226,"Layered spectral charge release, scattering textured rune resonance"]
];
const manifest=Object.freeze(Object.fromEntries(entries.map(([id,seconds,peak,seed,design])=>[id,Object.freeze({seconds,peak,seed,design})])));
function rng(seed){let x=seed;return()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return ((x>>>0)/4294967296)*2-1;}}
function envelope(t,a,d){return t<0?0:Math.min(t/a,1)*Math.exp(-t/d);}
function smooth(x){x=Math.max(0,Math.min(1,x));return x*x*(3-2*x);}
function sweep(t,a,b,d){if(t<0)return 0;return Math.sin(P*(b*t+(a-b)*d*(1-Math.exp(-t/d))));}
function metal(t,notes,dec=.08,attack=.002){if(t<0)return 0;let v=0;for(let i=0;i<notes.length;i++)v+=Math.sin(P*notes[i]*t+i*.38)*envelope(t,attack,dec/(1+.43*i))/(1+i*.58);return v;}
function ring(t,hz,dec=.11){return metal(t,[hz,hz*2.013,hz*2.762,hz*4.137],dec,.004);}
function crack(t,noise,grit,delay,level=1){return (noise*.45+grit*.75)*envelope(t-delay,.0015,.013)*level;}
function render(id){
 let m=manifest[id];if(!m)return null;let n=Math.round(m.seconds*SR),l=new Float32Array(n),r=new Float32Array(n),random=rng(m.seed),lp=0,md=0,sub=0,al=0,ar=0,peak=0,jag=0;
 for(let i=0;i<n;i++){
 let t=i/SR,x=random();lp+=.048*(x-lp);md+=.28*(x-md);sub+=.009*(x-sub);let grit=md-lp,air=x-md,body=lp*1.6+sub*2,y=0,side=0;
 const wind=(delay,a,d)=> (air*.55+grit*.92+lp*.22)*envelope(t-delay,a,d);
 const thump=(delay,f,amp=1)=>((sweep(t-delay,f*2.7,f,.023)*.65+body)*envelope(t-delay,.002,.05))*amp;
 const grain=(delay,lev=1)=> (grit*.8+air*.2)*envelope(t-delay,.009,.08)*lev;
 const tw=(delay,f,d)=>{let q=t-delay;return q<0?0:sweep(q,f*1.7,f,.035)*envelope(q,.012,d)};
 switch(id){
 case "attack-assassin":
 y=wind(.00,.022,.054)*.85+wind(.065,.015,.041)*.62+metal(t-.055,[1260,2620,4710,6500],.040)*.24+metal(t-.119,[1570,3180,5330],.031)*.16+thump(.10,103,.30)+grain(.02,.18);side=wind(.065,.015,.046)*.14-wind(0,.022,.054)*.09;break;
 case "attack-bishop":
 y=wind(0,.037,.071)*.60+thump(.087,77,.61)+metal(t-.091,[368,727,1563,3100],.100)*.36+ring(t-.120,578,.128)*.17+air*envelope(t-.105,.028,.093)*.11;side=ring(t-.12,578,.128)*.04;break;
 case "attack-dragonkin":
 y=body*envelope(t,.028,.14)*.76+sweep(t,85,42,.059)*envelope(t,.024,.10)*.24+grain(.012,.45)+crack(t,x,grit,.068,.37)+metal(t-.11,[790,1393,2832,5609],.074)*.16+thump(.118,62,.54)+grain(.15,.21);side=wind(.012,.026,.13)*.10;break;
 case "attack-destroyer":
 y=wind(.0,.049,.090)*.9+sub*envelope(t,.034,.10)*1.12+thump(.111,48,.94)+metal(t-.111,[252,583,1118,2380],.14)*.46+crack(t,x,grit,.11,.73)+grain(.136,.31);side=wind(.012,.04,.08)*.1;break;
 case "attack-elemental":
 y=tw(.0,330,.09)*.15+wind(0,.027,.082)*.52+metal(t-.043,[880,1767,3691],.062)*.26+crack(t,x,grit,.062,.5)+crack(t,x,grit,.101,.63)+crack(t,x,grit,.137,.37)+thump(.11,105,.26)+ring(t-.125,583,.127)*.15;side=ring(t-.125,583,.127)*.07;break;
 case "attack-duelist":
 y=wind(.0,.009,.052)*.76+tw(.013,1640,.049)*.13+metal(t-.056,[1702,3520,4960,7200],.037)*.43+thump(.075,111,.23)+metal(t-.105,[1109,2180,4196],.055)*.14;side=wind(.04,.008,.035)*.12;break;
 case "attack-shaman":
 y=wind(0,.033,.107)*.46+thump(.085,70,.63)+metal(t-.079,[269,636,1192],.067)*.23+metal(t-.129,[956,1869,2855],.038)*.18+metal(t-.174,[618,1453,2920],.039)*.13+body*envelope(t-.115,.025,.095)*.22;side=grain(.03,.11);break;
 case "crit":
 y=thump(.004,54,1.10)+metal(t-.002,[635,1562,2893,5450],.092)*.54+crack(t,x,grit,.003,1.0)+crack(t,x,grit,.036,.71)+metal(t-.026,[817,2185,4270],.059)*.25+grain(.048,.36);side=grain(.013,.16);break;
 case "miss":
 y=wind(.001,.027,.057)*1.13+tw(.015,720,.058)*.10+wind(.075,.019,.036)*.36;side=wind(.01,.020,.064)*.20;break;
 case "parry":
 y=metal(t-.006,[1186,2511,4159,6237],.115)*.58+metal(t-.062,[945,1816,3679,5419],.075)*.36+crack(t,x,grit,.006,.42)+thump(.01,99,.29)+grain(.034,.12);side=metal(t-.062,[945,1816,3679],.062)*.09;break;
 case "poison":
 y=grit*(envelope(t,.017,.106)+.7*envelope(t-.08,.018,.068))*.74+tw(.01,120,.041)*.26+tw(.069,156,.025)*.23+tw(.136,100,.045)*.24+tw(.18,183,.038)*.18+air*envelope(t-.02,.024,.11)*.19;side=grain(.09,.15);break;
 case "bleed":
 y=wind(.0,.008,.048)*.65+grain(.044,.54)+thump(.052,154,.35)+tw(.064,104,.045)*.12+crack(t,x,grit,.08,.23);side=grain(.05,.07);break;
 case "burn":
 y=air*envelope(t,.006,.109)*.71+grit*envelope(t,.02,.10)*.61+crack(t,x,grit,.02,.49)+crack(t,x,grit,.073,.27)+crack(t,x,grit,.148,.36)+crack(t,x,grit,.20,.16);side=air*envelope(t,.01,.095)*.15;break;
 case "freeze":
 y=metal(t-.012,[1890,3473,6212],.083)*.33+metal(t-.068,[1453,3166,5712],.096)*.33+metal(t-.123,[2103,4261,6941],.082)*.25+grain(.035,.38)+metal(t-.18,[1190,2326,4677],.072)*.20;side=metal(t-.12,[2111,3983],.09)*.07;break;
 case "weak":
 y=body*envelope(t,.027,.097)*.61+wind(.0,.021,.118)*.62+tw(.01,95,.10)*.28+tw(.06,64,.10)*.20;side=wind(.015,.03,.075)*.12;break;
 case "vulnerable":
 y=metal(t-.001,[438,929,2280],.087)*.37+crack(t,x,grit,.045,.58)+grain(.044,.37)+metal(t-.067,[681,1435,2769],.061)*.25+thump(.04,91,.25);side=grain(.045,.07);break;
 case "stun":
 y=thump(.015,73,.65)+metal(t-.016,[800,1269,3075],.077)*.28+tw(.055,1790,.075)*.12+metal(t-.086,[1523,2227,3896],.067)*.25+grain(.106,.21);side=tw(.05,1701,.07)*.04;break;
 case "physical":
 y=thump(.0,82,.96)+crack(t,x,grit,.0,.58)+metal(t-.004,[456,903,1880],.054)*.24+grain(.026,.26);side=grain(.012,.06);break;
 case "fire":
 y=wind(.0,.036,.09)*1.1+body*envelope(t,.028,.10)*.81+thump(.073,68,.49)+air*envelope(t-.09,.019,.095)*.51+crack(t,x,grit,.095,.46)+crack(t,x,grit,.146,.36);side=wind(.012,.05,.083)*.16;break;
 case "ice":
 y=wind(.0,.017,.068)*.60+metal(t-.052,[1176,2640,4922,7371],.074)*.47+crack(t,x,grit,.055,.69)+metal(t-.103,[2293,4341,6505],.063)*.32+thump(.055,108,.30)+grain(.08,.27);side=metal(t-.104,[2247,4360,6192],.06)*.06;break;
 case "light":
 y=tw(.0,321,.07)*.22+ring(t-.024,641,.133)*.40+ring(t-.073,963,.104)*.28+wind(.015,.027,.12)*.30+air*envelope(t-.07,.014,.086)*.12+thump(.06,116,.15);side=ring(t-.073,963,.10)*.09;break;
 case "dark":
 y=tw(.002,132,.13)*.30+body*envelope(t,.055,.15)*.94+wind(.015,.050,.15)*.58+thump(.09,52,.52)+metal(t-.08,[161,368,751],.111)*.22;side=wind(.02,.035,.15)*.13;break;
 case "water":
 y=body*envelope(t,.025,.106)*.57+wind(.014,.028,.083)*.55+thump(.067,78,.36)+tw(.073,264,.069)*.17+tw(.119,151,.071)*.16+grain(.083,.43)+grain(.15,.23);side=grain(.09,.15);break;
 case "earth":
 y=thump(.015,56,.89)+metal(t-.01,[111,282,529,1087],.126)*.29+body*envelope(t,.022,.127)*.83+crack(t,x,grit,.03,.38)+crack(t,x,grit,.10,.46)+crack(t,x,grit,.15,.29)+grain(.09,.51);side=grain(.09,.12);break;
 case "lightning":
 y=crack(t,x,grit,.0,1.0)+tw(.002,892,.027)*.25+crack(t,x,grit,.018,.93)+crack(t,x,grit,.049,.64)+tw(.035,535,.04)*.35+thump(.034,96,.37)+crack(t,x,grit,.094,.36)+grain(.055,.20);side=crack(t,x,grit,.02,.13);break;
 case "arcane":
 y=tw(.0,374,.083)*.25+metal(t-.045,[760,1279,2507,3893],.118)*.32+tw(.055,868,.069)*.21+wind(.029,.032,.107)*.51+crack(t,x,grit,.087,.37)+ring(t-.12,550,.13)*.20;side=ring(t-.12,550,.13)*.065;break;
 }
 // Realistic stereo width by tiny short room echoes and sparse high-frequency
 // lateral cues, not duplicated phase-shifted whole clip.
 let a=y+side,b=y-side;let delay=Math.round(SR*.017);if(i>=delay){a+=r[i-delay]*.05;b+=l[i-delay]*.035;}let fade=smooth(t/.0028)*smooth((m.seconds-t)/.023);l[i]=Math.tanh(a*1.6)*fade;r[i]=Math.tanh(b*1.6)*fade;peak=Math.max(peak,Math.abs(l[i]),Math.abs(r[i]));
 }
 if(peak){let scale=m.peak/peak;for(let i=0;i<n;i++){l[i]*=scale;r[i]*=scale;}}return[l,r];
 }
w.TowerboundCombatExtraSource=Object.freeze({manifest,render,sampleRate:SR});
})(typeof window!=="undefined"?window:globalThis);
