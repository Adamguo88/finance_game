'use strict';
// Optional local cooperative allocation. Only sales of the lot actually drawn count.
const PAIR_TERMS={bundle:{label:'一起領',fee:1000},split:{label:'分時領',fee:1700}};
const PAIR_MEALS={
 am:{label:'早餐',id:null,unit:270,start:300,cut:330},
 noon:{label:'午餐',id:'bento',unit:560,start:630,cut:690},
 dinner:{label:'晚餐',id:'rice',unit:550,start:960,cut:1035},
 pm:{label:'宵夜',id:null,unit:390,start:1200,cut:1260}
};
const PAIR_GROUPS={day:['am','noon'],night:['dinner','pm']};
const PAIR_N=12,PAIR_MIN=8;
const pairPhysical=s=>(typeof module!=='undefined'&&module.exports?require('./store.js').storeOpen(s):storeOpen(s))||s.shop.leased&&(!s.shop.damage||(typeof module!=='undefined'&&module.exports?require('./relay.js').relayCanServe(s):relayCanServe(s)));
const pairNum=n=>n.toLocaleString('zh-TW');
const pairAt=(t,D)=>'第 '+(Math.floor(t/D)+1)+' 天 '+String(Math.floor(t%D/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
function pairNote(s,h,title,detail,route='market',kind='news'){
 const x=s.marketPair;x.seq=(x.seq??0)+1;
 h.say(s,title+'｜'+detail,kind);
 s.receipts.unshift({id:'pair:'+x.seq,kind:'pair',read:false,data:{title,detail,at:s.t,route}});
 s.receipts=s.receipts.slice(0,24);
}
function pairUnlock(s,g,h){
 if(s.week||g?.kind!=='service'||g?.state!=='won'||s.marketPair)return;
 s.marketPair={earned:g.id,at:s.t,count:0,open:null,last:null,next:s.t};
 pairNote(s,h,'市場新合作｜兩餐共用一車','黃美珠看到你真的做過四餐。到批發市場看共車，沒簽之前不會扣款。','market','good');
}
function pairBookWhy(s,group,term,h){
 const x=s.marketPair;
 if(s.week||!x)return '先在公所完成「四餐和另外兩筆生意」。';
 if(!Object.hasOwn(PAIR_GROUPS,group)||!Object.hasOwn(PAIR_TERMS,term))return '先選餐組與取貨方式。';
 if(x.open)return '同時只可留一個共車名額。';
 if(s.t<x.next)return '下一期尚未開放。';
 if(!pairPhysical(s))return '要有可開門的攤位，先修河岸或備妥坡地備援。';
 if(s.due)return '先付清已列帳的未付。';
 if(s.cash<PAIR_TERMS[term].fee)return '現金不足以支付留位費。';
 return '';
}
function pairPickQuote(s,k,h){
 const o=s.marketPair?.open;if(!o||!o.legs[k])return null;
 const keys=o.term==='bundle'?o.keys:[k];
 if(o.term==='bundle'&&k!==keys[0])return null;
 const p=o.legs[k],amount=keys.reduce((a,m)=>a+PAIR_N*PAIR_MEALS[m].unit,0),n=keys.length*PAIR_N;
 const reason=p.picked?'這批已點收。':s.t<p.start?'未到點收時段。':s.t+15>p.cut?'已不能在截止前完成 15 分鐘點收。':!pairPhysical(s)?'目前沒有可用攤位。':h.qty(s)+n>72?'冷藏空間不足 '+n+' 份。':s.cash<amount?'可用現金不夠；應收不能拿來付貨。':!h.dutyAllowed(s,15)?'需先休息或完成手上的工作。':'';
 return {keys,p,amount,n,reason};
}
function pairAction(s,key,v,h){
 if(!['pairBook','pairPick','pairCancel'].includes(key))return null;
 if(s.week||v?.site!=='market'||!s.marketPair)return '到自由探索的批發市場找黃美珠。';
 const x=s.marketPair;
 if(key==='pairBook'){
  const why=pairBookWhy(s,v.group,v.term,h);if(why)return why;
  const keys=PAIR_GROUPS[v.group],fee=PAIR_TERMS[v.term].fee;
  if(!h.spend(s,fee))return '現金不足，沒有留位。';
  const base=(Math.floor(s.t/h.DAY)+1)*h.DAY,id=++x.count;
  const legs=Object.fromEntries(keys.map(k=>[k,{start:base+PAIR_MEALS[k].start,cut:base+PAIR_MEALS[k].cut,picked:false,sold:0}]));
  const close=base+h.modes[keys[1]].end+30;
  x.open={id,group:v.group,term:v.term,keys,legs,fee,cost:fee,sales:0,base,close};
  for(const k of (v.term==='bundle'?keys.slice(0,1):keys))h.event(s,'pair:ready:'+id+':'+k,legs[k].start,'pair-ready',{serial:id,meal:k});
  h.event(s,'pair:close:'+id,close,'pair-close',{serial:id});
  pairNote(s,h,'共車已留位','留位費 '+pairNum(fee)+' 已付、不退。'+pairAt(legs[keys[0]].start,h.DAY)+' 開放點收。貨款另付，不會自動入庫。','market','bill');
  return '';
 }
 const o=x.open;if(!o||o.id!==v.serial)return '這次共車已不在帳上。';
 if(key==='pairCancel'){
  if(o.keys.some(k=>o.legs[k].picked))return '點收後不能取消，已付貨物可以照常賣。';
  x.open=null;x.next=s.t+14*h.DAY;
  x.last={id:o.id,state:'cancelled',keys:o.keys,sold:[0,0],cost:o.fee,sales:0,net:-o.fee,at:s.t};
  s.agenda=s.agenda.filter(e=>!(e.k.startsWith('pair-')&&e.serial===o.id));
  pairNote(s,h,'共車已取消','留位費 '+pairNum(o.fee)+' 不退，沒有再付貨款。14 天後可再留位；平常買貨照舊。');
  return '';
 }
 const q=pairPickQuote(s,v.meal,h);if(!q||q.reason)return q?.reason??'沒有這批共車貨。';
 if(!h.spend(s,q.amount))return '貨款未付，沒有入庫。';
 const t=s.t;o.cost+=q.amount;
 for(const k of q.keys)o.legs[k].picked=true;
 h.advance(s,t+15);h.duty(s,t,s.t);
 for(const k of q.keys){
  const f=PAIR_MEALS[k],exp=o.base+h.modes[k].end+30;
  s.stock.push({m:k,q:f.id?'ready':'basic',...(f.id?{id:f.id}:{}),unitCost:f.unit,n:PAIR_N,exp,pair:o.id});
 }
 pairNote(s,h,'共車實際點收','已付 '+pairNum(q.amount)+'，'+q.n+' 份入庫。到原攤或可用坡地開門才會賣；沒售完不退。','stall','good');
 return '';
}
function pairSold(s,b,n,net){
 const o=s.marketPair?.open;if(!n||!o||b.pair!==o.id||!o.legs[b.m])return;
 o.legs[b.m].sold+=n;o.sales+=net;
}
function pairEvent(s,e,h){
 const x=s.marketPair,o=x?.open;if(!o||o.id!==e.serial)return;
 if(e.k==='pair-ready'){
  const p=o.legs[e.meal];if(!p||p.picked)return;
  const label=o.term==='bundle'?o.keys.map(k=>PAIR_MEALS[k].label).join('＋'):PAIR_MEALS[e.meal].label;
  pairNote(s,h,'共車可點收｜'+label,pairAt(p.cut-15,h.DAY)+' 以前開始，需保留 15 分鐘。留位沒有自動付款或進貨。');
 }else if(e.k==='pair-close'){
  const sold=o.keys.map(k=>o.legs[k].sold),won=sold.every(n=>n>=PAIR_MIN);
  x.last={id:o.id,state:won?'met':'missed',keys:o.keys,sold,cost:o.cost,sales:o.sales,net:o.sales-o.cost,at:s.t};
  x.open=null;x.next=s.t+(won?7:14)*h.DAY;
  pairNote(s,h,won?'共車結算｜兩餐都售夠':'共車結算｜沒有兩餐都售夠',
   o.keys.map((k,i)=>PAIR_MEALS[k].label+' '+sold[i]+' 份').join('、')+'。貨款與留位費合 '+pairNum(o.cost)+'，實收 '+pairNum(o.sales)+'；未扣工讀、租金等。'+(won?'7':'14')+' 天後可再留名額，沒有額外獎金。','market',won?'good':'news');
 }
}
if(typeof module!=='undefined')module.exports={PAIR_TERMS,PAIR_MEALS,PAIR_GROUPS,PAIR_N,PAIR_MIN,pairPhysical,pairUnlock,pairBookWhy,pairPickQuote,pairAction,pairSold,pairEvent};
