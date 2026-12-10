'use strict';
const bagItems=[
 ['meal:riceball','meal','riceball'],['meal:omelet','meal','omelet'],
 ['meal:bento','meal','bento'],['meal:noodles','meal','noodles'],
 ['meal:rice','meal','rice'],['meal:fish','meal','fish'],
 ['stock:am:basic','stock','crate'],['stock:am:premium','stock','crate'],
 ['stock:pm:basic','stock','basket'],['stock:pm:premium','stock','basket'],
 ['work','work','receipt'],['depot-stock','part','crate']
];
const itemPictures={
 commuter:[['#735236','M2 5h12v9H2z'],['#efd08a','M3 6h10v7H3z'],['#fff3cc','M6 7h4v2h2v3H4V9h2z'],['#345c53','M7 9h2v3H7z'],['#c27045','M11 5h2v2h-2z']],
 riceball:[['#edd59b','M6 4h4v2h2v3h2v4H2V9h2V6h2z'],['#faf2cb','M6 5h4v2h2v3h1v2H3V10h1V7h2z'],['#86618a','M6 6h2v2H6zm4 3h2v2h-2z'],['#455e4a','M6 9h4v5H6z']],
 omelet:[['#9b542e','M3 4h9v2h2v6h-2v2H4v-2H2V6h1z'],['#f5ce64','M4 5h8v2h1v4h-2v2H5v-2H3V7h1z'],['#fff39c','M5 7h7v2H5z'],['#bf7747','M5 10h6v1H5z']],
 bento:[['#563b3a','M2 4h12v10H2z'],['#cf8965','M3 5h10v8H3z'],['#fce2ae','M4 6h4v6H4z'],['#803727','M9 6h3v4H9z'],['#557749','M9 11h3v1H9z']],
 noodles:[['#fff0b3','M5 6h8v2H5zM6 4h6v1H6z'],['#c47b36','M3 7h10v3H3z'],['#5a526b','M2 9h12v3h-2v2H4v-2H2z'],['#9a7d9c','M3 10h10v1H3z']],
 rice:[['#8b5548','M4 5h8v2h2v5h-2v2H4v-2H2V7h2z'],['#fff0c5','M4 6h8v2h1v3H3V8h1z'],['#a76340','M5 6h6v1h1v2H4V7h1z'],['#554740','M6 8h1v1H6zm3-1h1v1H9z']],
 fish:[['#648f88','M4 6h8v1h2v5h-2v2H4v-2H2V7h2z'],['#cbdfab','M4 7h8v2h1v2H3V9h1z'],['#f6efc3','M5 8h5v2H5zm5-1h2v1h-2z'],['#608d64','M6 10h4v1H6z']],
 crate:[['#6f492f','M2 5h12v9H2z'],['#b27a45','M3 7h10v6H3z'],['#f3b970','M3 7h10v2H3zm0 3h10v1H3z'],['#83a451','M5 3h2v4H5zm4 1h2v3H9z'],['#e4be73','M12 2h1v1h-1z']],
 basket:[['#43526d','M3 5h10v2h1v5h-2v2H4v-2H2V7h1z'],['#84a6b2','M3 8h10v3h-2v2H5v-2H3z'],['#f5e9b5','M4 5h8v3H4z'],['#96614d','M6 3h4v4H6z']],
 receipt:[['#a18654','M4 3h8v11H4z'],['#fff0bb','M5 2h6v11H5z'],['#998267','M6 5h4v1H6zm0 2h4v1H6z'],['#b8853f','M7 10h3v2H7z']],
 tray:[['#85583a','M2 6h12v7H2z'],['#cc9763','M3 8h10v4H3z'],['#eac084','M4 5h3v4H4zm5 0h3v4H9z']]
};
function itemPicture(icon){
 const d=E('span',{className:'itemSprite'});d.setAttribute('aria-hidden','true');
 d.innerHTML='<svg viewBox="0 0 16 16" shape-rendering="crispEdges">'+itemPictures[icon].map(([fill,p])=>'<path fill="'+fill+'" d="'+p+'"/>').join('')+'</svg>';
 return d;
}
let itemChoice=null, tooltipFor=null;
function inventoryItems(state){
 const entries=new Map();
 for(const m of mealGroups(state)){
  const def=MEALS[m.id];
  const w=modes[def.m];
  if(def.planOnly){
   entries.set('meal:'+m.id,{...m,icon:def.icon,name:def.name,type:'宵夜待售',desc:def.hint+' 普通售價 '+money(def.price)+'／份；有本班配菜時招牌另按現實售出加價。',kind:'meal'});
   continue;
  }
  if(def.special){
   const b=state.stock.find(b=>b.id===m.id&&b.exp===m.exp&&b.n>0&&b.season);
   entries.set('meal:'+m.id,{...m,icon:def.icon,name:def.name,type:'坡地限定菜',kind:'meal',desc:'僅於第 '+(b.season.cycle+1)+' 天坡地'+w.name+'班販售。未賣完打烊報廢。進價 '+money(b.unitCost)+'／份，標價 '+money(def.price)+'／份。'});
   continue;
  }
  entries.set('meal:'+m.id,{...m,icon:m.id,name:def.name,type:def.contract?'合作待售':'待售熟食',desc:def.hint+(def.contract?'':' 供'+w.name+'攤 '+hh(w.start)+'–'+hh(w.end)+' 販售；')+' 進價 '+money(def.cost)+'／份，售價 '+money(def.price)+'／份。',kind:'meal'});
 }
 for(const x of ingredientGroups(state)){
  const premium=x.q==='premium',label=modes[x.m].name;
  entries.set('stock:'+x.m+':'+x.q,{...x,icon:x.m==='am'?'crate':'basket',name:label+(premium?'優選':'普通')+'食材',type:'營業備料',premium,kind:'stock',
    desc:label+'攤使用，不能直接吃。'+(premium?'部分客人願意加價，售價 '+money(premiumPrice(x.m))+'／份。':'一般售價 '+money(modes[x.m].price)+'／份。')});
 }
 const kits=depotStock(state);
 if(kits.length){
  const n=kits.reduce((a,b)=>a+b.n,0),usable=kits.reduce((a,b)=>a+(b.mode==='small'||!state.lots[state.depot.where]?.damage?b.n:0),0);
  entries.set('depot-stock',{n,exp:kits[0].until,kind:'part',unit:'箱',icon:'crate',name:'工坊備件箱',type:'已點收工具材料',desc:'開工時可省一次標準料付款，規格料與工費另計。目前 '+usable+' 箱可用。'+(usable<n?'其餘在受損備件倉。':'已付未點收的不包含在此。')});
 }
 const work=workItem(state),step=state.shift?.step;
 if(work)entries.set('work',{n:1,icon:step===1?'tray':step===2?'basket':'receipt',name:work,type:'差事物品',kind:'work',desc:step===1?'麵包坊交給你的托盤。帶去批發市場分裝。':step===2?'分裝完成。把這批麵包送到河岸攤位。':'交貨已完成。拿回麵包坊結班後才會領薪。'});
 return entries;
}
function tooltipHide(){
 const tip=$('itemTip');
 if(!tip)return;
 if(tooltipFor)tooltipFor.removeAttribute('aria-describedby');
 tooltipFor=null;tip.hidden=true;
}
function tooltipPosition(){
 const box=$('itemTip'),cell=tooltipFor;
 if(!cell?.isConnected){tooltipHide();return;}
 const a=$('action').getBoundingClientRect(),r=cell.getBoundingClientRect();
 if(r.bottom<=a.top||r.top>=a.bottom){tooltipHide();return;}
 const {width,height}=box.getBoundingClientRect();
 const edge=8;
 let left=r.right+9;
 if(left+width>innerWidth-edge)left=r.left-width-9;
 if(left<edge)left=Math.max(edge,Math.min(innerWidth-width-edge,r.left));
 const side=left>=r.right||left+width<=r.left;
 const top=side?r.top:r.bottom+7;
 box.style.left=left+'px';
 box.style.top=Math.max(edge,Math.min(innerHeight-height-edge,side||top+height<=innerHeight-edge?top:r.top-height-7))+'px';
}
const inventoryUnit=x=>x.unit??(x.exp?'份':'件');
function tooltipShow(cell,item){
 const tip=$('itemTip');
 if(menu!=='bag'||bagTab!=='items'||!cell.isConnected)return;
 if(tooltipFor!==cell)tooltipHide();
 tooltipFor=cell;
 tip.replaceChildren(E('small',{textContent:item.type}),E('strong',{textContent:item.name}),
   E('p',{textContent:item.desc}),E('small',{textContent:'持有 '+item.n+' '+inventoryUnit(item)+(item.exp?' · 最早到期：'+moment(item.exp):'')}));
 tip.hidden=false;
 cell.setAttribute('aria-describedby','itemTip');
 tooltipPosition();
}
function itemGridPanel(a){
 const items=inventoryItems(s);
 if(!items.has(itemChoice))itemChoice=null;
 const selected=items.get(itemChoice);
 const board=E('div',{className:'inventoryBoard'});
 const g=toggleGroup('itemGrid','道具格');
 const hint=E('p',{className:'gridHint',textContent:'滑鼠停留可預覽；點選格子查看詳情。'});
 const head=E('div',{className:'inventoryCounter'});
 head.append(E('span',{textContent:'熟食 '+qty(s,null,'ready')+' 份'}),E('span',{textContent:'冰櫃 '+qty(s)+'／72 份'}));
 const cells=[...bagItems,...[...items].filter(([key,item])=>key==='meal:commuter'||(MEALS[item.id]?.special||MEALS[item.id]?.planOnly)).map(([key,item])=>[key,'meal',item.icon])];
 for(const [key] of cells){
  const item=items.get(key);
  if(!item){const d=E('span',{className:'itemSlot emptySlot'});d.setAttribute('aria-hidden','true');g.append(d);continue;}
  const b=E('button',{type:'button',className:'itemSlot filledSlot '+item.kind+(item.premium?' premiumItem':'')});
  b.dataset.key='itemSlot';b.dataset.value=key;
  b.setAttribute('aria-label',item.name+'，持有 '+item.n+' '+inventoryUnit(item));
  b.setAttribute('aria-pressed',String(key===itemChoice));
  b.append(itemPicture(item.icon),E('span',{className:'itemCount',textContent:String(item.n)}));
  if(item.premium)b.append(E('span',{className:'tierMark',textContent:'◆',ariaHidden:'true'}));
  b.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'||e.pointerType==='pen')tooltipShow(b,item);});
  b.addEventListener('pointerleave',()=>{if(tooltipFor===b&&!b.matches(':focus-visible'))tooltipHide();});
  b.addEventListener('focus',()=>{if(b.matches(':focus-visible'))tooltipShow(b,item);});
  b.addEventListener('blur',()=>{if(tooltipFor===b)tooltipHide();});
  b.addEventListener('click',()=>{
   tooltipHide(); itemChoice=key; msg=''; renderPanel();
   $('action').querySelector('.itemDetails')?.scrollIntoView({block:'nearest'});
  });
  g.append(b);
 }
 const left=E('div',{className:'inventorySlots'});left.append(head,g,hint);
 const d=E('section',{className:'itemDetails'+(selected?'':' noItem')});
 d.setAttribute('aria-label','道具詳情');
 if(selected){
  const title=E('div',{className:'itemDetailTitle'});
  title.append(itemPicture(selected.icon),E('div'));
  title.lastChild.append(E('small',{textContent:selected.type}),E('h3',{textContent:selected.name}));
  d.append(title,E('p',{textContent:selected.desc}),
   E('p',{className:'itemMeta',textContent:'持有 '+selected.n+' '+inventoryUnit(selected)+(selected.exp?'｜最早到期：'+moment(selected.exp):'')}));
 }else{
  d.append(E('h3',{textContent:items.size?'選一個道具':'背包目前是空的'}),
   E('p',{textContent:items.size?'點選格子可查看用途與效期。熟食給攤位客人，對應餐期開攤後才會賣出。':'在批發市場進貨熟食或攤位食材，物品就會出現在這裡。差事物品則隨任務進度取得。'}));
 }
 if(selected?.kind==='part')d.append(btn(shortcutTask('去工坊看備件簿','garage',{arrival:'depot'})));
 board.append(left,d);a.append(board);
 return [];
}
