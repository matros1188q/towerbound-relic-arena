(()=>{'use strict';
const root=document.getElementById('tbRpg');
if(!root||root.dataset.motionObserver==='1')return;
root.dataset.motionObserver='1';
let last='',observed=null;
const viewObserver=new MutationObserver(()=>check());
function check(){
 const view=root.querySelector('.tb-v2');
 if(view!==observed){
  viewObserver.disconnect();
  observed=view;
  if(observed)viewObserver.observe(observed,{attributes:true,attributeFilter:['data-screen']});
 }
 if(!view)return;
 const next=view.dataset.screen||'';
 if(last&&next!==last){
  view.classList.remove('tb-motion-screen-enter');
  void view.offsetWidth;
  view.classList.add('tb-motion-screen-enter');
  view.addEventListener('animationend',()=>view.classList.remove('tb-motion-screen-enter'),{once:true});
 }
 last=next;
}
new MutationObserver(check).observe(root,{childList:true,subtree:false});
check();
})();