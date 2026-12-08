
'use strict';
const mod = (function(){
 function weather(canvas){
  const ctx=canvas.getContext('2d',{alpha:true});
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let width=0,height=0,on=false,frame=0,last=0,drops=[],spray=[],density=1;
  const rand=(a,b)=>a+Math.random()*(b-a);
  function spawn(first=false){
   return {x:rand(-30,width+45),y:first?rand(-height*.4,height):rand(-140,-12),
    speed:rand(420,1050),wind:rand(-156,-78),len:rand(9,34),end:rand(height*.42,height+42),group:Math.floor(rand(0,3))};
  }
  function resize(w,h){
   const ratio=Math.min(window.devicePixelRatio||1,1.35);
   width=w;height=h;
   canvas.width=Math.max(1,Math.round(w*ratio));canvas.height=Math.max(1,Math.round(h*ratio));
   ctx.setTransform(ratio,0,0,ratio,0,0);drops=[];
   if(on&&!document.hidden&&!reduced.matches){make();start();}
  }
  function make(){
   const n=Math.min(132,Math.max(38,Math.floor(width*height/9600*density)));
   while(drops.length<n)drops.push(spawn(true));
   if(drops.length>n)drops.length=n;
  }
  function draw(time){
   frame=0;
   if(!on||document.hidden||reduced.matches)return;
   const dt=last?Math.min(.041,Math.max(.001,(time-last)/1000)):.016;last=time;
   ctx.clearRect(0,0,width,height);
   for(let i=0;i<drops.length;i++){
    const d=drops[i];d.y+=d.speed*dt;d.x+=d.wind*dt;
    if(d.y>d.end||d.x<-45){
      if(d.x>0&&d.x<width&&d.y<height&&spray.length<20&&Math.random()<.2)
       spray.push({x:d.x,y:d.y,t:0});
      drops[i]=spawn();
    }
   }
   for(let g=0;g<3;g++){
    ctx.beginPath();ctx.lineWidth=g===2?1.25:1;ctx.strokeStyle=['#e4f5f834','#d4ecfc56','#e6f6f77a'][g];
    for(const d of drops)if(d.group===g){ctx.moveTo(d.x,d.y);ctx.lineTo(d.x-d.wind*d.len/d.speed,d.y-d.len);}
    ctx.stroke();
   }
   ctx.lineWidth=1;ctx.beginPath();
   spray=spray.filter(p=>{p.t+=dt;if(p.t>.18)return false;const size=1+p.t*25;ctx.moveTo(p.x-size,p.y-2);ctx.lineTo(p.x,p.y);ctx.lineTo(p.x+size,p.y-1);return true;});
   ctx.strokeStyle='#c4e0eb60';ctx.stroke();start();
  }
  function start(){if(on&&!frame&&!document.hidden&&!reduced.matches)frame=requestAnimationFrame(draw);}
  function stop(){if(frame)cancelAnimationFrame(frame);frame=0;last=0;ctx.clearRect(0,0,width,height);spray=[];}
  function set(next,intensity=1){density=intensity;if(on===next)return;on=next;canvas.hidden=!on||reduced.matches;
   if(on){make();start();}else stop();
  }
  const visibility=()=>{canvas.hidden=!on||reduced.matches;if(document.hidden||reduced.matches)stop();else if(on){make();start();}};
  document.addEventListener('visibilitychange',visibility);reduced.addEventListener('change',visibility);
  return {set,resize};
 }
 return weather;
})();

export default mod;
