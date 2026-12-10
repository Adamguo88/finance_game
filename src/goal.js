'use strict';

const GOAL_LABEL={reserve:'先守住手上現金',service:'四餐和另外兩筆生意',upgrade:'翻修後真的住進來'};
const GOAL_MEAL={am:'早餐',noon:'午餐',dinner:'晚餐',pm:'宵夜'};
const GOAL_MIN_MEALS=4;
const GOAL_ASSETS=new Set(['estateSale','car-sale','growth-sold','eq-paid','depot-clear','ws-exit']);
const GOAL_WORK=new Set(['growth-pay','manager-pay','pledge-pay','ws-receipt']);
const GOAL_RENT=new Set(['tenant','corp-pay','district-rent']);
const GOAL_LINE_LABEL={wages:'工資',shop:'攤位實售',work:'工坊實收',rent:'實收租金'};
const goalMoney=n=>n.toLocaleString('zh-TW');
const goalTime=(t,D)=>'第 '+(Math.floor(t/D)+1)+' 天 '+String(Math.floor(t%D/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
const goalLive=s=>!s.week&&s.goal?.state==='active';
const goalSites=s=>Object.keys(s.lots).filter(k=>{
 const p=s.lots[k];return p.stage==='ready'&&(p.level??1)===1&&!p.tenant&&!p.lease&&!p.listing&&!p.upgrade&&!p.damage&&!p.corp&&
   (!p.district||p.district.phase==='closed')&&
   !(s.street&&['intro','first','second'].includes(typeof module!=='undefined'&&module.exports?require('./street.js').streetPhase(s):streetPhase(s))&&(s.street.switchSite===k||s.street.way==='space'&&s.street.site===k))&&!(s.depot?.where===k&&['building','open'].includes(s.depot.state))&&
   !(k==='high'&&(['building','ready'].includes(s.relay?.state)||['building','ready'].includes(s.store?.state)))&&['house','office'].includes(p.kind??'house');
});
const goalFloor=s=>Math.max(25000,Math.ceil(s.cash*.72/1000)*1000);
function goalQualify(s,k,site,h){
 if(s.week||s.t<27*h.DAY)return '自由探索第 28 天起可作自選經營目標。';
 if(goalLive(s))return '先結算或撤下目前這輪。';
 if(!Object.hasOwn(GOAL_LABEL,k))return '選一個衡量方式。';
 if(s.goal?.lastAbandoned&&s.t<s.goal.retryAt)return '撤下該輪後先過一天，再領另一個。';
 if(k==='reserve'&&(s.due||s.loan?.left||s.loan?.late||s.bridge?.state==='active'||s.cash<goalFloor(s)))return '要有起始備金，並先結清未付與借款。';
 if(k==='service'&&((!s.shop.leased&&!(typeof module!=='undefined'&&module.exports?require('./store.js').storeOpen(s):storeOpen(s)))||!s.growth||!Object.values(s.lots).some(p=>p.tenant)))return '先持有攤位、登記工坊並有一名住戶。';
 if(k==='upgrade'&&!goalSites(s).includes(site))return '先有一棟未升級、沒出租、可使用的自有住宅或商辦。';
 return '';
}
function goalRows(s,g=s.goal){
 if(!g)return [];
 const z=g.state==='active';
 const c=z?s.cash:g.endCash,n=z?s.due:g.endDue;
 const q=g.income,assetAdjusted=c-g.base-g.assetCash;
 const row=(id,label,now,want,ok)=>({id,label,now,want,ok:ok??(now>=want)});
 if(g.kind==='reserve'){
  const sample=g.min==null?'尚未抽查':goalMoney(g.min);
  return [
   row('floor','每天清晨 05:00 的最低備金',sample,'至少 '+goalMoney(g.floor),!g.breach&&g.sampled===14),
   row('gain','期末現金淨變動（扣掉資產出售款）',assetAdjusted,8000),
   row('lines','至少兩種實收（工資、攤位、工坊、租金）',Object.values(q).filter(v=>v>0).length,2),
   row('debt','不新借、不出現未付',g.debt?'有借款或未付':'無','全期維持無',!g.debt&&!n)
  ];
 }
 if(g.kind==='service')return [
  ...Object.keys(GOAL_MEAL).map(k=>row(k,GOAL_MEAL[k]+'實售份數',g.meals[k],GOAL_MIN_MEALS)),
  row('work','工坊實收筆數',g.workN,1),
  row('rent','租金實收筆數',g.rentN,1),
  row('due','結算時未付',n,0,!n)
 ];
 return [
  row('build','指定房屋已翻修（不是已下訂）',g.improved?'已驗收完工':'未完工','完工',!!g.improved),
  row('rent','該屋翻修後的租金實收筆數',g.siteRent,1),
  row('other','實際有正售出差額的餐班',g.goodShifts,2),
  row('due','結算時未付',n,0,!n)
 ];
}
function goalNote(s,h,title,detail,kind='news'){
 const g=s.goal;
 g.note=(g.note??0)+1;g.last={title,detail,at:s.t};
 h.say(s,title+'｜'+detail,kind);
 s.receipts.unshift({id:'goals:'+g.id+':'+g.note,kind:'goals',read:false,data:g.last});
 s.receipts=s.receipts.slice(0,24);
}
function goalAction(s,k,v,h){
 if(!['goalsStart','goalsDrop'].includes(k))return null;
 if(s.week||v?.site!=='hall')return '在自由探索一樓公所辦。';
 if(k==='goalsDrop'){
  if(!goalLive(s)||s.goal.id!==v.id)return '沒有進行中的目標。';
  const g=s.goal;g.endCash=s.cash;g.endDue=s.due;
  g.state='cancelled';g.lastAbandoned=true;g.retryAt=s.t+h.DAY;g.closed=s.t;
  s.agenda=s.agenda.filter(e=>e.k!=='goals-sample'||e.goalId!==g.id);
  goalNote(s,h,'目標撤下','沒有收費、還款、退款或重置。之前真正賺的、付的都照舊，明天可再選。');return '';
 }
 const why=goalQualify(s,v.kind,v.property,h);if(why)return why;
 const d=Math.floor(s.t/h.DAY)*h.DAY,start=s.t,end=d+14*h.DAY+300,id=(s.goal?.id??0)+1;
 const g=s.goal={id,kind:v.kind,site:v.property??null,siteLevel:s.lots[v.property]?.level??1,siteToken:s.lots[v.property]?.revision??0,start,end,state:'active',
  base:s.cash,floor:goalFloor(s),sampled:0,min:null,breach:null,debt:false,endCash:null,endDue:null,
  income:{wages:0,shop:0,work:0,rent:0},assetCash:0,goodShifts:0,workN:0,rentN:0,siteRent:0,meals:{am:0,noon:0,dinner:0,pm:0},improved:null,note:0};
 for(let i=1;i<=14;i++)h.event(s,'goals:'+id+':'+i,d+i*h.DAY+300,'goals-sample',{goalId:id,index:i});
 goalNote(s,h,'兩週目標已選','「'+GOAL_LABEL[g.kind]+'」到 '+goalTime(end,h.DAY)+' 結算。不扣款、不暫停原生活。');
 return '';
}
function goalEvent(s,e,h){
 const g=s.goal;if(!goalLive(s)||g.id!==e.goalId||e.index<=g.sampled)return;
 g.sampled=e.index;g.min=g.min==null?s.cash:Math.min(g.min,s.cash);
 if(s.cash<g.floor&&!g.breach)g.breach={at:s.t,cash:s.cash};
 if(s.due||g.kind==='reserve'&&(s.loan?.left||s.bridge?.state==='active'))g.debt=true;
 if(e.index===7){
  goalNote(s,h,'兩週目標｜第一週對帳','完成 '+goalRows(s).filter(x=>x.ok).length+' 個條件。待收還不能花，沒做到的項目可在公所查看。');
 }
 if(e.index===14){
  g.endCash=s.cash;g.endDue=s.due;g.closed=s.t;
  g.won=goalRows(s).every(x=>x.ok);const rows=goalRows(s);
  g.state=g.won?'won':'missed';
  goalNote(s,h,g.won?'兩週目標達成':'兩週目標沒完成',g.won?'按實際收支和事件完成，沒有額外發錢；這局仍可繼續。':'尚缺：'+rows.filter(x=>!x.ok).map(x=>x.label).join('、')+'。不扣資產，不停遊戲；可調整方式再來。',g.won?'good':'news');
 }
}
function goalRecordDebt(s){if(goalLive(s))s.goal.debt=true;}
function goalWages(s,n){if(goalLive(s))s.goal.income.wages+=n;}
function goalAfter(s,e,before,level){
 if(!goalLive(s))return;
 const g=s.goal,l=e.target,delta=Math.max(0,s.earn-before);
 if(GOAL_ASSETS.has(e.k))g.assetCash+=delta;
 if(GOAL_WORK.has(e.k)&&delta){g.workN++;g.income.work+=delta;}
 if(GOAL_RENT.has(e.k)&&delta){
  g.rentN++;g.income.rent+=delta;
  if(l===g.site&&(s.lots[l]?.revision??0)===g.siteToken&&g.improved!=null&&e.at>g.improved)g.siteRent++;
 }
 if(e.k==='build'&&l===g.site&&(s.lots[l]?.revision??0)===g.siteToken&&s.lots[l]?.stage==='ready'&&
  (s.lots[l]?.level??1)>Math.max(level??1,g.siteLevel)&&!g.improved)g.improved=e.at;
}
function goalSale(s,x){
 if(!goalLive(s)||x.begin<s.goal.start||x.sold<=0)return;
 const g=s.goal;
 g.income.shop+=x.total;g.meals[x.m]+=x.sold;
 if(x.total-x.cogs-x.fee>0)g.goodShifts++;
}
if(typeof module!=='undefined')module.exports={GOAL_LABEL,GOAL_MEAL,GOAL_MIN_MEALS,goalLive,goalSites,goalQualify,goalFloor,goalRows,goalAction,goalEvent,goalAfter,goalSale,goalRecordDebt,goalWages};
