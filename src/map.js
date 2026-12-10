'use strict';
// Original 溪谷小鎮 tile sprites and facades, adapted for the sandbox.
// Tile sprites use the original pixel-grid method; larger scene portraits live separately.
const looks={
 player:{skin:'#eabe93',shade:'#bc835f',hair:'#283637',coat:'#527c95',trim:'#d7d9bc'},
 mother:{skin:'#e3b28b',shade:'#af785e',hair:'#776f6c',coat:'#95677e',trim:'#e6bc93'},
 agent:{skin:'#dcab83',shade:'#a67455',hair:'#232b31',coat:'#36584a',trim:'#efba70'},
 broker:{skin:'#efbc98',shade:'#c68b6d',hair:'#492f28',coat:'#4b6b97',trim:'#c2d3ca'},
 neighbor:{skin:'#d09575',shade:'#9b654b',hair:'#382d27',coat:'#ba775a',trim:'#f7d88f'},
 doctor:{skin:'#dfbea7',shade:'#aa785f',hair:'#44484a',coat:'#f2e7ce',trim:'#6f898a'},
 clerk:{skin:'#eaba96',shade:'#a77963',hair:'#43313f',coat:'#c87f72',trim:'#eddab8'},
 service:{skin:'#e5bb9b',shade:'#a67859',hair:'#263539',coat:'#4a7790',trim:'#bbdce1'},
 claims:{skin:'#dbb494',shade:'#aa7e67',hair:'#414640',coat:'#69777b',trim:'#efce94'},
 legal:{skin:'#e9bc97',shade:'#ae8868',hair:'#332d32',coat:'#45444f',trim:'#d2d3d4'},
 mediator:{skin:'#d4a681',shade:'#966849',hair:'#55504e',coat:'#a58f6e',trim:'#dfbe84'},
 bookkeeper:{skin:'#ddad83',shade:'#ab795a',hair:'#373d37',coat:'#ded4b6',trim:'#88a396'},
};
const patterns={
 front:['....HHHH....','...HTTTHH...','..HHHHHHHH..','..HSSSSSSH..','..HSESESSH..','..HSSASSSH..','...SSSSSS...','...TTTTTT...','..OOTTTOOO..','..OOTTTOOO..','..SOCCCOOS..','...CCCCC....','...DDDDD....','...DD.DD....','..HHH.HHH...'],
 side:['....HHHH....','...HTTTTH...','..HHHHHHHH..','..HSSSSSHH..','..HSESSSHH..','...SSASSHH..','...SSSSSH...','...TTTTTT...','...OTTOOO...','...OTTOOO...','...OSOCCO...','...CCCCCO...','...DDDDD....','...DD.DD....','..HHH.HHH...'],
 back:['....HHHH....','...HTTTHH...','..HHHHHHHH..','..HHHHHHHH..','..HHHHHHHH..','..HHAHHHHH..','...HHHHHH...','...TTTTTT...','..OOOOOOOO..','..OOCCCOOO..','..SOCCCOOS..','...CCCCC....','...DDDDD....','...DD.DD....','..HHH.HHH...']};
