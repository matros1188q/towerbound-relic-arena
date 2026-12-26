const assert=require('node:assert/strict');
const S=require('../aaa-speech.js');
const voices=[{lang:'ru-RU',name:'Network',localService:false},{lang:'en-US',name:'English',localService:true},{lang:'ru-RU',name:'Русский',localService:true}];
assert.equal(S.selectVoice(voices).name,'Русский');assert.equal(S.selectVoice(voices.slice(0,2)),null);
assert.equal(S.selectVoice(voices,'en').name,'English');assert.equal(S.selectVoice([voices[0]],'en'),null);
assert.equal(S.speechLabels('en').play,'LISTEN');assert.equal(S.speechLabels('ru').play,'ПРОСЛУШАТЬ');
assert.equal(S.clean(' <b>Тест</b>   башни! '),'Тест башни!');
assert(S.bossLine('Аурея',2).includes('Аурея'));assert(S.bossLine('Аурея',2).includes('2'));
console.log('PASS language-matched offline voices, exact text and explicit phase');
