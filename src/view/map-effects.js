/** Transparent Pixi layer. The HTML world remains responsible for interaction and camera geometry. */
export function createMapEffects(map, title, buildings, terrain, width, height) {
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const bakery=buildings.find(b=>b.key==='bread');
 const garage=buildings.find(b=>b.key==='shop');
 const market=buildings.find(b=>b.key==='market');
 let app, pending=false, unavailable=false, contextLost=false;
 let left=0, top=0, unit=1, vw=1, vh=1, t=0;
 const stops=[[4.6,10.6],[12.85,9.15],[14.7,11.2],[20.65,11.2],[7.7,13.2]];
 const streams=[];
 for(let y=0;y<height;y++)for(let x=0;x<width;x++){
  if(terrain(x,y)==='water'&&(x+y)%2===0)streams.push([x+.32,y+.22,((x*37+y*11)%61)/61]);
 }
 const at=(b,x,y)=>[b.x+x/116*b.w,b.y+y/69*b.h];
 const shouldRun=()=>!reduced.matches&&!document.hidden&&!title.open;
 async function refresh(){
  if(!shouldRun()||contextLost){
   app?.stop();
   if(app)app.canvas.hidden=true;
   return;
  }
  if(app){app.canvas.hidden=false;app.start();return;}
  if(pending||unavailable)return;
  pending=true;
  try {
   const {Application, Graphics}=await import('pixi.js');
   const renderer=new Application();
   await renderer.init({
    preference:'webgl', width:vw, height:vh, resolution:Math.min(devicePixelRatio||1,1.5),
    autoDensity:true, backgroundAlpha:0, autoStart:false, powerPreference:'low-power',
   });
   const make=(draw)=>{const g=new Graphics();draw(g);renderer.stage.addChild(g);return g;};
   const puff=Array.from({length:4},()=>make(g=>g.rect(-3,-2,6,5).fill(0xf5ecd2)
      .rect(-5,-1,4,3).fill(0xeae9d8).rect(0,-4,3,3).fill(0xfff6dd)));
   const flags=[[29,13,0xf5c568],[49,9,0xec8c78],[69,9,0x9ad2a7]].map(([x,y,color])=>{
    const g=make(g=>g.poly([0,0,.55,-.055,.36,.5]).fill(color));
    return {g,anchor:at(market,x,y),sx:market.w*16/116,sy:market.h*16/69};
   });
   const glints=streams.map(()=>make(g=>g.rect(0,0,1.1,.045).fill(0xaee4da).rect(.19,.095,.72,.025).fill(0xcbe8dc)));
   const fireflies=stops.map(()=>make(g=>g.rect(-.035,-.065,.07,.13).fill(0xffdf88)
     .rect(-.075,-.03,.15,.06).fill(0xffd292).rect(-.027,-.027,.054,.054).fill(0xfff3be)));
   const workLamp=make(g=>g.rect(0,0,1,.095).fill(0xffeca5));
   const visible=(x,y,extra)=>x>=-extra&&x<=vw+extra&&y>=-extra&&y<=vh+extra;
   const put=(g,x,y,alpha,sx=1,sy=sx)=>{
    const px=left+x*unit, py=top+y*unit;
    g.visible=alpha>.02&&visible(px,py,unit);
    if(g.visible){g.position.set(Math.round(px),Math.round(py));g.alpha=alpha;g.scale.set(sx*unit,sy*unit);}
   };
   const [bx,by]=at(bakery,82,8);
   const [gx,gy]=at(garage,32,29);
   renderer.ticker.maxFPS=30;
   renderer.ticker.add(tick=>{
    t=(t+tick.deltaMS/1000)%180;
    puff.forEach((p,i)=>{
     const phase=(t/2.4+i/4)%1;
     put(p,bx+phase*.59,by-phase*.85,.91*Math.sin(phase*Math.PI),.017+phase*.02);
    });
    flags.forEach(({g,anchor:[x,y],sx,sy},i)=>{
     const sway=t*4.2+i*.64;
     put(g,x,y,1,sx,sy*(.82+.18*Math.cos(sway)));
     g.skew.x=.43*Math.sin(sway);
    });
    put(workLamp,gx,gy,.25+.45*(.5+.5*Math.sin(t*3)),garage.w*33/116,garage.h*.48);
    streams.forEach(([x,y,offset],i)=>{
     const phase=(t/3+offset)%1;
     put(glints[i],x,y+phase*.48,.64*Math.sin(phase*Math.PI),.47+.14*phase);
    });
    stops.forEach(([x,y],i)=>{
     const phase=t*1.6+i*2.17;
     put(fireflies[i],x+Math.sin(phase)*.36,y+Math.cos(phase*.81)*.29,.32+.62*(.5+.5*Math.sin(phase*1.78)),1.3);
    });
   });
   renderer.canvas.className='map-pixi-effects';
   renderer.canvas.setAttribute('aria-hidden','true');
   renderer.canvas.addEventListener('webglcontextlost',()=>{
    contextLost=true; map.classList.remove('pixi-scene-ready'); refresh();
   });
   renderer.canvas.addEventListener('webglcontextrestored',()=>{
    contextLost=false; map.classList.add('pixi-scene-ready'); refresh();
   });
   map.append(renderer.canvas);
   app=renderer;
   app.renderer.resize(vw,vh);
   map.classList.add('pixi-scene-ready');
   refresh();
  } catch {
   unavailable=true; // Existing DOM world and CSS facade effects remain usable without WebGL.
  } finally {
   pending=false;
  }
 }
 reduced.addEventListener('change',refresh);
 document.addEventListener('visibilitychange',refresh);
 new MutationObserver(refresh).observe(title,{attributes:true,attributeFilter:['open']});
 refresh();
 return {
  resize(w,h){
   vw=Math.max(1,w);vh=Math.max(1,h);
   app?.renderer.resize(vw,vh);
  },
  sync(x,y,tile){
   left=Math.round(x);top=Math.round(y);unit=tile;
  },
 };
}
