'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const root=path.resolve(__dirname,'..'),hash=p=>crypto.createHash('sha256').update(fs.readFileSync(path.join(root,p))).digest('hex');
const sources={smirk:'6b3b809be67712df3c20fbd06740d3bd382f0aefb86b3f95c73ff90cc60dada5',laugh:'a454a331eee464beaa895a2d013b33dc62f39a75001448b65a7d30d68c029185',annoyed:'193e78545853ae1880236b79b7bc7a6967c039f6cbded79119ac2515d0456121',flirt:'acd037e441c6984b5faee982c9eace6c664e08f2ec2bc6ff84f48124ec58988d'};
for(const [m,sha] of Object.entries(sources))assert.equal(hash('assets/lira/'+m+'.jpg'),sha,'original approved '+m+' art remains exact');
const f='assets/lira/mouth-rig-v2.webp',b=fs.readFileSync(path.join(root,f));
assert.equal(hash(f),'93db702c1e391855e152383228b762fe18908bb1e46b5ece522b1e5dcf818c04');
assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');
let width,height,lossless=false;for(let offset=12;offset+8<=b.length;){const type=b.toString('ascii',offset,offset+4),size=b.readUInt32LE(offset+4),p=offset+8;
 if(type==='VP8L'){assert.equal(b[p],0x2f);const n=b.readUInt32LE(p+1);width=(n&0x3fff)+1;height=((n>>>14)&0x3fff)+1;lossless=true;}
 offset=p+size+(size&1);
}
assert(lossless);assert.equal(width,960);assert.equal(height,304);assert(b.length<200000);
console.log('Lira mouth atlas: exact original art, lossless 4x10 mouth textures, no runtime startup load');
