'use strict';
const fs=require('node:fs'),path=require('node:path'),test=require('node:test'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
test('unknown user avatars, generic trophy and guild resources use actual art without replacing known portraits',()=>{
 const css=read('visual210-art-social.css'),guild=read('towerbound-guild.js'),progress=read('progression-24.js');
 assert.ok(css.includes('.soc-rating-avatar.is-unknown'));
 assert.ok(css.includes('.tbf-avatar:not('));
 for(const n of ['silver-pile','letter','generic-trophy'])assert.ok(css.includes('[data-tb-art-token="'+n+'"]'),n);
 assert.match(guild,/data-tb-art-token="silver-pile"/);
 assert.match(guild,/data-tb-art-token="letter"/);
 assert.match(progress,/data-tb-art-token="generic-trophy"/);
 assert.ok(fs.statSync(path.join(root,'assets/ui/asset-polish/social.webp')).size>5000);
 assert.ok(read('service-worker.js').includes('./assets/ui/asset-polish/social.webp'));
});
