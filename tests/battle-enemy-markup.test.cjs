const fs=require('fs'),assert=require('assert');
const s=fs.readFileSync(require('path').join(__dirname,'..','rpg-rework-ui.js'),'utf8');
assert(!/data-enemy-id="'\+esc\(key\./.test(s),'enemy markup must not use the out-of-scope variable "key" (battle fails to open)');
assert(/data-enemy-id="'\+esc\(String\(target\./.test(s),'enemy id must come from the target');
console.log('battle enemy markup ok');
