'use strict';
let counterDesk=null;
const counterDrafts=new WeakMap();
const counterLink=(label,m)=>shortcutTask(label,'market',{arrival:'counter',ingredient:m});
function counterDefault(s,m){
 const rows=Object.keys(COUNTER_DISHES).map(k=>counterWindow(s,k,counterH())).filter(Boolean);
 if(rows.some(w=>w.m===m))return m;
 return rows.sort((a,b)=>a.first-b.first)[0]?.m??null;
}
function counterDraft(m){
 const w=counterWindow(s,m,counterH());
 if(!w)return null;
 let all=counterDrafts.get(s);
 if(!all){all={};counterDrafts.set(s,all);}
 const x=all[m],old=counterLive(s,m,w.cycle);
 if(x?.cycle===w.cycle&&x.serial===s.store.id)return x;
 return all[m]={site:'market',m,cycle:w.cycle,serial:s.store.id,targets:[...(old?.targets??COUNTER_PLANS[1])],fresh:old?.fresh??'early'};
}
function counterPanel(a){
 const h=counterH(),v=counterDraft(counterDesk),q=counterQuote(s,v,h);
 if(!v||!q)return [];
 const w=q.w,old=counterLive(s,w.m,w.cycle),fresh=v.fresh,early=Math.round(counterShare(w.m,w.cycle,false)*100),late=Math.round(counterShare(w.m,w.cycle,true)*100);
 const card=workShopCard(a,'黃美珠｜先看客人',[
  moment(w.open)+'・'+modes[w.m].name+'，坡地正式店。'+(q.first>w.open?'照目前時間最早 '+hh(q.first)+' 接客。':''),
  '晴天先抓：前段約 '+early+'% 客人點平價，後段約 '+late+'%。下雨時更多人挑平價；實售依店型、時刻與庫存。'
 ]);
 card.id='counter-desk';card.classList.add('counterDesk');card.dataset.meal=v.m;card.dataset.cycle=String(v.cycle);
 card.dataset.buy=String(q.n);card.dataset.pay=String(q.pay);card.dataset.free=String(q.free);card.dataset.fresh=fresh;card.dataset.active=String(!!old);
 if(old){
  card.append(E('p',{className:'state',textContent:'本班已排 '+old.targets.join('／')+' 份。更改設定不退已付貨款。'}));
 }
 const tabs=toggleGroup('counterTabs','選擇餐期');
 for(const k of Object.keys(COUNTER_DISHES)){
  const b=btn(option(modes[k].name,'','counterMeal',k));
  b.setAttribute('aria-pressed',String(v.m===k));tabs.append(b);
 }
 card.append(tabs);
 const compact=toggleGroup('counterTabs','配菜快速選擇');
 for(const [i,key] of [[0,'全平價'],[1,'平價多'],[2,'各一半'],[3,'招牌多'],[4,'全招牌']]){
  const label=key,b=btn(option(label,'','counterPreset',String(i)));
  b.setAttribute('aria-pressed',String(COUNTER_PLANS[i].every((n,j)=>n===v.targets[j])));
  compact.append(b);
 }
 card.append(compact);
 const freshModes=toggleGroup('counterTabs','即期庫存策略');
 for(const [key,label] of [['early','先用即期'],['whole','備到打烊']]){
  const b=btn(option(label,'','counterFresh',key));
  b.setAttribute('aria-pressed',String(key===fresh));freshModes.append(b);
 }
 card.append(freshModes,E('p',{className:'marketNote',textContent:fresh==='early'?'把營業中會到期的也算進來，先賣老貨；後段可能賣到一半斷貨。':'只把能撐到打烊的算進目標。舊貨仍先賣、也占冰櫃；可能買更多。'}));
 const split=E('div',{className:'counterDishes'});
 for(const [i,x] of q.pick.entries()){
  const block=E('section',{className:'summaryBox counterDish'});
  block.dataset.line=String(i);block.dataset.before=String(x.before);block.dataset.early=String(x.early);
  block.dataset.whole=String(x.whole);block.dataset.add=String(x.add);
  block.append(E('strong',{textContent:(i?'招牌｜':'平價｜')+x.name}),
   E('small',{textContent:'進 '+money(x.cost)+'／售 '+money(x.price)+(i?'（含招牌加價）':'')+'，未含座位費。'}),
   E('small',{textContent:'開賣前到期 '+x.before+'，班中到期 '+x.early+'，撐到打烊 '+x.whole+'。'}),
   E('small',{textContent:'目標 '+x.target+' 份｜這次補 '+x.add+' 份'+(x.expires?'；最早 '+moment(x.expires)+' 到期。':'。')}));
  const keys=toggleGroup('counterTabs','調整'+x.name+'目標份數');
  for(const [sign,title] of [[-1,'少 6 份'],[1,'加 6 份']]){
   const next=x.target+sign*6,ok=next>=0&&next<=36&&(next||v.targets[1-i]);
   const b=btn(option(title,'','counterStep',i+':'+sign,!!ok));b.setAttribute('aria-label',x.name+' '+title);keys.append(b);
  }
  block.append(keys);split.append(block);
 }
 card.append(split,E('p',{className:'state',textContent:'冰櫃空 '+q.free+' 格；這兩款以外占 '+q.other+' 格。這次補 '+q.n+' 份，實付 '+money(q.pay)+(q.n?'／本人 15 分鐘。':'，不走時鐘。')+(q.why?' '+q.why:'')}));
 const existing=old&&old.fresh===v.fresh&&old.targets.every((n,i)=>n===v.targets[i]);
 const payBar=E('div',{className:'commands counterCheckout'});
 const stable=!!existing&&!q.n;
 const current=E('span',{className:'counterTotal',textContent:stable?'配菜已安排':('補 '+q.n+' 份｜'+money(q.pay))});
 if(!stable&&q.why)current.append(E('small',{textContent:q.n>q.free?'冰櫃只空 '+q.free+' 格':s.cash<q.pay?'現金不足':'還不能補貨'}));
 payBar.append(current);
 if(stable){
  const go=shortcutTask('帶路回坡地','high',{},false);go.style='primary';payBar.append(btn(go));
 }else payBar.append(btn(option(q.pay?'確認補貨':'用現有貨排配菜',q.why?'目前不能確認，見下方原因。':'','counterApply',v,!q.why,'primary')));
 a.prepend(payBar);
 const opts=[];
 if(old&&!stable)opts.push(shortcutTask('帶路回坡地','high'));
 if(q.why&&s.t<q.allowAt)opts.push(option('等到補貨能保鮮','只等指定時間，不買貨。','wait',q.allowAt));
 if(q.n>q.free){
  const exp=s.stock.filter(b=>b.exp>s.t&&b.exp<=w.latest-COUNTER_MINUTES).sort((a,b)=>a.exp-b.exp)[0]?.exp;
  if(exp)opts.push(option('等最早那批過期','已付貨款不退，不會替你補貨。等完請重新看金額和空間。','wait',exp));
 }
 if(old)opts.push(option('撤下本班配菜','普通開法還在，已付的貨仍在背包。','counterDrop',{site:'market',m:v.m,cycle:w.cycle}));
 if(!old)opts.push(shortcutTask('看坡地正式店','high'));
 opts.push(option('‹ 回一般進貨','','counterBack',null));
 const note=E('details',{className:'summaryBox'});
 note.append(E('summary',{textContent:'客人沒點到想吃的，會怎樣？'}),E('p',{textContent:'平價客不加錢升級；招牌缺貨時有約一半願意換平價。只有實賣招牌才每份多收 '+money(COUNTER_ADD)+'；0 份就是不列這道菜。同餐的限定菜仍可先賣。其他生食材與普通菜不會被這張配菜單強賣，仍占冰櫃。'}));
 a.append(note);
 return opts;
}
function counterMarketLink(a,m){
 if(!counterWindow(s,m,counterH()))return;
 const c=E('div',{className:'counterMarketLink'});
 workshopJobActions(c,[option('計算這餐的補貨','看到期、分配兩款，確認才購買。','counterOpen',m)]);
 a.append(c);
}
