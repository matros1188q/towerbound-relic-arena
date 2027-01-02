const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),crypto=require('node:crypto'),cp=require('node:child_process'),assert=require('node:assert/strict');
const out=[],w={}; const read=p=>fs.readFileSync(p,'utf8');const sha=b=>crypto.createHash('sha256').update(b).digest('hex');
function run(bin,args,input){let r=cp.spawnSync(bin,args,{input,maxBuffer:40*1024*1024});if(r.status!==0)throw Error(bin+' '+args.join(' ')+' '+r.stderr);return r.stdout}
function floats(buf){return new Float32Array(buf.buffer,buf.byteOffset,buf.byteLength/4)}
function channelMetrics(pcm,ch,sr){let peak=0,sum=0,power=0,above=0,run=0,maxRun=0,flatRun=0,maxFlat=0,last=NaN;for(const x of pcm){assert.ok(Number.isFinite(x));peak=Math.max(peak,Math.abs(x));sum+=x;power+=x*x;if(Math.abs(x)>=.999){above++;run++;maxRun=Math.max(maxRun,run);if(x===last)flatRun++;else flatRun=1;maxFlat=Math.max(maxFlat,flatRun)}else run=flatRun=0;last=x}
const rms=a=>Math.sqrt(a.reduce((s,x)=>s+x*x,0)/a.length);let span=Math.round(sr*.005),start=pcm[0],end=pcm.at(-1),first5=rms(pcm.slice(0,span)),last5=rms(pcm.slice(-span));return {peak,dc:sum/pcm.length,rms:Math.sqrt(power/pcm.length),above,maxRun,maxFlat,start,end,first5,last5,loopJump:Math.abs(start-end)}}
function deinterleave(pcm,ch){const a=Array.from({length:ch},()=>new Float32Array(pcm.length/ch));for(let i=0;i<pcm.length;i++)a[i%ch][(i/ch)|0]=pcm[i];return a}
function resampleRaw(pcm,ch,sr){let b=Buffer.alloc(pcm[0].length*ch*4);for(let i=0;i<pcm[0].length;i++)for(let j=0;j<ch;j++)b.writeFloatLE(pcm[j][i],(i*ch+j)*4);let r=run('ffmpeg',['-v','error','-f','f32le','-ar',String(sr),'-ac',String(ch),'-i','pipe:0','-af','aresample='+Math.max(sr*4,96000)+':resampler=soxr','-f','f32le','pipe:1'],b);return Math.max(...deinterleave(floats(r),ch).map(a=>channelMetrics(a,1,sr*4).peak))}
function mp3(p,f,id,expected,loop=false){let b=fs.readFileSync(f);if(expected)assert.equal(sha(b),expected,'source hash '+id);let info=JSON.parse(run('ffprobe',['-v','error','-select_streams','a:0','-show_entries','stream=sample_rate,channels','-of','json',f]).toString()).streams[0],sr=+info.sample_rate,ch=+info.channels;
let raw=run('ffmpeg',['-v','error','-i',f,'-map','0:a:0','-f','f32le','pipe:1']);let pcm=deinterleave(floats(raw),ch),metrics=pcm.map(a=>channelMetrics(a,1,sr));
let trueRaw=run('ffmpeg',['-v','error','-i',f,'-map','0:a:0','-af','aresample='+Math.max(sr*4,96000)+':resampler=soxr','-f','f32le','pipe:1']);let tp=0;for(const v of floats(trueRaw))tp=Math.max(tp,Math.abs(v));out.push({kind:p,id,file:f,sha:sha(b),sr,ch,duration:pcm[0].length/sr,tp,loop,metrics});}
for(let p of ['lira-voice-manifest.js','lira-chat-voice-manifest.js','character-voice-manifest.js'])vm.runInNewContext(read(p),{window:w});
let group=process.argv[2]||'sfx';
if(group==='sfx'){
 const bankFiles=fs.readdirSync('assets/audio/gameplay').filter(f=>/^(pcm|combat-extra|enemy-extra|world-extra)-\d+\.js$/.test(f)).sort();
 for(const f of bankFiles)vm.runInNewContext(read('assets/audio/gameplay/'+f),{window:w});
 vm.runInNewContext(read('assets/audio/gameplay/enemy-sfx-resolver.js'),{window:w});vm.runInNewContext(read('aaa-gameplay-sfx.js'),{window:w});const A=w.TowerboundGameplaySfx;for(const [id,m] of Object.entries(A.manifest)){let pcm=A.decoded(id);assert.ok(pcm&&pcm.length===2);assert.equal(pcm[0].length,Math.round(m.seconds*A.sampleRate));let metrics=pcm.map(a=>channelMetrics(a,1,A.sampleRate));out.push({kind:'bank',id,sha:sha(Buffer.from(w.TowerboundGameplayPcm[id],'base64')),sr:A.sampleRate,ch:2,duration:m.seconds,tp:resampleRaw(pcm,2,A.sampleRate),metrics})}
 for(const f of ['touch','toy','fire','rain','fire-rain'])mp3('hearth','assets/audio/hearth/'+f+'.mp3',f,null,['fire','rain','fire-rain'].includes(f))
 for(const f of ['ash','drowned','forge','threshold','void'])mp3('ambience','assets/audio/ambience/'+f+'.mp3',f,null,true)
}else{
 const groups={lira:['TowerboundVoiceManifest','lira'],chat:['TowerboundLiraChatVoiceManifest','lira'],character:['TowerboundCharacterVoiceManifest','characters']};let [name,dir]=groups[group];for(const [id,m] of Object.entries(w[name].lines))mp3(group,'assets/voice/'+dir+'/'+m.file,id,m.sha256)
}
function maxChannel(o,key,abs=false){return Math.max(...o.metrics.map(m=>abs?Math.abs(m[key]):m[key]))}
const clipped=out.filter(o=>maxChannel(o,'peak')>=1||o.tp>=1||maxChannel(o,'maxRun')>=2);
const boundary=out.filter(o=>!o.loop&&(maxChannel(o,'start',true)>.01||maxChannel(o,'end',true)>.01));
const dc=out.filter(o=>maxChannel(o,'dc',true)>.01);
const loop=out.filter(o=>o.loop).map(o=>({id:o.id,metrics:o.metrics.map(m=>({loopJump:m.loopJump,start:m.start,end:m.end,first5:m.first5,last5:m.last5})),tp:o.tp}));
const sort=(key,abs=false)=>[...out].sort((a,b)=>maxChannel(b,key,abs)-maxChannel(a,key,abs)).slice(0,6).map(o=>({id:o.id,v:maxChannel(o,key,abs),tp:o.tp,metrics:o.metrics}));
console.log('AUDIT_SUMMARY '+JSON.stringify({group,count:out.length,seconds:out.reduce((s,o)=>s+o.duration,0),clipCount:clipped.length,boundaryCount:boundary.length,dcCount:dc.length,peakMax:Math.max(...out.map(o=>maxChannel(o,'peak'))),tpMax:Math.max(...out.map(o=>o.tp)),topClips:clipped.sort((a,b)=>b.tp-a.tp).slice(0,25),boundary:boundary.sort((a,b)=>Math.max(maxChannel(b,'start',true),maxChannel(b,'end',true))-Math.max(maxChannel(a,'start',true),maxChannel(a,'end',true))).slice(0,30),dc:dc.slice(0,20),startTop:sort('start',true),endTop:sort('end',true),loop}));
