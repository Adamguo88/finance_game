'use strict';

/** Tile input: one immediate step per real press, then consistent game-owned repeat. */
function makeTownMovement({step,canMove,buttons,dirs}){
 const period=112;
 const held=new Map();
 let timer=null;
 const allowed=()=>!document.hidden&&canMove();
 const cancelTimer=()=>{if(timer!==null)clearTimeout(timer);timer=null;};
 function clear(){cancelTimer();held.clear();}
 function repeat(){
  timer=null;
  if(!allowed()){clear();return;}
  const direction=[...held.values()].at(-1);
  if(!direction)return;
  step(direction);
  if(held.size)timer=setTimeout(repeat,period);
 }
 function press(key,direction){
  if(!direction||held.has(key))return;
  if(!allowed()){clear();return;}
  cancelTimer();
  held.set(key,direction);
  step(direction);
  if(held.size)timer=setTimeout(repeat,period);
 }
 function release(key){held.delete(key);if(!held.size)cancelTimer();}
 const normalized=e=>e.key.length===1?e.key.toLowerCase():e.key;
 document.addEventListener('keyup',e=>release('key:'+normalized(e)));
 // A held direction must not leak through an opened/closed panel or navigation action.
 document.addEventListener('focusin',e=>{if(e.target.closest?.('#overlay'))clear();});
 document.addEventListener('pointerdown',e=>{if(!e.target.closest?.('.pad button'))clear();},true);
 window.addEventListener('blur',clear);
 document.addEventListener('visibilitychange',clear);
 for(const b of buttons){
  const direction=dirs[b.dataset.dir];
  const key=e=>'pointer:'+e.pointerId;
  b.addEventListener('pointerdown',e=>{
   if(e.button!==0||b.disabled||!allowed())return;
   e.preventDefault();
   if(typeof b.setPointerCapture==='function'&&e.isTrusted)b.setPointerCapture(e.pointerId);
   press(key(e),direction);
  });
  for(const event of ['pointerup','pointercancel','lostpointercapture'])
   b.addEventListener(event,e=>release(key(e)));
  // Keyboard/assistive-tech activation is a single press. Pointer click is already handled above.
  b.addEventListener('click',e=>{if(e.detail===0&&allowed())step(direction);});
 }
 return {keydown(key,direction,isRepeat){if(!isRepeat)press('key:'+key,direction);},clear};
}
