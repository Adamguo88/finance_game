'use strict';
let pairDesk=false;
const pairH=()=>({DAY,modes,qty,dutyAllowed});
function pairSummary(a){
 const o=s.marketPair?.open;
 if(!o)return;
 const legs=o.keys.map(k=>PAIR_MEALS[k].label+' '+o.legs[k].sold+'/'+PAIR_MIN).join('、');
 const box=workShopCard(a,'共車｜'+legs,['只計實際賣出的共車批次。普通進貨仍照常收銀；先售保存期限近的同類商品。']);
 workshopJobActions(box,[shortcutTask('回批發市場共車簿','market',{arrival:'pair'})]);
}
function pairEntry(){return option('兩餐共用一車','黃美珠開放給完成四餐實績的人。先看計畫，不會自動簽。','pairOpen',null,true,'primary');}
function pairPane(a){
 const x=s.marketPair,o=x.open,h=pairH(),opts=[];
 const box=workShopCard(a,'共車簿｜兩餐是一條生意線',[
  '黃美珠：「我能把兩餐的料一起談便宜，但只能替你留一趟。早領省一筆，分開領才比較好應付行程變動。」',
  '兩餐各 12 份、每餐至少賣出 8 份才算履約。普通貨不充數。沒做完也可以照常進貨，沒有欠款或罰款。'
 ]);
 box.id='pair-pane';box.dataset.state=o?'open':x.last?.state??'offer';
 const run=o?.base??(Math.floor(s.t/DAY)+1)*DAY,rain=forecast(s);
 if(rain&&rain.at<(o?.close??run+DAY+120)){
  box.append(E('p',{className:'state',textContent:'預報 '+moment(rain.at)+' 暴雨，河岸可能不能開門、人流也會減少。有坡地備援才可換店，或者選分時保留放棄下一批的空間。'}));
 }
 workshopJobActions(box,[shortcutTask('去目前攤位',relaySite(s))]);
 if(o){
  const active=workShopCard(a,PAIR_TERMS[o.term].label+'｜本期名額',[
   '留位費已付，不退。還沒點收就可以不買，不會自動扣貨款。',
   '現金 '+money(s.cash)+'｜共享冷藏 '+qty(s)+'／72 份。第 '+day(o.base)+' 天使用。'
  ]);
  if(o.term==='split'&&o.group==='night')active.append(E('p',{textContent:'20:00 開始領宵夜，晚餐 20:30 才收。可讓員工顧晚餐時先領，或收攤後在 20:45 前開始點收。'}));
  active.id='pair-status';active.dataset.term=o.term;
  for(const k of o.keys){
   const y=o.legs[k],first=o.legs[o.keys[0]],w=o.term==='bundle'?first:y;
   const p=E('p',{textContent:PAIR_MEALS[k].label+'｜'+(y.picked?'已領，實售 '+y.sold+'／'+PAIR_MIN+' 份':(s.t+15>w.cut?'已錯過':'未領')+'；'+moment(w.start)+' 到 '+hh(w.cut-15)+' 可開始')});
   p.dataset.pairLeg=k;p.dataset.sold=String(y.sold);p.dataset.picked=String(y.picked);active.append(p);
   const q=pairPickQuote(s,k,h);
   if(q&&!q.p.picked){
    const pickup=option('點收 '+q.keys.map(m=>PAIR_MEALS[m].label).join('＋')+'｜'+money(q.amount),q.n+' 份，需本人 15 分鐘。'+(q.reason?' '+q.reason:''),'pairPick',{site:'market',serial:o.id,meal:k},!q.reason,'primary');
    if(q.reason)opts.push(pickup);else workshopJobActions(box,[pickup]);
    if(s.t<q.p.start)opts.push(option('等到 '+PAIR_MEALS[k].label+'點收開始',moment(q.p.start)+'；只推進時鐘，不會付款或入庫。','wait',q.p.start));
   }
  }
  if(s.t<o.close)opts.push(option('等到共車對帳',moment(o.close)+'；只等時間，不代賣、不領貨。','wait',o.close));
  if(!o.keys.some(k=>o.legs[k].picked))opts.push(option('取消本期共車','留位費不退，14 天後可再選。','pairCancel',{site:'market',serial:o.id},true,'destructive'));
 }else{
  if(x.last){
   const j=x.last;
   workShopCard(a,'上一期｜'+(j.state==='met'?'兩餐完成':j.state==='cancelled'?'已取消':'有餐未完成'),[
    j.keys.map((k,i)=>PAIR_MEALS[k].label+'實售 '+j.sold[i]+' 份').join('；')+'。共車實收 '+money(j.sales)+'，已付 '+money(j.cost)+'，差額 '+money(j.net)+'（未扣工讀、租金）。',
    s.t<x.next?'可再留位：'+moment(x.next)+'；一般市場正常。':'可重新留一個名額，沒有自動續約。'
   ]);
   if(s.t<x.next)opts.push(option('等到可再留位',moment(x.next)+'；這一段仍然會算原帳。','wait',x.next));
  }
  for(const [group,ks] of Object.entries(PAIR_GROUPS)){
   for(const [term,t] of Object.entries(PAIR_TERMS)){
    const label=ks.map(k=>PAIR_MEALS[k].label).join('＋'),why=pairBookWhy(s,group,term,h);
    const fees=ks.map(k=>PAIR_N*PAIR_MEALS[k].unit),normal=ks.reduce((v,k)=>v+PAIR_N*(PAIR_MEALS[k].id?MEALS[PAIR_MEALS[k].id].cost:modes[k].cost),0);
    const full=t.fee+fees[0]+fees[1],v=term==='bundle'?'首窗一次付 '+money(fees[0]+fees[1])+'、需 24 格':'首窗付 '+money(fees[0])+'、次窗付 '+money(fees[1])+'，每趟需 12 格；可放棄後批';
    const minimum=ks.reduce((sum,k)=>sum+PAIR_MIN*(PAIR_MEALS[k].id?MEALS[PAIR_MEALS[k].id].price:modes[k].price)-staffFee(s,k),0)-full;
    const timing=ks.map(k=>hh(PAIR_MEALS[k].start)+'–'+hh(PAIR_MEALS[k].cut-15)).join('／');
    opts.push(option(label+'｜'+t.label+'｜留位 '+money(t.fee),'最早隔日。'+v+'。可開始 '+(term==='bundle'?timing.split('／')[0]:timing)+'。兩批共 '+money(full)+'，比照市場同貨省 '+money(normal-full)+'。按牌價各賣 8 份、兩班都請人，未扣攤租和分成 '+(minimum<0?'約虧 ':'約留 ')+money(Math.abs(minimum))+'。'+(why?' '+why:''),'pairBook',{site:'market',group,term},!why));
   }
  }
 }
 opts.push(option('‹ 回一般進貨','','pairBack'));
 return opts;
}
