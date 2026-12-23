const fs=require('fs'),sharp=require('sharp');
fs.mkdirSync('visual',{recursive:true});
(async()=>{
let paths=require('child_process').execSync('git ls-files -z',{maxBuffer:2e7}).toString().split('\0').filter(p=>/\.(avif|gif|png|jpe?g|svg|bmp|webp|ico)$/i.test(p)),list=[];
for(let p of paths){
 let s=fs.statSync(p).size,m=await sharp(p).metadata().catch(()=>({})),hash=require('crypto').createHash('sha256').update(fs.readFileSync(p)).digest('hex');
 list.push([p,s,m.width,m.height,m.hasAlpha,hash]);
}
fs.writeFileSync('visual/files.json',JSON.stringify(list));
for(let i=0;i<paths.length;i+=320){
const tiles=[];
for(let j=i;j<Math.min(i+320,paths.length);j++){
const input=await sharp(paths[j]).resize(62,62,{fit:"contain",background:"#181516"}).png().toBuffer().catch(()=>null);
if(input)tiles.push({input,top:Math.floor((j-i)/20)*64,left:(j-i)%20*64})
}
await sharp({create:{width:1280,height:1024,channels:3,background:"#383538"}}).composite(tiles).jpeg().toFile('visual/sheet'+i+'.jpg')
}
let script=fs.readFileSync('tests/browser-smoke.cjs','utf8').split('\n').slice(0,405);
script[182]+=`
async function snap(key){
 await page.locator('#tbxSplash').waitFor({state:'detached'});
 await page.waitForTimeout(420);
 await page.screenshot({path:'visual/'+key+'.jpg',quality:90,scale:'css'});
 fs.writeFileSync('visual/'+key+'.html',await page.evaluate(()=>document.body.innerHTML));
 console.log(key)
}`;
for(let [n,key] of Object.entries({216:'login',238:'empty',241:'class',244:'paths',246:'name',252:'heroes',257:'lira',270:'home',274:'deck',288:'map',298:'floors',323:'profile',346:'progress',352:'lore',362:'workshop',369:'market',383:'bag',398:'shop',402:'account'}))script[n-1]+=';await snap("'+key+'");';
script[336]=script[336].replace('await page.locator','await snap(tab);await page.locator');
script[336]+="else await snap(tab);";
script[337]=script[337].replace("else if","if").replace("if(tab==='talents')","if(tab==='stats'){}else if(tab==='talents')");
let src=script.join('\n')+`
await page.locator('[data-action="bottom-community"]').first().click();await snap("community");
for(let id of ['friends','guild','pass','rating','endgame','tower']){
 await page.evaluate(()=>window.TowerboundSocial.open());
 await page.evaluate(id=>document.querySelector('[data-soc="open-'+id+'"]')?.click(),id);await snap('social-'+id)
}
}finally{await browser.close()}}
(async()=>{const server=await startServer();try{await journey(chromium,'Chromium',{width:440,height:956},'http://127.0.0.1:'+server.address().port+'/')}finally{server.close()}})();`;
fs.writeFileSync('tests/live.cjs',src);require('./live.cjs');
})();