const palette=c=>({H:c.hair,T:c.trim,S:c.skin,A:c.shade,O:c.coat,C:'#304747',D:'#273941',E:'#263332'});
const blocks=(rows,colors)=>rows.map((r,y)=>[...r].map((p,x)=>colors[p]?'<path fill="'+colors[p]+'" d="M'+x+' '+y+'h1v1h-1z"/>':'').join('')).join('');
function sprite(id,dir='down'){
 const c=looks[id]??looks.player,k=dir==='up'?'back':dir==='left'||dir==='right'?'side':'front';
 return '<svg viewBox="0 0 12 16" class="sprite '+(dir==='right'?'flip':'')+'" aria-hidden="true" shape-rendering="crispEdges"><path d="M2 14h8v2H2z" fill="#20322b" opacity=".30"/>'+blocks(patterns[k],palette(c))+'</svg>';
}
const facades={
 home:`<path fill="#334b46" d="M14 55h88v10H14z"/><path fill="#bf9672" d="M25 32h58v27H25zM79 42h19v17H79z"/>
 <path fill="#324d4d" d="M9 33 41 13 68 29 83 23 103 42H76V37H9z"/>
 <path fill="#739086" d="m13 32 28-17 29 17zm58 1 12-7 16 14H76z"/>
 <path fill="#4a6964" d="M18 31h46v3H18zM27 25h28v2H27z"/>
 <path fill="#694738" d="M35 41h16v17H35zm31 0h11v18H66z"/>
 <path class="window-glow" fill="#efd39a" d="M38 44h10v9H38z"/>
 <path stroke="#5e5745" d="M43 44v9m-5-5h10"/>
 <path fill="#e0b588" d="M64 58h16v3H64zm-3 3h22v2H61z"/>
 <path fill="#496747" d="M17 52h10v8H17zm66-1h11v8H83z"/><path fill="#dc9076" d="M18 51h3v3h-3zm68 0h4v3h-4z"/>`,
 bread:`<path fill="#4b3633" d="M12 34h92v28H12z"/><path fill="#e2b784" d="M17 34h82v25H17z"/>
 <path fill="#704938" d="M76 26V10h13v16z"/><path fill="#bf8c6b" d="M74 8h17v4H74z"/>
 <path fill="#935340" d="M11 34v-8h9v-7h15v-5h28v5h16v7h21v8z"/>
 <path fill="#bb7552" d="M21 24h59v3H21zm-9 6h86v3H12z"/>
 <path fill="#55362b" d="M20 36h78v5H20zM22 46h34v13H22zm49-5h16v19H71z"/>
 <path class="window-glow" fill="#f5d38a" d="M25 48h28v8H25z"/>
 <path fill="#d39354" d="M29 52h7v4h-7zm13-2h7v6h-7z"/>
 <path fill="#fff0bf" d="M36 27v-4h5v-3h17v3h5v4l-3 3H39z"/>
 <path stroke="#b17947" stroke-width="2" d="m43 21 3 6m3-7 3 6m3-5 3 5"/>
 <g fill="#f6e9c8" pointer-events="none"><path class="facade-smoke" d="M79 7V4h2V2h6v2h3v3h-3v2h-6V7z"/><path class="facade-smoke late" d="M79 7V4h2V2h6v2h3v3h-3v2h-6V7z"/></g>`,
 shop:`<path fill="#454746" d="M4 47h108v17H4z"/><path fill="#85877d" d="M11 44h93v13H11z"/>
 <path fill="#684640" d="M8 15h68v8h34v30H8z"/><path fill="#b2785e" d="M10 20h94v7H10zm0 10h8v23h-8zm72 0h22v23H82z"/>
 <path fill="#303f3e" d="M18 30h64v25H18z"/><path fill="#6a7c73" d="M20 32h60v17H20z"/>
 <path fill="#4a5d58" d="M20 35h60v2H20zm0 6h60v2H20zm0 6h60v2H20z"/>
 <path fill="#b4d0b6" d="M89 34h10v8H89z"/>
 <path stroke="#ffde97" stroke-width="2" d="M7 57h3m5 0h9m50 0h9m5 0h9"/>
 <path fill="#f1cc8b" d="m47 20 5-3 2 3-4 2 1 2 4-1v3l-5 2-2-1-9 5-2-4 10-5z"/>
 <path class="facade-garage-lamp" fill="#ffe194" d="M31 29h35v3H31z"/><path fill="#413b37" d="M96 45h7v9h-7z"/>`,
 market:`<path fill="#6e6951" d="M8 29h100v34H8z"/><path fill="#c9ad7d" d="M12 34h92v25H12z"/>
 <path fill="#77614d" d="M14 31h3v25h-3zm24 0h3v25h-3zm13 4h3v21h-3zm22-1h3v22h-3zm14-3h3v24h-3zm14 0h3v24h-3z"/>
 <path fill="#914e48" d="M7 33V26l10-11h17l10 11v7z"/><path fill="#ebc08d" d="M14 33v-7l8-11h6l-1 11v7zm16 0v-7l2-11h3l7 11v7z"/>
 <path fill="#40645d" d="M43 39v-8l10-11h19l10 11v8z"/><path fill="#c7d6a0" d="M51 39v-8l7-11h5l-1 11v8zm16 0v-8l1-11h4l8 11v8z"/>
 <path fill="#9a6947" d="M79 33v-7l10-11h12l10 11v7z"/><path fill="#e9cf8f" d="M86 33v-7l6-11h5l-1 11v7z"/>
 <path fill="#795042" d="M13 45h29v9H13zm36 3h30v9H49zm35-3h23v9H84z"/>
 <path fill="#e0a16b" d="M16 43h6v4h-6zm8-2h6v5h-6zm64 1h6v6h-6z"/><path fill="#779c60" d="M53 44h6v7h-6zm9 1h6v5h-6zm34-2h8v5h-8z"/>
 <path fill="none" stroke="#604d3b" d="M13 19Q56 1 98 14"/>
 <g class="facade-market-flags"><path fill="#f5c568" d="m29 13 9-2-3 10z"/><path fill="#ec8c78" d="m49 9 9-1-4 10z"/><path fill="#9ad2a7" d="m69 9 9 1-6 9z"/></g>`,
 lodge:'<path fill="#334941" d="M11 35 32 12h54l20 23h8v28H4V35z"/><path fill="#e9c098" d="M12 35h92v24H12z"/><path fill="#38574d" d="M10 34 30 9h57l22 25z"/><path fill="#628272" d="M29 13h60v4H29zm-7 8h75v3H22zm-6 7h89v3H16z"/><path fill="#83624a" d="M35 35h4v25h-4zm42 0h4v25h-4z"/><path fill="#e7b971" d="M17 41h14v13H17zm68 0h14v13H85z"/><path fill="#775540" d="M48 39h20v22H48z"/><path fill="#d9ad7f" d="M21 58h75v4H21z"/><path fill="#8f6e4d" d="M19 57h5v9h-5zm71 0h5v9h-5z"/>',
 grocery:'<path fill="#644f4c" d="M4 27h108v36H4z"/><path fill="#d9ad96" d="M8 28h100v30H8z"/><path fill="#93716d" d="M10 10h96v24H10z"/><path fill="#d9b194" d="M23 15h70v12H23z"/><path fill="#684c43" d="M48 17h20v7H48z"/><path fill="#844e47" d="M8 30h100v12H8z"/><path fill="#edcead" d="M9 31h11v11H9zm22 0h11v11H31zm22 0h11v11H53zm22 0h11v11H75zm22 0h11v11H97z"/><path fill="#eae1aa" d="M13 45h28v10H13zm61 0h27v10H74z"/><path fill="#4b5e50" d="M48 42h20v18H48z"/><path fill="#83623f" d="M4 53h12v11H4zm94 0h13v11H98z"/>',
 dealer:`<path fill="#657670" d="M4 42h108v20H4z"/><path fill="#3d5149" d="M8 48h100v11H8z"/>
 <path fill="#355664" d="M7 21 29 10h57l23 11v9H7z"/><path fill="#75a4a4" d="m12 21 19-8h55l19 8z"/><path fill="#c1d4be" d="M11 26h95v4H11z"/>
 <path fill="#294452" d="M10 29h4v19h-4zm45 0h5v19h-5zm47 0h4v19h-4z"/>
 <path fill="#8da691" d="M20 45h28v1H20zm48 0h28v1H68zM12 56h91v2H12z"/>
 <path fill="#394344" d="M19 46v-5h3l4-7h16l4 7h3v7h-5v3h-5v-3H29v3h-5v-3h-5zm46 0v-5h3l4-7h16l4 7h3v7h-5v3h-5v-3H75v3h-5v-3h-5z"/>
 <path fill="#e4a670" d="M21 42h26v4H21zm5-2 2-4h12l3 4z"/><path fill="#a4c2a9" d="M67 42h26v4H67zm5-2 2-4h12l3 4z"/>
 <path fill="#e8e8af" d="M22 43h4v2h-4zm20 0h4v2h-4zm26 0h4v2h-4zm20 0h4v2h-4z"/>`,
 office:`<path fill="#67725a" d="M17 36h82v24H17z"/><path fill="#ddc9a2" d="M22 33h72v24H22z"/>
 <path fill="#426052" d="M14 33 37 19h10V9h22v10h10l23 14z"/><path fill="#829480" d="M26 30 43 21h31l17 9z"/>
 <path fill="#e1c799" d="M50 13h16v13H50z"/><path stroke="#546558" stroke-width="2" d="M58 15v6h4"/>
 <path fill="#708479" d="M33 37h10v13H33zm40 0h10v13H73zm-22 0h14v20H51z"/>
 <path fill="#a08667" d="M24 36h5v22h-5zm20 0h4v22h-4zm24 0h4v22h-4zm19 0h5v22h-5z"/>
 <path fill="#ebd8ae" d="M20 58h75v3H20zm-5 3h85v3H15z"/>`,
 timber:'<path fill="#685640" d="M13 36h90v26H13z"/><path fill="#d1a36d" d="M18 38h79v21H18z"/><path fill="#516f58" d="M14 27h12V20h12V13h40v7h12v7h12v11H14z"/><path fill="#82936d" d="M26 29h64v4H26z"/><path class="window-glow" fill="#f6d59c" d="M24 44h17v8H24zm51 0h17v8H75z"/><path fill="#776044" d="M50 42h16v20H50z"/><path fill="#293d36" d="M53 45h10v13H53z"/>',
 tile:'<path fill="#775c53" d="M9 35h98v28H9z"/><path fill="#bd8c6f" d="M13 37h90v22H13z"/><path fill="#754758" d="M15 27h11v-7h11v-7h41v7h12v7h11v11H15z"/><path fill="#ad6973" d="M27 29h62v4H27z"/><path fill="#c99c79" d="M13 43h89v2H13zm0 8h89v2H13z"/><path class="window-glow" fill="#f5d99b" d="M22 44h16v9H22zm56 0h16v9H78z"/><path fill="#5c514b" d="M48 40h20v22H48z"/><path fill="#415447" d="M52 43h12v16H52z"/>'
};
function building(id){
 if(facades[id])return '<svg viewBox="0 0 116 69" preserveAspectRatio="none" aria-hidden="true" shape-rendering="crispEdges">'+facades[id]+'</svg>';
 if(id==='park')return '<svg viewBox="0 0 116 69" preserveAspectRatio="none" aria-hidden="true" shape-rendering="crispEdges"><path fill="#527652" d="M4 10h108v55H4z"/><path fill="#b2bb83" d="M10 15h96v46H10z"/><path fill="#5f8a61" d="M16 20h84v37H16z"/><path fill="#425449" d="M40 26h38v6h9v15h-9v6H40v-6h-9V32h9z"/><path fill="#7ab0ad" d="M40 30h38v6h7v8h-7v5H40v-5h-6v-8h6z"/><path fill="#d4ce9c" d="M55 17h6v18h8v7H47v-7h8z"/><path fill="#e9d3a4" d="M20 30h10v3H20zm66 0h10v3H86z"/></svg>';
 return '<svg viewBox="0 0 116 69" aria-hidden="true"></svg>';
}
const GX=31,GY=22,SZ=32,WORLD_W=GX*SZ,WORLD_H=GY*SZ;
const mx=x=>(x+.5)*SZ,my=y=>(y+.5)*SZ;
const mapSpawn=[8,9];
const mapSlots={job:{x:5,y:10},market:{x:7,y:14},shop:{x:25,y:7},cover:{x:12,y:7},low:{x:16,y:15},high:{x:27,y:13},hall:{x:25,y:13},dealer:{x:22,y:4},garage:{x:17,y:7}};
const mapBuildings=[
 ['bread',3,6,5,4],['market',4,15,7,5],['market',23,3,6,4,'shop'],
 ['office',10,3,6,4],['office',23,14,6,5],['lodge',3,1,5,4],
 ['grocery',1,12,4,2],['dealer',22,0,7,3],['timber',13,12,2,3],
 ['shop',16,3,2,4],['home',13,19,4,2],['tile',22,18,2,2],
];
const mapPlots={low:{x:15,y:11,w:3,h:4},high:{x:26,y:10,w:4,h:3}};
const mapTreeCoordinates=[[0,0],[1,2],[2,0],[8,0],[9,2],[16,1],[17,0],[20,0],[22,1],[25,0],[29,1],[30,0],[1,7],[1,12],[2,14],[0,16],[1,19],[2,21],[12,21],[14,20],[16,19],[17,21],[21,20],[22,21],[29,20],[30,21],[30,13],[21,12],[15,13],[12,15],[20,10],[21,9],[0,21],[16,10],[9,0],[9,1],[10,0],[10,1],[11,0],[11,1],[12,0],[12,1],[13,0],[13,1]];
const mapLamps=[[5,11],[11,7],[13,8],[16,8],[20,8],[24,7],[28,8],[7,13],[11,16],[15,16],[17,17],[20,16],[23,13],[28,20]];
const mapProps=[[2,10,'bed'],[8,4,'bench'],[9,7,'barrel'],[14,7,'crate'],[27,7,'bed'],[3,15,'crate'],[11,15,'crate'],[17,11,'reeds'],[20,11,'reeds'],[17,14,'reeds'],[21,15,'bench'],[24,12,'bed'],[29,15,'bed'],[23,19,'bench'],[8,20,'barrel']];
const mapInside=(x,y,box)=>x>=box.x&&x<box.x+box.w&&y>=box.y&&y<box.y+box.h;
const mapInteriors=mapBuildings.map(b=>({x:b[1],y:b[2],w:b[3],h:b[4]}));
const mapTrees=mapTreeCoordinates.filter(([x,y])=>!Object.values(mapSlots).some(p=>p.x===x&&p.y===y)&&!Object.values(mapPlots).some(p=>mapInside(x,y,p))&&!mapInteriors.some(b=>mapInside(x,y,b)));
const mapTrunks=new Set(mapTrees.map(x=>x.join()));
const mapStands=['mother','neighbor','clerk','agent','service','broker','bookkeeper','mediator','doctor'];
function mapTerrain(x,y){
 if(x===18||x===19)return [8,9,16,17].includes(y)?'bridge':'water';
 if(x>=20&&x<=21&&y>=6&&y<=7||x>=14&&x<=16&&y===18||y===8||y===9||y===16||y===17||x>=11&&x<=13&&y>5&&y<19||x>=24&&x<=26&&y>6&&y<15||x>=4&&x<=6&&y>3&&y<15||x>=6&&x<=8&&y===14)return 'road';
 return (x*11+y*7)%13===3?'flowers':(x+y)%2?'alt':'grass';
}
function passable(x,y){return x>=0&&x<GX&&y>=0&&y<GY&&mapTerrain(x,y)!=='water'&&!mapTrunks.has(x+','+y)&&!mapInteriors.some(b=>mapInside(x,y,b))&&!Object.values(mapPlots).some(b=>mapInside(x,y,b));}
const steps=[[1,0],[-1,0],[0,-1],[0,1]];
function route(a,b){
 const q=[a],parents=new Map([[a.join(),null]]);
 for(let i=0;i<q.length;i++){
  const p=q[i];if(p.join()===b.join()){const res=[];let n=p;while(parents.get(n.join())){res.unshift(n);n=parents.get(n.join());}return res;}
  for(const z of steps){const n=[p[0]+z[0],p[1]+z[1]],k=n.join();if(passable(...n)&&!parents.has(k)){q.push(n);parents.set(k,p);}}
 }
 return [];
}
function mRect(x,y,w,h,fill){return '<path fill="'+fill+'" d="M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z"/>';}
function tileGround(){
 const colors={grass:'#869f6b',alt:'#88a06e',flowers:'#83a16c',road:'#c9b38a',water:'#558c96',bridge:'#a07e56'}, layers=new Map();
 const r=(c,x,y,w,h)=>layers.set(c,(layers.get(c)||'')+'M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z');
 const top=new Map(), d=(c,x,y,w,h)=>top.set(c,(top.get(c)||'')+'M'+x+' '+y+'h'+w+'v'+h+'h-'+w+'Z');
 for(let y=0;y<GY;y++)for(let x=0;x<GX;x++){
  const type=mapTerrain(x,y),a=x*SZ,b=y*SZ,rng=(x*13+y*37)%19;r(colors[type],a,b,SZ,SZ);
  if(type==='water'){
   d('#659da0',a+2,b+7+rng,12,2);d('#6aa5a2',a+19,b+((rng+14)%28),10,1);
   if(x===18)d('#9ca882',a,b,4,32);else d('#769682',a+29,b,3,32);
  }else if(type==='bridge'){
   for(let i=0;i<SZ;i+=6){d('#705b47',a,b+i,32,2);if(i+2<SZ)d('#ceae79',a,b+i+2,32,2);}
   if(y===8||y===16)d('#695640',a,b,32,3);else d('#695640',a,b+29,32,3);
  }else if(type==='road'){
   d('#b39d79',a+2+rng,b+(rng*7)%29,2,1);d('#d5bf95',a+(rng*5)%27,b+17,3,2);
   for(const [dx,dy,ox,oy,w,h] of [[1,0,29,0,3,32],[-1,0,0,0,3,32],[0,-1,0,0,32,3],[0,1,0,29,32,3]])if(!['road','bridge','water'].includes(mapTerrain(x+dx,y+dy)))d('#bda47b',a+ox,b+oy,w,h);
  }else{
   d('#778e62',a+4+rng,b+(rng*3)%29,4,2);d('#75935e',a+5,b+23+rng%5,2,3);
   if(type==='flowers'){d('#e0c581',a+9,b+17,3,3);d('#dca180',a+15,b+22,3,2);d('#e7d3ac',a+24,b+11,2,2);}
  }
 }
 return [...layers,...top].map(([c,path])=>'<path fill="'+c+'" d="'+path+'"/>').join('');
}
function townFacade(key,x,y,w,h){return building(key).replace('<svg ','<svg x="'+x*SZ+'" y="'+y*SZ+'" width="'+w*SZ+'" height="'+h*SZ+'" ');}
function townActor(id,x,y,w=23,h=30,direction='down'){return sprite(id,direction).replace('<svg ','<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" ');}
function townTree(x,y,i){
 return '<g transform="translate('+(x*32)+' '+(y*32)+')"><path d="M2 27h28v4H2z" fill="#354b3766"/><path d="M13 18h5v11h-5z" fill="#795d42"/><path d="M5 12h3V6h5V3h8v4h5v5h4v10h-5v3H9v-4H4z" fill="#3b6549"/><path d="M7 14h4V8h5V6h6v4h4v9h-4v3H10v-4H7z" fill="'+['#598455','#709056','#638b69'][i%3]+'"/><path d="M10 13h3V9h6v3h-3v3h-6z" fill="#90aa6766"/></g>';
}
function propArt(x,y,k){
 const q={bench:'<path fill="#725943" d="M4 11h25v4H4zm2 8h21v5H6zm-2 5h3v5H4zm21 0h3v5h-3z"/><path fill="#a98861" d="M5 15h23v4H5z"/>',barrel:'<path fill="#836344" d="M9 9h14v2h3v16h-3v2H9v-2H6V11h3z"/><path fill="#c4915f" d="M10 10h12v18H10z"/><path fill="#566250" d="M7 15h18v2H7zm0 8h18v2H7z"/>',crate:'<path fill="#8c6849" d="M6 13h20v17H6z"/><path fill="#c79e64" d="M8 15h16v12H8z"/><path stroke="#937553" stroke-width="2" d="m9 16 13 10m0-10L9 26"/>',reeds:'<path fill="#607a52" d="M7 24h3V13H7zm7 3h3V9h-3zm9-4h3V11h-3z"/><path fill="#c0b66d" d="M6 12h4v4H6zm7-5h4v5h-4zm9 3h4v5h-4z"/>',bed:'<path fill="#5c7c51" d="M5 20h25v9H5z"/><path fill="#eab47a" d="M7 17h4v5H7zm10 4h4v4h-4zm7-6h4v6h-4z"/><path fill="#d98876" d="M12 14h5v6h-5zm10 8h5v5h-5z"/>'};
 return '<g transform="translate('+x*32+' '+y*32+')">'+q[k]+'</g>';
}
function mapLamp(x,y,i){const a=mx(x),b=my(y);return '<circle class="town-lamp" cx="'+a+'" cy="'+(b-8)+'" r="12" fill="#ffcf74" opacity=".15"/><path d="M'+(a-1.5)+' '+(b-9)+'h3v18h-3z" fill="#5c4c3f"/><path d="M'+(a-5)+' '+(b-11)+'h10v7h-10z" fill="'+(i%3?'#dec782':'#f3d88e')+'" stroke="#745a3b"/>';}
function estateTower(kind,x,y,w,h,level){
 const colors={office:['#586f71','#91a69a','#abc5b6','#d5bc83'],tower:['#524a6d','#8d829e','#bfb1cf','#d8c697'],development:['#5a6749','#9a9b6d','#cfca9a','#e5c273']};
 const [edge,frame,wall,light]=colors[kind],top=y+(kind==='office'?h*.25:5),base=y+h-13, tall=base-top;
 const rect=(a,b,c,d,e)=>mRect(Math.round(a),Math.round(b),Math.round(c),Math.round(d),e);
 let g=rect(x+4,base,w-8,7,'#66755d');
 const stack=(a,b,c,d,columns)=>{
  const floors=Math.max(1,Math.floor((d-16)/12));
  g+=rect(a,b,c,d,edge)+rect(a+3,b+5,c-6,d-8,wall)+rect(a,b+1,c,4,frame)+rect(a+c-9,b+3,7,d-5,frame);
  for(let i=0;i<floors;i++)for(let j=0;j<columns;j++){
   const px=a+8+j*(c-20)/columns,py=b+11+i*12;
   g+=rect(px,py,Math.min(8,(c-21)/columns-2),6,i%3===1?light:edge);
  }
  g+=rect(a+c/2-4,b+d-13,8,13,edge)+rect(a-2,b+d-3,c+4,3,frame);
 };
 if(kind==='development'){
  stack(x+4,top+19,w*.34,tall-19,2);stack(x+w*.65,top+13,w*.32,tall-13,2);
  stack(x+w*.26,top+4,w*.49,tall-4,3);
  g+=rect(x+w*.33,top+1,w*.35,6,'#6e965d');
 }else if(kind==='tower'){
  stack(x+6,top+19,w-12,tall-19,3);stack(x+w*.23,top+2,w*.56,tall-2,3);
  g+=rect(x+w*.5,top-4,3,14,edge)+rect(x+w*.47,top-2,11,2,light);
 }else{
  stack(x+6,top+4,w-12,tall-4,5);g+=rect(x+13,top,w-25,6,frame)+rect(x+22,top+1,w-44,3,edge);
 }
 if(level>1)g+=rect(x+12,base-3,w-24,3,'#f5de95')+rect(x+w-16,top+8,8,7,'#f5de95');
 return g;
}
function markedLot(s,k){
 const b=mapPlots[k],p=s.lots[k],x=b.x*SZ,y=b.y*SZ,w=b.w*SZ,h=b.h*SZ;
 const kind=['office','tower','development'].includes(p.kind)?p.kind:'house';
 const level=Math.max(0,Number(p.level)||0);
 let result='<g data-estate="'+k+'" data-kind="'+kind+'" data-level="'+level+'" data-stage="'+p.stage+'"><path d="M'+(x+2)+' '+(y+2)+'h'+(w-4)+'v'+(h-4)+'h-'+(w-4)+'Z" fill="'+(k==='low'?'#b3a883':'#a3ab76')+'" stroke="#7d795e" stroke-width="2" stroke-dasharray="5 3"/>';
 if(p.stage==='ready'||p.stage==='transferred'){
  if(k==='high'&&s.store?.state==='ready'){
   result+=townFacade('market',b.x,b.y,b.w,b.h);
   result+='<g data-map-storefront>'+mRect(x+12,y+Math.floor(h*.54),w-24,12,'#964433');
   for(let a=x+14;a<x+w-13;a+=18)result+=mRect(a,y+Math.floor(h*.54),9,12,'#f3cb87');
   result+=mRect(x+10,y+h-20,14,4,'#cc9f63')+mRect(x+12,y+h-16,3,10,'#7c573d')+mRect(x+19,y+h-16,3,10,'#7c573d')+mRect(x+w-26,y+h-20,13,4,'#cc9f63')+mRect(x+w-24,y+h-16,3,10,'#7c573d')+mRect(x+w-17,y+h-16,3,10,'#7c573d')+'</g>';
  }else result+=kind==='house'?townFacade(level>1?'lodge':k==='low'?'tile':'home',b.x,b.y,b.w,b.h):estateTower(kind,x,y,w,h,level);
  if(p.tenant||p.stage==='transferred')result+=mRect(x+w-16,y+h-22,10,13,'#d8c57c')+mRect(x+w-12,y+h-21,3,4,'#65866a');
 }else if(p.stage==='prep'||p.stage==='build'){
  result+=mRect(x+12,y+h-41,w-24,24,'#8d7255')+mRect(x+15,y+h-41,w-30,20,'#a58c65');
  for(let a=x+16;a<x+w-8;a+=16)result+=mRect(a,y+16,4,h-31,'#b8915b');
  result+=mRect(x+13,y+18,w-26,4,'#d0ae71')+mRect(x+13,y+43,w-26,5,'#d0ae71');
 }else{
  for(let a=x+8;a<x+w-10;a+=15)result+=mRect(a,y+h-22,4,3,'#827e64');
  result+=mRect(x+10,y+h-28,3,21,'#946f4f')+mRect(x+5,y+h-29,20,11,p.stage==='land'?'#d3cba1':'#e7cd8b');
 }
 if(p.damage)result+='<path d="M'+(x+2)+' '+(y+h-20)+'q20-13 40 0t40 0h'+Math.max(0,w-84)+'v17H'+(x+2)+'z" fill="#65a6b0" opacity=".81"/>';
 const zone={works:'分區施工',paused:'分區待驗',active:'新區出租'}[p.district?.phase];
 const label=p.stage==='transferred'?'已轉手':p.listing?'整棟待售':p.upgrade?'升級施工中':zone;
 if(label){result+='<g data-estate-sign><path d="M'+(x+9)+' '+(y+h-18)+'h50v13h-50Z" fill="#ffebbb" stroke="#675641"/><text x="'+(x+34)+'" y="'+(y+h-9)+'" text-anchor="middle" fill="#594633" font-size="8" font-weight="700">'+label+'</text></g>';}
 return result+'</g>';
}
const mapStaticGround=tileGround();
const mapStaticProps=mapProps.map(a=>propArt(...a)).join('');
const mapStaticTrees=mapTrees.map(([x,y],i)=>townTree(x,y,i)).join('');
const mapStaticLamps=mapLamps.map(([x,y],i)=>mapLamp(x,y,i)).join('');
const mapStaticBuildings=mapBuildings.filter(b=>b.length===5).map(a=>townFacade(...a)).join('');
const mapNpcArt=Object.keys(mapSlots).map((k,i)=>{const v=mapSlots[k];return '<g class="town-npc" data-map-npc="'+k+'">'+townActor(mapStands[i],mx(v.x)-13,my(v.y)-19,25,34)+'</g>';}).join('');
const mapLifePairs=[
 ['mother',[8,8],[11,8]],['neighbor',[15,8],[12,8]],
 ['broker',[16,17],[22,16]],['clerk',[22,7],[28,8]],
 ['bookkeeper',[8,14],[12,17]],['mediator',[27,9],[25,12]]
];
const mapLifePlans=mapLifePairs.map(([id,a,b])=>({id,a,b,path:[a,...route(a,b)]}));
const mapTalks=[
 ['早市開張了。','我去看看。'],['你今天有空嗎？','晚點再聊。'],
 ['過橋小心。','我帶了傘。'],['雨還沒停呢。','先去屋簷下。'],
 ['晚上好。','晚點回家。'],['路燈亮了。','明天見。']
];
function townLifeArt(){
 return '<g class="town-life" data-town-life aria-hidden="true" pointer-events="none">'+mapLifePlans.map(({id,a},i)=>
  '<g data-walker="'+i+'" transform="translate('+mx(a[0])+' '+my(a[1])+')">'+townActor(id,-10,-19,21,28)+
   '<path data-umbrella visibility="hidden" d="M-12-12v-4h2v-3h5v-3H6v2h4v3h2v5z" fill="'+['#ba715d','#76a5a5','#bfa35f'][i%3]+'" stroke="#eee3b0" stroke-width="1"/>'+
   '<g data-town-say visibility="hidden"><path d="M-32-43h64v15H4l-4 4-4-4h-28z" fill="#fff6dc" stroke="#736248"/><text x="0" y="-32" font-size="8" font-weight="750" text-anchor="middle" fill="#453a2c"></text></g></g>').join('')+'</g>';
}
const mapLifeNodes=new WeakMap();
function townLifeFrame(svgOrWorld,s,ms){
 const svg=svgOrWorld?.matches?.('svg')?svgOrWorld:svgOrWorld?.querySelector?.('svg');
 if(!svg||!s||!Number.isFinite(ms))return;
 if(typeof document!=='undefined'&&document.hidden)return;
 let graph=mapLifeNodes.get(svg);
 if(!graph){
  graph={at:-Infinity,people:Array.from(svg.querySelectorAll('[data-walker]')).map(g=>{
   const say=g.querySelector('[data-town-say]');
   return {g,say,txt:say.querySelector('text'),umbrella:g.querySelector('[data-umbrella]'),previous:[]};
  })};
  mapLifeNodes.set(svg,graph);
 }
 if(ms-graph.at<83&&ms>=graph.at)return;
 graph.at=ms;
 const hour=((s.t%1440)+1440)%1440, rain=s.weather>s.t, night=hour<330||hour>=1260;
 const reduce=typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
 const visible=night&&!rain?4:rain?4:6, kind=rain?2:night?4:0;
 const period=21600, groupPhase=ms%period, meeting=!reduce&&groupPhase>=6700&&groupPhase<10400;
 const choice=Math.floor(ms/period)%2;
 const talk=mapTalks[kind+choice];
 const set=(node,attr,value,p,i)=>{if(p[i]!==value){node.setAttribute(attr,value);p[i]=value;}};
 graph.people.forEach((item,i)=>{
  const {g,say,txt,umbrella,previous}=item,plan=mapLifePlans[i], path=plan.path;
  set(g,'visibility',i<visible?'visible':'hidden',previous,0);
  if(i>=visible)return;
  const phase=i<2?groupPhase:(ms+i*2371)%period;
  const a=phase<6100?phase/6100:phase<11600?1:phase<18400?1-(phase-11600)/6800:0;
  const n=Math.max(0,(path.length-1)*a),q=Math.floor(n),start=path[q]??plan.a,end=path[q+1]??start,t=n-q;
  const bob=reduce||t===0?0:Math.round(Math.sin(t*Math.PI)*-2);
  const x=reduce?mx(plan.a[0]):Math.round(mx(start[0])+(end[0]-start[0])*SZ*t);
  const y=reduce?my(plan.a[1]):Math.round(my(start[1])+(end[1]-start[1])*SZ*t)+bob;
  set(g,'transform','translate('+x+' '+y+')',previous,1);
  set(umbrella,'visibility',rain?'visible':'hidden',previous,2);
  set(say,'visibility',i<2&&meeting?'visible':'hidden',previous,3);
  if(i<2&&meeting){if(txt.textContent!==talk[i])txt.textContent=talk[i];set(say,'transform',i===0?'translate(-20 -1)':'translate(24 -16)',previous,4);}
 });
}
function mapArt(s){
 const t=s.t%1440,night=t<300||t>=1230?.32:t<390||t>=1140?.15:0;
 const wet=s.weather>s.t;
 const drops=wet?Array.from({length:97},(_,i)=>'<path class="rain" style="animation-delay:-'+(i*131%1300)+'ms" d="M'+(2+i*157%WORLD_W)+' '+(3+i*167%WORLD_H)+'l-6 13" stroke="#d9f5ff" opacity=".45"/>').join(''):'';
 const owned=typeof mapCarMarker==='function'?mapCarMarker(s):'';
 const shop=townFacade('market',23,3,6,4)+(s.shop.leased?mRect(25*32,6*32+4,29,8,s.shop.damage?'#b67268':'#72976c'):'')+(s.shop.damage?'<path d="M748 220q18-9 39 0t40 0 41 0h44v8H748z" fill="#629ba6" opacity=".8"/>':'');
 return '<svg width="'+WORLD_W+'" height="'+WORLD_H+'" viewBox="0 0 '+WORLD_W+' '+WORLD_H+'" aria-hidden="true" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg" shape-rendering="crispEdges">'+mapStaticGround+mapStaticProps+mapStaticBuildings+shop+markedLot(s,'low')+markedLot(s,'high')+(s.store?.state==='ready'?'<g transform="translate('+(mx(mapSlots.high.x)-19)+' '+(my(mapSlots.high.y)-25)+')"><rect width="43" height="14" rx="3" fill="#813f30"/><text x="21" y="10" text-anchor="middle" font-size="9" fill="#fff9d4">正式店</text></g>':s.relay?.state==='ready'?'<g transform="translate('+(mx(mapSlots.high.x)-16)+' '+(my(mapSlots.high.y)-24)+')"><rect width="32" height="13" rx="2" fill="#28544f"/><text x="16" y="10" text-anchor="middle" font-size="9" fill="#fff9d4">備援店</text></g>':'')+mapStaticTrees+mapStaticLamps+mapNpcArt+owned+townLifeArt()+'<g id="patrons"></g><rect id="dark" width="'+WORLD_W+'" height="'+WORLD_H+'" fill="#1e355b" opacity="'+(night+(wet?.09:0))+'" pointer-events="none"/><g id="drops" pointer-events="none">'+drops+'</g><g id="player">'+townActor('player',-13,-21,26,35)+'</g></svg>';
}
function crowd(n,site='shop'){
 const o=mapSlots[site]??mapSlots.shop;
 return Array.from({length:Math.min(8,n||0)},(_,i)=>'<g class="patron" style="animation-delay:'+i*77+'ms">'+townActor(mapStands[(i+1)%mapStands.length],mx(o.x)+16+i%4*18-45,my(o.y)+19+Math.floor(i/4)*25,17,23)+'</g>').join('');
}
if(typeof module!=='undefined')module.exports={mapSlots,mapSpawn,route,passable,GX,GY,SZ,WORLD_W,WORLD_H,mapArt,townLifeFrame,mapLifePlans};
