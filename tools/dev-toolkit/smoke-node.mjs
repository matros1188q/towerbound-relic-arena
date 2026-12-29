import assert from 'node:assert/strict';
import fs from 'node:fs';
import { ESLint } from 'eslint'; import stylelint from 'stylelint'; import {parse} from 'parse5'; import * as fc from 'fast-check'; import Ajv from 'ajv'; import axe from 'axe-core'; import pixelmatch from 'pixelmatch'; import {ssim} from 'ssim.js'; import sharp from 'sharp'; import {Resvg} from '@resvg/resvg-js'; import {Document,NodeIO} from '@gltf-transform/core'; import gltfValidator from 'gltf-validator';
const results={}; async function test(name,fn){try{await fn();results[name]='PASS';console.log('PASS',name)}catch(e){results[name]='FAIL '+e.message;console.error('FAIL',name,e.stack)}}
await test('eslint',async()=>{const e=new ESLint({overrideConfigFile:true,overrideConfig:[{rules:{'no-undef':'error'}}]});assert.equal((await e.lintText('unknownSpell();'))[0].errorCount,1)});
await test('stylelint',async()=>{let r=await stylelint.lint({code:'a{color:#zzzzzz}',config:{rules:{'color-no-invalid-hex':true}}});assert(r.errored)});
await test('parse5',()=>{let errs=[];parse('<!doctype html><html><body><div a=1 a=2></div></body></html>',{onParseError:x=>errs.push(x.code)});assert(errs.includes('duplicate-attribute'))});
await test('fast-check',async()=>{await fc.assert(fc.property(fc.integer({min:1,max:250}),fc.integer({min:0,max:14}),(floor,i)=>{const deck=Array.from({length:15},(_,k)=>({id:k,floor}));return deck[i].id===i && deck.length===15}),{seed:1897,numRuns:1000});await assert.rejects(async()=>await fc.assert(fc.property(fc.integer({min:0,max:3}),x=>x<0),{seed:1,numRuns:5}))});
await test('ajv',()=>{const validate=new Ajv().compile({type:'object',properties:{energy:{type:'integer',minimum:0,maximum:3}},required:['energy'],additionalProperties:false});assert(validate({energy:3}));assert(!validate({energy:4}));});
await test('axe-core',()=>{assert(axe.getRules().some(r=>r.ruleId==='button-name'));fs.writeFileSync('axe-for-browser.js',axe.source)});
let a=new Uint8ClampedArray(16*16*4).fill(255),b=new Uint8ClampedArray(a);b[0]=0;b[1]=0;b[2]=0;
await test('pixelmatch',()=>{assert.equal(pixelmatch(a,b,null,16,16,{threshold:0.1}),1)});
await test('ssim.js',()=>{assert(ssim({data:a,width:16,height:16},{data:a,width:16,height:16}).mssim>0.9999);assert(ssim({data:a,width:16,height:16},{data:b,width:16,height:16}).mssim<1)});
await test('sharp',async()=>{let image=await sharp({create:{width:128,height:128,channels:4,background:{r:60,g:10,b:40,alpha:0.8}}}).webp().toBuffer();let m=await sharp(image).metadata();assert.equal(m.format,'webp');assert.equal(m.width,128);assert(m.hasAlpha)});
await test('@resvg/resvg-js',()=>{const b=new Resvg('<svg xmlns="http://www.w3.org/2000/svg" width="20" height="20"><circle cx="10" cy="10" r="8" fill="red"/></svg>').render().asPng();assert.equal(b.toString('hex',0,8),'89504e470d0a1a0a')});
let model;
await test('@gltf-transform/core',async()=>{const doc=new Document(),buf=doc.createBuffer(),pos=doc.createAccessor().setType('VEC3').setArray(new Float32Array([0,0,0,1,0,0,0,1,0])).setBuffer(buf);let primitive=doc.createPrimitive().setAttribute('POSITION',pos),mesh=doc.createMesh().addPrimitive(primitive);doc.createScene().addChild(doc.createNode().setMesh(mesh));model=await new NodeIO().writeBinary(doc);const re=await new NodeIO().readBinary(model);assert.equal(re.getRoot().listMeshes().length,1);fs.writeFileSync('triangle.glb',model)});
await test('gltf-validator',async()=>{let r=await gltfValidator.validateBytes(model,{uri:'triangle.glb'});assert.equal(r.issues.numErrors,0);assert(r.info.totalVertexCount===3)});
fs.writeFileSync('smoke-node-results.json',JSON.stringify(results,null,2));process.exitCode=Object.values(results).every(x=>x==='PASS')?0:1;
