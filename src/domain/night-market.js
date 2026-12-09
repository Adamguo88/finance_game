import {formatMoney as nt} from './money.js';
import {bakeryEligible, coopEligible} from './market-commitments.js';
// MKT-02: operating terms, logistics and a last-resort cash bridge.
export const MARKET_WEEKS=5;
export const MARKET_TARGET=32000;
export const stalls={
  premium:{name:'簽橋頭大攤',cost:9500,fee:4500,clear:27000,cover:21000,wet:13500},
  shared:{name:'和阿秀合攤',cost:4000,fee:1500,clear:14500,cover:13500,wet:9500},
  coop:{name:'加入聯合攤位',cost:6000,fee:2000,clear:24500,cover:22000,wet:22000},
  steady:{name:'接宜君的固定班',cost:0,fee:0,clear:12500,cover:12500,wet:12500},
  helper:{name:'不租攤，接夜市支援班',cost:0,fee:0,clear:4200,cover:4200,wet:4200}
};
export const season={
  base:5000, rush:5500, cover:2400, deposit:3500, invoiceReduction:4000,
  exit:2500, bridgePrincipal:6000, bridgeFee:500, bridgeDue:7200
};
export function nextConditions(buyer,weather){
  return buyer==='real'?['fake',weather]:['real',weather==='rain'?'clear':'rain'];
}

export function nightProjection(s){
 const booth=stalls[s.booth]||null, wet=s.marketWeather==='rain', covered=s.prep==='cover'||s.booth==='coop';
 const active=!!booth&&!['helper','steady'].includes(s.booth);
 const bills=[['前季貨款',season.base]];
 if(booth?.fee)bills.push(['合約設備費',booth.fee]);
 if(active&&wet&&!covered)bills.push(['雨天緊急搬運',season.rush]);
 const gross=booth?(wet?(covered?booth.cover:booth.wet):booth.clear):0;
 const invoice=gross-(s.prep==='advance'?season.invoiceReduction:0);
 const repay=s.bridge?season.bridgeDue:0;
 const need=bills.reduce((n,[,v])=>n+v,0);
 return {bills,need,gap:Math.max(0,need-s.cash),invoice,repay,total:s.cash-need+invoice-repay,
   possibleNeed:need+(active&&!wet&&!covered?season.rush:0)};
}

const action=(id,label,desc,disable='')=>({id,label,desc,disabled:!!disable,reason:disable});
const shortage=(s,n)=>s.cash<n?'現金不足以支付這筆費用。':'';
export const nightDestination=s=>s.booth==='steady'?'bread':s.booth==='coop'?'grocery':'park';
const originalBooths=['premium','shared','helper'];
export function nightActions(s,at){
 if(s.week===4){
  if(!s.booth){
   const ids=at==='park'?originalBooths:at==='grocery'&&coopEligible(s)?['coop']:at==='bread'&&bakeryEligible(s)?['steady']:[];
   return ids.map(id=>{
    const b=stalls[id];
    return action(id,b.name,
     '現在付 '+nt(b.cost)+'，明早設備費 '+nt(b.fee)+'（另有前季貨款）。晴天傍晚可結 '+nt(b.clear)+'。'+
     (id==='coop'?' 包含共用有棚車，下雨不收追加搬運費。':id==='steady'?' 不買攤、不受雨天搬運影響；第 5 週到麵包店結算。':''),shortage(s,b.cost));
   });
  }
  if(at==='grocery'&&['premium','shared'].includes(s.booth)&&!s.prep)
   return [
    action('cover', '預約有棚貨車', '現在付 '+nt(season.cover)+'。下雨時免付緊急搬運費，貨也比較不會報廢。晴天不退訂金。',shortage(s,season.cover)),
    action('advanceNight','收場地方預付款','現在收 '+nt(season.deposit)+'，傍晚款扣 '+nt(season.invoiceReduction)+'。這個備貨時段就不能再訂車。')
   ];
  if(at===nightDestination(s)&&s.booth)return [action('nextNight','進入第 5 週','推進後不能再安排備貨。'+(s.shiftPlan==='rescheduled'?' 改期盤點仍未完成，繼續會記作未赴約。':''))];
 }
 if(s.week===5){
  const p=nightProjection(s);
  if(at==='market'&&p.gap&&!s.bridge){
   return [action('bridge','接受短借，補早上的缺口','現在拿 '+nt(season.bridgePrincipal)+'，先扣手續費 '+nt(season.bridgeFee)+'；今天傍晚必須還 '+nt(season.bridgeDue)+'，不能延期。',
    p.gap>season.bridgePrincipal-season.bridgeFee?'這筆短借仍不足以繳清早上的錢。':p.invoice<season.bridgeDue?'傍晚收入不足以償還，市場拒絕承作。':'')];
  }
  if(at===nightDestination(s))return [
   ...(!['helper','steady'].includes(s.booth)&&s.prep!=='advance'&&!s.bridge?[action('exitStall','認賠退攤，改做支援班',
     '現在付 '+nt(season.exit)+'，原攤費不退。取消設備及緊急搬運費，仍須繳前季貨款，晚上只領支援班工錢。',shortage(s,season.exit))]:[]),
   action('nightSettle',p.gap?'確認早上無法付款，查看結局':'付清早上的款項，等到收攤',
    p.gap?'晚上的營收不能補這一刻的缺口。':'先逐筆付款，再收夜市結算款；已有短借也會當晚清償。')
  ];
 }
 return [];
}

export function nightApply(s,id,write,note){
 if(s.week===4&&stalls[id]){
  let n={...s,booth:id};const b=stalls[id];
  if(b.cost)n=write(n,'夜市攤位簽約費',-b.cost);
  return note(n,'和孟叔確認：「'+b.name+'」。');
 }
 if(id==='cover')return note(write({...s,prep:'cover'},'預約有棚貨車',-season.cover),'阿秀幫你留了有棚貨車。天晴不退訂金，下雨免臨時搬運。');
 if(id==='advanceNight')return note(write({...s,prep:'advance'},'場地方預付營業款',season.deposit),'你用傍晚的一部分營收換現金；剩餘尾款會少 '+nt(season.invoiceReduction)+'。');
 if(id==='nextNight')return {...s,week:5};
 if(id==='bridge'){
  const funded=write({...s,bridge:true},'短借撥款',season.bridgePrincipal);
  return note(write(funded,'短借手續費',-season.bridgeFee),'短借只能補今天的缺口，傍晚要還 '+nt(season.bridgeDue)+'。');
 }
 if(id==='exitStall'){
  return note(write({...s,booth:'helper',retreated:true},'退攤違約金',-season.exit),'你認賠退攤。已付的攤費不退，今天改領支援班的固定報酬。');
 }
 if(id==='nightSettle'){
  const p=nightProjection(s);
  if(p.gap)return {...note(s,'結算停在夜市開攤前：早上要付 '+nt(p.need)+'，手上只有 '+nt(s.cash)+'，傍晚款未入帳。'),ending:'failed',gap:p.gap};
  let n=s;
  for(const [name,cost] of p.bills)n=write(n,'早上｜'+name,-cost);
  n=write(n,s.booth==='helper'?'傍晚｜夜市支援班':s.booth==='steady'?'傍晚｜麵包坊固定班工錢':'傍晚｜夜市結算款',p.invoice);
  if(p.repay)n=write({...n,bridge:false},'傍晚｜短借還款',-p.repay);
  return {...n,ending:n.cash>=MARKET_TARGET?'clear':'survived'};
 }
 return null;
}
