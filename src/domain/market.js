import {nightActions, nightApply, nightDestination} from './night-market.js';
import {promiseActions, promiseApply, closePromise} from './market-commitments.js';
// MKT-01 / MKT-S01. TWD whole dollars; events are applied only on confirmation.
export const RENT = 8000;
export const DEPOSIT = 6000;
export const orders = {
 full: {name:'接整批訂單', cost:12000, upfront:0, receipt:32000, desc:'第 1 週墊貨款 NT$12,000；第 3 週傍晚收 NT$32,000。'},
 staged: {name:'分批交貨，先收訂金', cost:8500, upfront:3000, receipt:14500, desc:'第 1 週收 NT$3,000 訂金、備貨 NT$8,500；第 3 週傍晚收尾款 NT$14,500。'},
 shift: {name:'不接整批，排固定白班', cost:0, upfront:0, receipt:11500, desc:'不墊錢，第 3 週傍晚領 NT$11,500；無訂單可提前收款。'}
};
export const startMarket = (buyer = Math.random() < .5 ? 'fake' : 'real', marketWeather = Math.random() < .5 ? 'rain' : 'clear') => ({
 buyer, marketWeather, booth:null, prep:null, bridge:false, retreated:false, week:1, cash:18000, income:0, expense:0, route:null, choice:null, afternoon:null, shiftPlan:null, inspected:false,
 offered:false, verified:false, advanced:false, ending:null, gap:0, history:[], facts:[]
});
export function expected(s) {
 const order=s.route&&orders[s.route];
 const base=order?order.receipt-(s.advanced?4500:0):0;
 const side=s.choice==='deposit'
  ? (s.verified?(s.buyer==='real'?'約定傍晚退保證金加加單收入 NT$15,000（不等於已入帳）':'已查出假邀約，保證金未退，不列收入'):'買家聲稱傍晚付 NT$15,000；身分與付款尚未查證')
  :s.choice==='small'?'現場小單 NT$4,000；未到場或未付款就不交貨'
  :s.choice===null&&s.week===2?'外地邀約未決定，不列入可用現金':'沒有額外收入承諾';
 return {base, side, gap:Math.max(0,RENT-s.cash)};
}
const write=(s,label,delta)=>{
 const n={...s,cash:s.cash+delta,income:s.income+Math.max(0,delta),expense:s.expense+Math.max(0,-delta)};
 return {...n,history:[...s.history,{week:s.week,label,delta,after:n.cash}]};
};
const note=(s,line)=>({...s,facts:[...s.facts,line]});
export const seeOffer=(s,at)=>s.week===2&&at==='park'&&!s.offered?{...s,offered:true}:s;
export const destination=s=>s.ending?null:s.week===1?'market':s.week===2?'park':s.week===3?'home':s.week>=4?nightDestination(s):'park';
function mainActions(s, at) {
 if(s.ending)return [];
 if(s.week>=4)return nightActions(s,at);
 if(s.week===1&&at==='market')
  return Object.entries(orders).map(([id,x])=>({id,label:x.name,desc:x.desc,disabled:s.cash+x.upfront<x.cost}));
 if(s.week===2&&s.offered){
  if(at==='market'&&!s.afternoon)
   return [
    {id:'verify',label:'用市場既有窗口查證',desc:'用掉本週下午，不能再接短班或談原訂單預付。'},
    {id:'advance',label:'請原客戶提前付款',desc:'現在收 NT$4,000，第 3 週尾款減 NT$4,500；用掉本週下午。',disabled:s.route==='shift'}
   ];
  if(at==='bread'&&!s.afternoon&&!s.shiftPlan)
   return [{id:'work',label:'接一個麵包店短班',desc:'現在領 NT$3,000；用掉本週下午。'}];
  if(at==='park'){
   if(s.choice!==null)return [{id:'next',label:'結束第 2 週',desc:'前往房東家，檢查早上房租。'+(s.shiftPlan==='booked'?' 你還沒履行或改約盤點，繼續會記作未赴約。':'')}];
   return [
    {id:'deposit',label:'先付保證金接大單',desc:'現在付 NT$6,000；對方承諾傍晚返還並多付 NT$9,000，早上不能動用。',disabled:s.cash<DEPOSIT||(s.verified&&s.buyer==='fake')},
    {id:'small',label:'只談小量現場交割',desc:'不用先付錢。對方到場付款才交貨；成立可收 NT$4,000。',disabled:s.verified&&s.buyer==='fake'},
    {id:'decline',label:'拒絕邀約，保住手上現金',desc:'不會付保證金，也沒有加單收入。'}
   ];
  }
 }
 if(s.week===3&&at==='home')return [
  {id:'settle',label:s.cash<RENT?'確認無法繳租，查看結局':'支付房租並等到傍晚',
   desc:s.cash<RENT?'傍晚訂單與薪水不能補早上的房租。':'早上扣 NT$8,000，傍晚才結算所有到帳款。'}
 ];
 return [];
}
export const marketActions=(s,at)=>s.ending?[]:[...promiseActions(s,at),...mainActions(s,at)];
export function marketApply(s,at,id) {
 if(!marketActions(s,at).some(x=>x.id===id&&!x.disabled))return null;
 const promised=promiseApply(s,id,write,note);if(promised)return promised;
 if(s.week>=4)return nightApply(id==='nextNight'?closePromise(s,note):s,id,write,note);
 if(s.week===1){
  const x=orders[id];let n=note(s,'接下「'+x.name+'」。');
  if(x.upfront)n=write(n,'分批訂單預收款',x.upfront);
  if(x.cost)n=write(n,'首批備貨款',-x.cost);
  return {...n,route:id,week:2};
 }
 if(s.week===2){
  if(id==='verify')return {...note(s,s.buyer==='real'
   ?'小岑用市場原先留存的窗口確認：買方與採購存在，但出貨前仍可議約。'
   :'小岑查了市場登記與原有聯絡窗口：這筆邀約不是對方發出的，別付款。'),afternoon:'verify',verified:true};
  if(id==='advance')return {...note(write(s,'原訂單提前付款',4000),'原客戶同意預付；第 3 週尾款扣除預付款與 NT$500 折讓。'),afternoon:'advance',advanced:true};
  if(id==='work')return {...note(write(s,'麵包店短班',3000),'宜君讓你幫完一個短班，今天領到工錢。'),afternoon:'work'};
  if(id==='next')return {...closePromise(s,note),week:3};
  if(id==='deposit')return {...note(write(s,'外地買家保證金',-DEPOSIT),'你把保證金交了出去；返還與收益還未入帳。'),choice:id};
  return {...note(s,id==='small'?'你只答應現場付款後交貨。':'你婉拒邀約，沒有新增款項。'),choice:id};
 }
 const w=expected(s);
 if(w.gap){
  const loss=s.choice==='deposit'&&s.buyer==='fake';
  const n=loss?note(s,'買家失聯，支付的 NT$6,000 保證金沒有回來。'):s;
  return {...note(n,'早上房租還差 NT$'+w.gap.toLocaleString('zh-TW')+'；這局停在繳租時點，傍晚未結算。'),ending:'failed',gap:w.gap};
 }
 let n=write(s,'早上｜房租',-RENT);
 n=write(n,s.route==='shift'?'傍晚｜白班薪水':'傍晚｜原訂單尾款',w.base);
 if(s.choice==='deposit'){
  if(s.buyer==='real') n=write(write(n,'傍晚｜保證金退回',DEPOSIT),'傍晚｜額外大單收入',9000);
  else n=note(n,'買家失聯，NT$6,000 保證金收不回；這次仍保住了房租。');
 }else if(s.choice==='small'){
  if(s.buyer==='real')n=write(n,'傍晚｜現場小量交割',4000);
  else n=note(n,'對方沒有到場。你沒有付款，也沒有交貨。');
 }
 return {...note(n,'房租繳清。孟叔捎來新消息：河畔要辦夜市，你可以去看攤位合約。'),week:4};
}

// Pure quote: does not mutate the ledger or reveal the true buyer from settlement.
export function marketPreview(s,at,id){
 if(['settle','nightSettle','verify','next','nextNight'].includes(id))return null;
 return marketApply(s,at,id);
}
