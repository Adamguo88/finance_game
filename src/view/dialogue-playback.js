const segments=typeof Intl.Segmenter==='function'?new Intl.Segmenter('zh-Hant',{granularity:'grapheme'}):null;
export const dialogueUnits=text=>segments?Array.from(segments.segment(text),part=>part.segment):Array.from(text);
export const dialogueDuration=count=>Math.min(640,Math.max(140,count*9));

// Each line plays once per run. Replies/choices are never blocked or hidden by animation.
export function createDialoguePlayback(reduced){
 let finish=null;
 const seen=new Set();
 const stop=()=>finish?.();
 function mount(root){
  stop();
  const line=root.querySelector('[data-dialogue-line]');
  const skip=root.querySelector('[data-dialogue-skip]');
  if(!line||!skip||reduced.matches||seen.has(line.dataset.dialogueLine))return;
  const text=line.textContent, units=dialogueUnits(text);
  if(units.length<2)return;
  seen.add(line.dataset.dialogueLine);
  if(seen.size>120)seen.delete(seen.values().next().value);
  const duration=dialogueDuration(units.length), start=performance.now();
  let frame=0;
  finish=()=>{
   cancelAnimationFrame(frame);
   line.textContent=text;
   line.removeAttribute('data-typing');
   if(document.activeElement===skip){
    const before=root.querySelector('#risk-jump');
    before?.focus({preventScroll:true});
   }
   skip.hidden=true;
   skip.onclick=null;
   finish=null;
  };
  line.textContent=units[0];
  line.dataset.typing='true';
  skip.hidden=false;
  skip.onclick=stop;
  function update(now){
   if(reduced.matches||now-start>=duration){stop();return;}
   const count=Math.min(units.length,1+Math.floor(Math.max(0,now-start)/duration*units.length));
   line.textContent=units.slice(0,count).join('');
   frame=requestAnimationFrame(update);
  }
  frame=requestAnimationFrame(update);
 }
 function reset(){stop();seen.clear();}
 return {mount,stop,reset};
}
