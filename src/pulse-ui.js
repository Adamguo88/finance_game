'use strict';
const pulseUIHelpers=()=>({DAY,WEEK,MEALS,qty,dutyAllowed});
const pulseWords=d=>Object.entries(d.slots).filter(([,n])=>n!==0).map(([m,n])=>modes[m].name+' '+(n>0?'+':'')+n).join('、')+'（每半小時人流差，不保證成交）';
function worldPulse(a,site){
 if(s.week)return [];
 const h=pulseUIHelpers(),p=pulseView(s,h);
 if(!p){
  if(site!=='hall')return [];
  const box=E('section',{className:'fleetPanel'});
  box.append(E('h3',{textContent:'公所｜商圈公告'}),E('p',{textContent:'登記後，夜市、通勤與整修會輪流影響攤位人流、商圈保留批和車行新案。完全免費，不會替你換營業或簽車約。固定社區短租會換成本期用途不同的新案；既有合約不變。'}));
  box.append(btn(option('登記商圈公告','兩天後開始第一輪；舊交易照舊。','pulseJoin',{site},true,'primary')));
  a.append(box);return [];
 }
 const note=(box,txt)=>box.append(E('p',{className:'state',textContent:txt}));
 const box=E('section',{className:'fleetPanel',id:'pulse-board'});
 if(p.active){
  box.append(E('h3',{textContent:p.def.title+'｜'+moment(p.end)+' 前'}));
  note(box,pulseWords(p.def));
  box.append(E('p',{textContent:p.def.voice+'：「'+p.def.pitch+'」'}));
 }else{
  box.append(E('h3',{textContent:'公所｜商圈公告'}));
  note(box,p.visible?'下期 '+p.nextDef.title+'｜'+moment(p.nextAt)+' 起':'目前按平常客流營業。下期公告 '+moment(p.announce)+' 發布。');
  if(p.visible){
   note(box,pulseWords(p.nextDef));
   box.append(E('p',{textContent:p.nextDef.voice+'：「'+p.nextDef.pitch+'」'}));
  }
 }
 const tools=E('div',{className:'commands'});
 if(site==='hall'||site==='shop'){
  tools.append(btn(shortcutTask('去市場看對應備貨','market')),
    btn(shortcutTask('去車行比較留車或出租','dealer')));
 }
 if(site==='market'){
  if(p.active&&s.shop.leased&&!s.shop.damage){
   box.append(E('p',{textContent:'今天保留一批 '+p.def.n+' 份，同批自己載或配貨只能選一種。都是直接到背包的熟食，保存一天；也可在普通貨架小量買。'}));
   for(const q of pulseSources(s,h)){
    const pick=q.id==='self'?'自己開車領貨':'請市場配貨';
    tools.append(btn(option(pick+'｜'+money(q.cost),q.reason||q.meal+' '+q.n+' 份，每份 '+money(q.unit)+'；到貨占 '+q.time+' 分鐘。','pulseBuy',{site,id:q.id},!q.reason,q.id==='self'?'primary':'')));
   }
  }else if(p.active)note(box,s.shop.damage?'先修好攤位再領保留批。':'先決定是否租攤，登記不會替你租。');
  tools.append(btn(shortcutTask('回我的攤位','shop')));
 }
 if(site==='dealer'&&p.active)
  note(box,pulseVehicle(s,h)?'公所本期只找一台備用車。自留可享保留批自載價；一旦出租，改配貨或少進，不會自動扣款。':'這期公所車已排定，或距截止不足。已簽案仍照原條件。');
 if(site==='hall'&&p.active)tools.append(btn(option('等到本期商情結束','生活費、收銀及已簽合約按原時鐘照算。','wait',p.end)));
 if(site==='hall'&&!p.active)tools.append(btn(option(p.visible?'等到商圈開始':'等到下個公所公告','只推進時鐘，生活費、工作班表及天氣照舊。','wait',p.visible?p.nextAt:p.announce)));
 box.append(tools);a.append(box);
 return [];
}
