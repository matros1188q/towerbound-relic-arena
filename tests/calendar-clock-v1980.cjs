const {JSDOM}=require('jsdom'),assert=require('node:assert/strict'),fs=require('fs');
const source=fs.readFileSync(process.env.TB_CALENDAR_SOURCE||'progression-24.js','utf8');
const marker="if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot";
assert.ok(source.includes(marker));
function fixture(character={id:'a',silver:100,bag:[],classId:'bishop',branch:'heal'}){
const d=new JSDOM('',{runScripts:'outside-only'}),w=d.window;let t;
w.Date.now=()=>t;w.eval(source.replace(marker,"window.__qa={calendar,claimCalendar,progressCalendarWait,setCharacter:c=>engine={state:{characters:[c],activeCharacterId:c.id}}};"+marker));
const x=w.__qa;x.setCharacter(character);
return {c:character,time:date=>{t=Date.parse(date);},claim:()=>x.claimCalendar(character),cal:()=>x.calendar(character),wait:()=>x.progressCalendarWait(),close:()=>d.window.close()};
}
let failures=0;
function test(name,run){let f=fixture();try{run(f);console.log('PASS',name)}catch(e){failures++;console.log('FAIL',name,e.message)}finally{f.close()}}
test('same-day duplicate, UTC-midnight, missed day',f=>{f.time('2027-01-02T23:59:59Z');assert.equal(f.claim(),110);const snap=JSON.stringify(f.c);assert.throws(f.claim);assert.equal(JSON.stringify(f.c),snap);f.time('2027-01-03T00:00:00Z');assert.equal(f.claim(),120);f.time('2027-01-05T00:00:00Z');assert.equal(f.claim(),110);assert.equal(f.c.silver,440)});
test('28-day streak and four rune grants',f=>{for(let i=1;i<=29;i++){f.time(new Date(Date.UTC(2027,0,i)));assert.equal(f.claim(),100+(((i-1)%28)+1)*10)}assert.equal(f.c.bag.length,4);assert.equal(f.c.progression.calendar.streak,1)});
test('clock rollback rejects claims, preserves exact state, resumes next UTC date',f=>{f.time('2027-01-02T12:00Z');assert.equal(f.claim(),110);const snap=JSON.stringify(f.c);f.time('2027-01-01T12:00Z');assert.equal(f.cal().ready,false);assert.equal(f.wait(),'36 ч 0 м');assert.throws(f.claim);assert.equal(JSON.stringify(f.c),snap);f.time('2027-01-02T12:00Z');assert.throws(f.claim);assert.equal(JSON.stringify(f.c),snap);f.time('2027-01-03T00:00Z');assert.equal(f.cal().ready,true);assert.equal(f.claim(),120)});
test('clock rollback after save/reload',f=>{f.time('2027-01-02T12:00Z');f.claim();const fresh=fixture(JSON.parse(JSON.stringify(f.c)));try{fresh.time('2027-01-01T12:00Z');assert.throws(fresh.claim);assert.equal(fresh.c.silver,210);fresh.time('2027-01-03T12:00Z');assert.equal(fresh.claim(),120)}finally{fresh.close()}});
test('malformed legacy date does not lock the player',f=>{f.c.progression={calendar:{lastDay:'9999-99-99',streak:3}};f.time('2027-01-02T12:00Z');assert.equal(f.cal().ready,true);assert.equal(f.claim(),110)});
if(failures)process.exitCode=1;
