'use strict';
const COUNTER_DISHES={am:['riceball','omelet'],noon:['noodles','bento'],dinner:['rice','fish'],pm:['deskRice','deskSoup']};
const COUNTER_MINUTES=15,COUNTER_ADD=260,COUNTER_CAP=72;
const COUNTER_PLANS=[[30,0],[24,12],[18,18],[12,24],[0,30]];
const counterStore=()=>typeof module!=='undefined'&&module.exports?require('./store.js'):{storeOpen};
function counterWindow(s,m,h){
 if(!counterStore().storeOpen(s)||!Object.hasOwn(COUNTER_DISHES,m))return null;
 const mode=h.modes[m],d=Math.floor(s.t/h.DAY);
 for(const cycle of [d-1,d,d+1]){
  if(s.shifts[m]===cycle)continue;
  const open=cycle*h.DAY+mode.start,end=cycle*h.DAY+mode.end,latest=end-90-COUNTER_MINUTES;
  if(s.t>latest)continue;
  return {m,cycle,open,end,latest,prep:open-COUNTER_MINUTES,first:Math.max(open,s.t+COUNTER_MINUTES)};
 }
 return null;
}
function counterLive(s,m,cycle){const c=s.store?.counter?.[m];return c&&c.cycle===cycle?c:null;}
function counterCounts(s,id,first,end){
 const out={before:0,early:0,whole:0,expires:null};
 for(const b of s.stock){
  if(b.id!==id||b.q!=='ready'||b.season||b.n<=0||b.exp<=s.t)continue;
  out[b.exp<=first?'before':b.exp<=end?'early':'whole']+=b.n;
  out.expires=Math.min(out.expires??Infinity,b.exp);
 }
 return out;
}
function counterQuote(s,v,h){
 const w=counterWindow(s,v?.m,h),targets=v?.targets;
 if(!w||v?.site!=='market'||v.cycle!==w.cycle||
  !Array.isArray(targets)||targets.length!==2||targets.some(n=>!Number.isInteger(n)||n<0||n>36||n%6!==0)||!targets.some(Boolean)||
  !['early','whole'].includes(v.fresh))return null;
 const lines=first=>COUNTER_DISHES[w.m].map((id,i)=>{
  const b=counterCounts(s,id,first,w.end),usable=b.whole+(v.fresh==='early'?b.early:0),add=Math.max(0,targets[i]-usable);
  return {id,name:h.MEALS[id].name,...b,usable,add,target:targets[i],amount:h.MEALS[id].cost*add,cost:h.MEALS[id].cost,price:h.MEALS[id].price+(i?COUNTER_ADD:0)};
 });
 let first=w.first,pick=lines(first);
 if(pick.some(x=>x.add)){first=Math.max(w.open,s.t+2*COUNTER_MINUTES);pick=lines(first);}
 const n=pick.reduce((a,x)=>a+x.add,0),pay=pick.reduce((a,x)=>a+x.amount,0),free=COUNTER_CAP-h.qty(s);
 const aliveAtAll=w.end-h.DAY-COUNTER_MINUTES+1,earlyAtAll=w.first-h.DAY-COUNTER_MINUTES+1;
 const allowAt=v.fresh==='whole'?aliveAtAll:earlyAtAll;
 let why='';
 if(n&&s.t<allowAt)why='現在進貨會在選定的供餐時段前過期。';
 else if(n&&s.t+COUNTER_MINUTES>w.latest)why='剩不到 15 分鐘進貨，來不及再開這一班。';
 else if(n>free)why='冰櫃只剩 '+free+' 格，不能先扣還沒報廢的貨。';
 else if(s.cash<pay)why='現金不足。';
 else if(s.shift||(n&&!h.dutyAllowed(s,COUNTER_MINUTES)))why='請先完成手上的班或休息。';
 else if(s.open&&s.open.end>w.latest)why='目前顧的另一班會跨過這餐最後開班時間。';
 const all=pick.reduce((a,x)=>a+x.before+x.early+x.whole,0);
 return {w,first,targets:[...targets],fresh:v.fresh,pick,n,pay,free,other:h.qty(s)-all,allowAt,why};
}
function counterApply(s,key,v,h){
 if(!['counterApply','counterDrop'].includes(key))return null;
 if(!counterStore().storeOpen(s))return '需要已完成的坡地正式店。';
 if(key==='counterDrop'){
  const w=counterWindow(s,v?.m,h),c=counterLive(s,v?.m,v?.cycle);
  if(!w||!c||w.cycle!==v.cycle||!['market','high'].includes(v.site))return '這班菜單已經過時。';
  delete s.store.counter[v.m];h.say(s,'撤下本班配菜。已進貨仍在冰櫃，不退錢。');return '';
 }
 const q=counterQuote(s,v,h);if(!q||q.why)return q?.why??'請重看本餐和份數。';
 if(q.pay&&!h.spend(s,q.pay))return '可用現金不足。';
 if(q.n){
  const at=s.t;h.advance(s,at+COUNTER_MINUTES);h.duty(s,at,s.t);
  for(const line of q.pick)if(line.add)s.stock.push({m:q.w.m,q:'ready',id:line.id,n:line.add,exp:s.t+h.DAY});
 }
 const x=s.store.counter??={};
 x[q.w.m]={m:q.w.m,cycle:q.w.cycle,targets:q.targets,fresh:q.fresh,paid:(counterLive(s,q.w.m,q.w.cycle)?.paid??0)+q.pay};
 h.say(s,'已選本班配菜'+(q.n?'，實補 '+q.n+' 份／支出 '+q.pay.toLocaleString('zh-TW'):'，沿用存貨，沒付款或快轉')+'。領貨後仍要自己開店。',q.pay?'bill':'news');
 return '';
}
function counterQty(s,c,at){
 const ids=COUNTER_DISHES[c.m];
 return s.stock.reduce((n,b)=>n+(ids.some((id,i)=>c.targets[i]&&b.id===id)&&b.q==='ready'&&!b.season&&b.exp>at?b.n:0),0);
}
function counterShare(m,cycle,late,wet=false){
 const dayTime=m==='am'||m==='noon',weekend=((cycle%7)+7)%7>=5;
 const dry=dayTime?(weekend?(late ? .35 : .51):(late ? .54 : .72)):(weekend?(late ? .28 : .48):(late ? .42 : .66));
 return Math.min(.86,dry+(wet ? .12 : 0));
}
function counterSell(s,o,n,h){
 const c=o.counter;if(!c||!n)return 0;
 const mode=h.modes[o.m],start=c.cycle*h.DAY+mode.start;
 const late=s.t>=start+Math.min(90,(mode.end-mode.start)/2);
 const quick=Math.round(n*counterShare(o.m,c.cycle,late,s.weather>s.t)),select=n-quick;
 const [a,b]=COUNTER_DISHES[o.m];
 const t=o.counterResults;
 const chosenQuick=c.targets[0]?h.sell(s,o,quick,'counter',a):0;
 const chosenSignature=c.targets[1]?h.sell(s,o,select,'counter',b,COUNTER_ADD):0;
 const fallback=c.targets[0]?h.sell(s,o,Math.floor((select-chosenSignature+1)/2),'counter',a):0;
 t.quick+=chosenQuick+fallback;t.signature+=chosenSignature;t.switched+=fallback;t.missed+=n-chosenQuick-chosenSignature-fallback;
 return chosenQuick+chosenSignature+fallback;
}
if(typeof module!=='undefined')module.exports={COUNTER_DISHES,COUNTER_ADD,COUNTER_CAP,COUNTER_MINUTES,COUNTER_PLANS,counterWindow,counterQuote,counterLive,counterApply,counterQty,counterShare,counterSell};
