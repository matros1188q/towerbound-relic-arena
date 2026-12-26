'use strict';
const assert=require('node:assert/strict');
const S=require('../aaa-speech.js');
const manifest={version:'chat-v1',lines:{
 'chat-first':{file:'chat-first.mp3',text:'Тогда расскажи мне что-нибудь настоящее.'},
 'chat-body':{file:'chat-body.mp3',text:'Я тебя слушаю.'},
 'chat-tail':{file:'chat-tail.mp3',text:'Иди дальше.'},
 'chat-full':{file:'chat-full.mp3',text:'Я тебя слушаю. Иди дальше.'},
 'chat-hint':{file:'chat-hint.mp3',text:'Запомни моё имя.'},
 'bad':{file:'../bad.mp3',text:'Нельзя.'}
}};
const canonical={version:'canon-v1',lines:{'chapter':{file:'chapter.mp3',text:'Сюжетная реплика.'}}};
const plan=(id,text,lang='ru')=>S.recordedPlan(id,text,lang,canonical,manifest);
assert.deepEqual(plan('chat_topic_me','Тогда расскажи мне что-нибудь настоящее.'),['./assets/voice/lira/chat-first.mp3?v=chat-v1']);
assert.deepEqual(plan('nested_id','Я тебя слушаю. Иди дальше.'),['./assets/voice/lira/chat-full.mp3?v=chat-v1'],'whole recording has priority');
assert.deepEqual(plan('nested_id','Я тебя слушаю. Запомни моё имя. Иди дальше.'),['./assets/voice/lira/chat-body.mp3?v=chat-v1','./assets/voice/lira/chat-hint.mp3?v=chat-v1','./assets/voice/lira/chat-tail.mp3?v=chat-v1']);
assert.deepEqual(plan('chapter','Сюжетная реплика.'),['./assets/voice/lira/chapter.mp3?v=canon-v1']);
assert.deepEqual(plan('nested_id','Сюжетная реплика.'),['./assets/voice/lira/chapter.mp3?v=canon-v1'],'identical authored Lira text can safely reuse its exact canonical recording');
assert.deepEqual(plan('chapter','Неправильная реплика.'),[]);
assert.deepEqual(plan('nested_id','Я тебя слушаю. Непредусмотренный текст. Иди дальше.'),[],'never play partial recording');
assert.deepEqual(plan('any','Нельзя.'),[]);
assert.deepEqual(plan('any','Я тебя слушаю.','en'),[]);
console.log('PASS exact static Lira chat playback plans, full-line preference, no fuzzy or partial substitution');
