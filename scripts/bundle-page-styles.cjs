'use strict';
// Pages-only packing of adjacent, unadorned root-relative style links.
// Each original file remains available on the network; only the HTML request
// and generated install shell are changed. Avoid moving styles over any tag.
const {createHash}=require('node:crypto');
const LINK='<link\\s+rel=["\']stylesheet["\']\\s+href=["\'](\\./[a-zA-Z0-9._-]+\\.css(?:\\?v=\\d+)?)["\']\\s*/?>';
const rawHtml=/<!--[\s\S]*?-->|<(script|style|textarea|title|xmp|noscript)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;
function safeCSS(s){
 if(typeof s!=='string'||!s.length||/\uFEFF|@(charset|import|namespace)\b|<\/style/i.test(s))return false;
 let quote='',comment=false,escape=false,last='',stack=[];
 for(let i=0;i<s.length;i++){
  const ch=s[i],next=s[i+1];
  if(comment){if(ch==='*'&&next==='/'){comment=false;i++;}continue;}
  if(escape){escape=false;last='x';continue;}
  if(ch==='\\'){escape=true;continue;}
  if(quote){if(ch===quote)quote='';continue;}
  if(ch==='/'&&next==='*'){comment=true;i++;continue;}
  if(ch==='"'||ch==="'"){quote=ch;continue;}
  if('{[('.includes(ch))stack.push(ch);
  if('}])'.includes(ch)&&stack.pop()!=={'}':'{',']':'[',')':'('}[ch])return false;
  if(!/\s/.test(ch))last=ch;
 }
 return !quote&&!comment&&!escape&&!stack.length&&['}',';'].includes(last);
}
function bundlePageStyles(html,readFile,version){
 if(!Number.isSafeInteger(version)||version<1)throw Error('Invalid release version');
 const outputs=new Map(),removed=[];
 const pack=(group)=>{
  let result='',pending=[];
  const flush=()=>{
   if(!pending.length)return;
   if(pending.length===1){result+=pending[0].tag;pending=[];return;}
   const body=pending.map(x=>x.css+'\n').join(''),hash=createHash('sha256').update(body).digest('hex').slice(0,20),name='tb-shell-style-'+hash+'.css';
   if(outputs.has(name)&&outputs.get(name)!==body)throw Error('Stylesheet hash collision');
   outputs.set(name,body);
   for(const x of pending)removed.push(x.href);
   result+='<link rel="stylesheet" href="./'+name+'?v='+version+'">';
   // Keep the final original whitespace between this group and following markup.
   result+=pending.at(-1).tag.match(/\s*$/)[0];pending=[];
  };
  const atom=new RegExp(LINK+'\\s*','gi');
  for(const x of group.matchAll(atom)){
   let css;try{css=readFile(x[1].slice(2).split('?')[0]);}catch(_){}
   if(!safeCSS(css)){flush();result+=x[0];}else pending.push({tag:x[0],href:x[1],css});
  }
  flush();return result;
 };
 const transform=chunk=>chunk.replace(new RegExp('(?:'+LINK+'\\s*){2,}','gi'),pack);
 let result='',offset=0;
 for(const m of html.matchAll(rawHtml)){result+=transform(html.slice(offset,m.index))+m[0];offset=m.index+m[0].length;}
 result+=transform(html.slice(offset));
 return {html:result,outputs,removed:[...new Set(removed)]};
}
function stripBundledShell(worker,removed,html){
 const match=worker.match(/const\s+SHELL\s*=\s*\[([\s\S]*?)\]\s*;/);
 if(!match)throw Error('Missing SHELL manifest');
 const refs=new Set([...html.matchAll(/\b(?:src|href)=["']([^"']+)["']/gi)].map(m=>m[1]));
 const discard=new Set(removed.filter(x=>!refs.has(x)));
 const entries=[...match[1].matchAll(/["'](\.\/[^"']+)["']/g)].map(m=>m[1]);
 return worker.replace(match[0],'const SHELL = [\n'+entries.filter(x=>!discard.has(x)).map(x=>'  '+JSON.stringify(x)).join(',\n')+'\n];');
}
module.exports={bundlePageStyles,stripBundledShell,safeCSS};
