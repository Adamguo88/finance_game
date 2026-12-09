// The map is a reference, not a second movement control. The existing 地點
// menu is still the accessible, full-size destination picker.
const minimapName=k=>typeof nameOf==='function'?nameOf(k):places[k].n;
const minimapTones={water:'#4d9fbc',bridge:'#d6a26b',road:'#d7c796',flowers:'#90ac62',grass:'#77965d',alt:'#7e9e66'};
let miniMapUi=null;
function minimapCells(){
 const paths={};
 for(let y=0;y<GY;y++)for(let x=0;x<GX;x++){
  const terrain=mapTerrain(x,y);
  const kind=passable(x,y)||terrain==='water'?terrain:
   mapTrunks.has(x+','+y)?'tree':Object.values(mapPlots).some(plot=>mapInside(x,y,plot))?'plot':'roof';
  paths[kind]=(paths[kind]||'')+'M'+x+' '+y+'h1v1h-1z';
 }
 return paths;
}
function initMinimap(){
 const panel=document.getElementById('minimap');if(!panel||miniMapUi?.panel===panel)return;
 const colors={...minimapTones,tree:'#345f45',roof:'#a46c51',plot:'#a59768'};
 const cells=Object.entries(minimapCells()).map(([id,d])=>'<path fill="'+colors[id]+'" d="'+d+'"/>').join('');
 const plots=Object.entries(mapPlots).map(([k,{x,y,w,h}])=>'<rect data-mini-plot="'+k+'" x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="none"/>').join('');
 const markers=Object.entries(mapSlots).map(([k,{x,y}])=>'<g class="mini-marker" data-mini-slot="'+k+'" transform="translate('+(x+.5)+' '+(y+.5)+')"><path d="M0 -.72L.72 0 0 .72 -.72 0Z"><title>'+places[k].n+'</title></path></g>').join('');
 panel.innerHTML='<button class="mini-toggle" type="button" aria-controls="minimap-body"><span aria-hidden="true" class="mini-icon">▦</span>小地圖<span aria-hidden="true" class="mini-arrow">▾</span></button><div class="mini-body" id="minimap-body"><svg role="img" aria-label="溪谷小鎮地圖" viewBox="0 0 '+GX+' '+GY+'"><g shape-rendering="crispEdges">'+cells+plots+'</g>'+markers+'<g class="mini-player" aria-hidden="true"><circle r=".93"/><circle r=".47"/></g></svg><p class="mini-caption"><span><i class="mini-you"></i>你</span><span><i class="mini-spot"></i>地點</span><span class="mini-destination" hidden></span></p></div>';
 const toggle=panel.querySelector('button'),body=panel.querySelector('#minimap-body');
 const small=window.matchMedia('(max-width: 600px), (max-height: 460px)');
 let preference=null;
 const setOpen=value=>{toggle.setAttribute('aria-expanded',String(value));body.hidden=!value;};
 setOpen(!small.matches);
 toggle.onclick=()=>{preference=body.hidden;setOpen(preference);};
 const responsive=e=>{if(preference===null)setOpen(!e.matches);};
 small.addEventListener?.('change',responsive);
 miniMapUi={panel,player:body.querySelector('.mini-player'),image:body.querySelector('svg'),destination:body.querySelector('.mini-destination'),slots:Object.fromEntries(Object.keys(mapSlots).map(k=>[k,body.querySelector('[data-mini-slot="'+k+'"]')])),plots:Object.fromEntries(Object.keys(mapPlots).map(k=>[k,body.querySelector('[data-mini-plot="'+k+'"]')])),position:'',target:undefined,lotSignature:''};
}
function paintMinimap(s,p,walkTo){
 const u=miniMapUi;if(!u||!Array.isArray(p))return;
 const position=p.join(','),target=Object.hasOwn(mapSlots,walkTo)?walkTo:null;
 if(u.position!==position){u.position=position;u.player.setAttribute('transform','translate('+(p[0]+.5)+' '+(p[1]+.5)+')');}
 if(u.target!==target){
  if(u.target)u.slots[u.target].removeAttribute('data-target');
  u.target=target;
  if(target)u.slots[target].setAttribute('data-target','true');
  u.destination.hidden=!target;
  u.destination.textContent=target?'→ '+minimapName(target):'';
  u.image.setAttribute('aria-label',target?'溪谷小鎮地圖，前往'+minimapName(target):'溪谷小鎮地圖');
 }
 const plotColors={land:'#c6a275',prep:'#bf824a',build:'#be7044',ready:'#94705a'};
 const low=s?.lots?.low?.stage||'',high=s?.lots?.high?.stage||'';
 const lotSignature=low+'|'+high;
 if(u.lotSignature!==lotSignature){u.lotSignature=lotSignature;u.plots.low.setAttribute('fill',plotColors[low]||'none');u.plots.high.setAttribute('fill',plotColors[high]||'none');}
}
