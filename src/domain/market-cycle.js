import {marketThread} from './cycle-threads.js';
import {bakeryActions,bakeryApply,bakeryArc} from './cycle-bakery.js';
import {slots,slotSurveyAvailable,slotDealAvailable,slotCovered,slotConceded} from './cycle-slots.js';
import {cycleEpisode} from './cycle-episodes.js';
// MKT-C: endless continuation. All amounts are fictional whole TWD.
export const openings={
 gap:{title:'差一口氣',desc:'有一筆 NT$13,000 已驗收的貨款下週才收，今天卻有舊債到期。'},
 spiral:{title:'借來還債',desc:'沒有大筆尾款能等。下週起，原本的本業連固定成本都付不完。'}
};
const book=(s,label,amount)=>({...s,cash:s.cash+amount,net:s.net+amount,log:[...s.log,{round:s.round,label,amount,balance:s.cash+amount}].slice(-96)});
const say=(s,msg)=>({...s,notes:[...s.notes,{round:s.round,msg}].slice(-20)});
const nt=n=>'NT$'+n.toLocaleString('zh-TW');
const owed=s=>s.debts.reduce((n,d)=>n+d.amount,0);
const nextDue=s=>s.debts.filter(d=>d.due<=s.round).sort((a,b)=>a.due-b.due||a.id-b.id);
const overdue=s=>nextDue(s).filter(d=>d.extended!==true)[0];
const hash=(seed,round)=>{let x=(seed+Math.imul(round,0x9e3779b9))>>>0;x=Math.imul(x^(x>>>16),0x21f0aaad);x=Math.imul(x^(x>>>15),0x735a2d97);return (x^(x>>>15))>>>0;};
export const roundTier=round=>round<4?1:round<9?2:round<16?3:4;
export const weekOf=s=>s.offset+s.round;
export const seasonOf=s=>Math.floor((weekOf(s)-1)/5)+1;
const labels={truck:'改走便道的運費',rent:'市場公共設備費',overlap:'臨時換班費',margin:'隔壁攤搶了好時段'};
function operations(s){
 if(bakeryArc(s))return {cost:s.round===1?0:3000,income:4650};
 if(s.lean)return {cost:s.round===1?0:2600,income:s.opening==='spiral'?3300:3900};
 return {cost:s.round===1?0:s.opening==='spiral'?5000:3900,income:s.opening==='spiral'?3500:5100};
}
function plan(s){
 const n=hash(s.seed,s.round),tier=roundTier(s.round),ops=operations(s);
 // Known costs are frozen on entering a round. Layer up to two shocks, not larger rent each week.
 if(bakeryArc(s))return {tier,pressures:[],agenda:[],delayId:null};
 const canLayer=s.cash>=ops.cost+8500&&!s.debts.some(d=>d.due<=s.round+1);
 const choices=marketThread(s).pressures||['truck','rent','overlap','margin'];
 const chosen=n%choices.length;
 const base=tier===1?[]:[choices[chosen]];
 if(tier>=3&&canLayer)base.push(choices[(chosen+1)%choices.length]);
 const pressures=base.map(id=>({id,label:labels[id],cost:id==='rent'?1550:id==='overlap'?1150:id==='truck'?1150:0,loss:id==='margin'?750:0}));
 const receivable=s.invoices.find(r=>r.kind==='order'&&!r.delayed&&r.due===s.round);
 const agenda=[];
 if(tier>=2){
  if(!s.pivoted&&s.lockUntil<s.round&&((n>>>4)%3!==0))agenda.push('order');
  if(!s.shareUntil||s.shareUntil<s.round){
   if(s.round===4||s.profile==='coop'||(n>>>8)%3===0||tier>=3&&canLayer)agenda.push('partner');
  }
  if(receivable)agenda.push('delay');
 }
 // A third term may collide with pressures at higher difficulty, but decisions to sign are optional.
 return {tier,pressures,agenda,delayId:receivable?.id??null};
}
export function startCycle(opening='gap',options={}){
 const valid=openings[opening]?opening:'gap';
 const inherited=Number.isSafeInteger(options.cash)&&options.cash>=0;
 const cash=inherited?options.cash:6000;
 const s={opening:valid,cash,initialCash:cash,net:0,offset:inherited?5:0,round:1,profile:options.profile??'independent',
  seed:Number.isSafeInteger(options.seed)?options.seed:Math.floor(Math.random()*2**32),nextId:3,
  sceneRound:0,recordHelp:false,bakeryStart:options.profile==='steady'?1:0,bakeryTerm:null,slotPending:0,slotCoverUntil:0,slotConcedeFrom:0,slotConcedeUntil:0,
  debts:[{id:1,label:'承接貨款的舊債',due:1,amount:10000,interest:500,extended:false}],
  invoices:valid==='gap'?[{id:2,label:'已驗收貨款',due:2,amount:13000,kind:'initial'}]:[],
  business:null,funding:null,loanThis:null,lean:false,sold:false,pivoted:false,lockUntil:0,shareUntil:0,shareRate:0,
  lastDelay:0,streak:0,recoveries:0,renewals:0,paidRounds:0,peakDebt:10000,interestPaid:0,financedInterest:0,nextCheckpoint:false,ended:null,
  log:[],links:[],notes:[],review:null,origin:inherited?options.origin??'第一季':''};
 return {...s,plan:plan(s)};
}
export function cycleQuote(s){
 const op=operations(s), plan=s.plan;
 const pressures=plan.pressures.filter(p=>!(p.id==='truck'&&s.pivoted)&&!(p.id==='margin'&&slotCovered(s)));
 const debts=nextDue(s);
 const bills=[...debts.map(d=>({label:d.label,amount:d.amount,debt:d})),
  ...(op.cost?[{label:'本業固定成本',amount:op.cost}]:[]),
  ...pressures.filter(p=>p.cost).map(p=>({label:p.label,amount:p.cost}))];
 const salaried=!!bakeryArc(s);
 const earned=Math.max(0,op.income-(!salaried&&slotConceded(s)?slots.concedeLoss:0)-(!salaried&&s.sold?350:0)-(s.shareUntil>=s.round?s.shareRate:0)-pressures.reduce((n,p)=>n+p.loss,0));
 const dueInvoices=s.invoices.filter(i=>i.due<=s.round);
 const evening=earned+dueInvoices.reduce((n,i)=>n+i.amount,0);
 const need=bills.reduce((n,b)=>n+b.amount,0);
 return {bills,debts,need,short:Math.max(0,need-s.cash),earned,dueInvoices,evening,owed:owed(s),interest:debts.reduce((n,d)=>n+(d.interest||0),0),
  operating:earned-op.cost-pressures.reduce((n,p)=>n+p.cost,0)};
}
const sizes=[[6000,500,7200],[10000,700,12100],[14000,1000,17100],[20000,1400,24500]];
export function loanOffer(s){
 const q=cycleQuote(s);
 if(s.ended||s.funding||!q.short)return null;
 const max=s.renewals>=3?14000:24500;
 const premium=Math.min(1250,s.renewals*250);
 const result=sizes.find(([a,f,m])=>a-f>=q.short&&q.owed-q.debts.reduce((t,d)=>t+d.amount,0)+m+premium<=max);
 if(!result)return null;
 const [gross,fee,standard]=result,repay=standard+premium;
 return {gross,fee,repay,interest:repay-gross,premium,net:gross-fee,due:s.round+2};
}
const action=(id,title,desc,reason='')=>({id,title,desc,reason});
const resource=(s,id)=>s.invoices.find(x=>x.id===id&&x.due===s.round);
const factorable=s=>s.invoices.filter(x=>x.due>s.round).sort((a,b)=>a.due-b.due)[0];
const orderTerms=s=>s.plan.tier>=4
 ? {cost:5700,receipt:9400,advance:2700,net:8150,lag:4,exclusive:2}
 :s.plan.tier===3?{cost:4400,receipt:7250,advance:2100,net:6350,lag:3,exclusive:1}
 :{cost:2700,receipt:4150,advance:1500,net:3550,lag:2,exclusive:1};
const partnerTerms=s=>({cash:3100,share:(s.renewals>=2?1150:950)-(s.recordHelp?200:0),tail:800});
const narrate={
 office:'美伶先看你原本簽了哪些條件，再看新的一週有沒有空間。',
 shop:'阿哲捲起防水布，清點這週還能留下哪些設備。',
 home:'林姨把帳簿攤在門口：「天亮先付。傍晚才到的錢，等收到了再算。」',
 bread:'宜君還有一班能現領的盤點。不過你接了這個班，就不能同週去接大單或跟人改合約。',
 grocery:'阿秀說，縮攤能讓一週的固定費用變小，但貨種少了，收入也會少一些。她也願意收你一件設備。',
 market:'小岑願意先把到期日、實拿和要還多少全部寫清楚。「別因為這週有繳就以為洞補起來了。」',
 park:'孟叔把客人與攤主的兩張條件攤開。各自都有自己要保的錢。'
};
export const cycleHost=s=>cycleEpisode(s).npc;
export function cycleMeet(s,at){return !s.ended&&!s.nextCheckpoint&&at===cycleHost(s)&&s.sceneRound!==s.round?{...s,sceneRound:s.round}:s;}
export function cycleStory(s,place){const e=cycleEpisode(s);return e.npc===place?e.lead+e.aside:narrate[place]||'今天這裡沒有新的安排，可去找方才帳本上提到的人。';}
export function cycleActions(s,at){
 if(s.ended)return [];
 if(s.nextCheckpoint)return at===cycleHost(s)?[
  action('continue','繼續下一季','保留本季現金、欠款和來往條件，下一週繼續。'),
  ...(s.profile!=='steady'?[action('pivot','轉做固定班，再開始下一季','現在付 NT$2,500 轉職；之後固定營收 NT$4,650、固定成本 NT$3,000，舊債照還。放棄新的墊貨大單。',s.cash<2500?'手上現金不足。':'')]:[]),
  action('retire','收隊，保留這季結算','在這裡結束本局；尚欠金額仍列在帳本。')
 ]:[];
 const q=cycleQuote(s),out=bakeryActions(s,at);
 if(at===cycleHost(s)&&s.sceneRound===s.round)out.push(action('close',q.short?'確認無法付款，結束本局':'繳清早帳，結算本週',q.short?'早上仍差 '+nt(q.short)+'。不會先領晚上的錢。':'先付 '+nt(q.need)+'，傍晚結算 '+nt(q.evening)+'。'));
 if(s.profile!=='steady'&&s.round===2&&at==='bread'&&!s.business)out.push(action('record','幫宜君把出貨簿對清楚','這週不領現領短班的工錢；孟叔之後談合夥時，每週少拿 NT$200。'));
 if(at==='bread'&&!s.business)out.push(action('work','接宜君的現領短班','立刻入帳 NT$2,200；這一週不再接受其他工作或改約。',s.lockUntil>=s.round?'你承諾獨家出貨，這週沒有空班。':''));
 if(at==='grocery'){
  if(slotSurveyAvailable(s))out.push(action('checkSlots','陪阿秀核對夜市班表','本週不領短班薪水；把核對結果交給孟叔，下週才有機會談換檔。',s.lockUntil>=s.round?'你有優先交件的承諾，這週沒有空。':''));
  if(!s.lean&&s.profile!=='steady'&&!s.business)out.push(action('cut','縮攤，降低之後的固定成本','現在付 NT$1,200 整理；本週起固定成本 NT$2,600，傍晚本業收入會下降。',s.cash<1200?'現金不足。':''));
 }
 if((at==='grocery'&&s.profile!=='steady'||at==='shop'&&s.round===3&&s.profile!=='steady')&&!s.sold&&!s.business)out.push(action('sell','出清設備救急','一次性現領 NT$4,200；之後每週本業收入減 NT$350。不能反覆賣。'));
 if(at==='market'&&!s.funding){
  const loan=loanOffer(s);
  if(loan)out.push(action('borrow','借新錢補今天的缺口','本金 '+nt(loan.gross)+'，先扣 '+nt(loan.fee)+'，實拿 '+nt(loan.net)+'；第 '+(s.offset+loan.due)+' 週早上還 '+nt(loan.repay)+'（含利息 '+nt(loan.interest)+'）。'+(loan.premium?'循環續借使這次利息多 '+nt(loan.premium)+'。':'')));
  const due=overdue(s);
  if(due){
   const part=Math.floor(due.amount/4);
   out.push(action('renegotiate','找原債主談延期','現在先還 '+nt(part)+'。剩餘追加 NT$900，延兩週繳，這筆不能再改期。',s.cash<part?'連最低先付款都不足。':s.lastDelay&&s.round-s.lastDelay<2?'上次才改過期，對方這週不再讓步。':''));
  }
  const invoice=factorable(s);
  if(invoice)out.push(action('factor','折價提前收尾款','原第 '+(s.offset+invoice.due)+' 週的「'+invoice.label+'」 '+nt(invoice.amount)+'，改現在收 '+nt(Math.floor(invoice.amount*.74))+'，後面不再入帳。'));
 }
 if(at==='park'&&!s.business){
  if(slotDealAvailable(s)){
   out.push(action('shareSlot','合併攤位，一起守時段','今天先付 '+nt(slots.jointCost)+'，兩週後傍晚分回 '+nt(slots.jointReceipt)+'。本週與下週不受搶時段少賣影響；下週要優先交貨、不能接短班。',s.lockUntil>=s.round?'這週已有優先交貨的承諾。':s.cash<slots.jointCost?'現金不夠。':''));
   out.push(action('sellSlot','讓出時段，現在收款','今天現領 '+nt(slots.concedeCash)+'；接下來兩週本業各少 '+nt(slots.concedeLoss)+'。',s.lockUntil>=s.round?'已對現有客戶承諾優先出貨，不能讓出時段。':''));
  }
  const o=orderTerms(s);
  if(s.plan.agenda.includes('order')&&s.lockUntil<s.round)out.push(
   action('order','接大單，先墊貨款','現在付 '+nt(o.cost)+'，'+o.lag+' 週後傍晚收 '+nt(o.receipt)+'。',s.cash<o.cost?'現金不足。':''),
   action('deposit','少賺一點，換今天先收訂金','今天先收 '+nt(o.advance)+' 並付 '+nt(o.cost)+'；'+o.lag+' 週後傍晚收 '+nt(o.net-o.advance)+'。對方要求接下來 '+o.exclusive+' 週優先交件，不能兼接短班。',s.cash+o.advance<o.cost?'訂金仍不夠墊貨。':''));
  if(s.plan.agenda.includes('partner')&&s.shareUntil<s.round){
   const p=partnerTerms(s);
   out.push(action('partner','讓合夥人先出週轉金','今天拿 '+nt(p.cash)+'；本週起連三週各少分 '+nt(p.share)+'，兩週後再分給對方 '+nt(p.tail)+'。'+(s.renewals>=2?'他看到續借紀錄，要求更多分潤。':'')+(s.recordHelp?'他也記得你核過出貨簿，願意每週少拿 NT$200。':'')));
  }
  if(s.plan.agenda.includes('delay')&&resource(s,s.plan.delayId))out.push(action('delay','同意客戶晚兩週結款','今天的這筆尾款改為兩週後領，客戶多給 NT$650。拒絕不必操作，可照原約收款。'));
 }
 return out;
}
const pushDebt=(s,d)=>({...s,nextId:s.nextId+1,debts:[...s.debts,{id:s.nextId,extended:false,...d}]});
const pushInvoice=(s,r)=>({...s,nextId:s.nextId+1,invoices:[...s.invoices,{id:s.nextId,...r}]});
function advance(s,at,id){
 if(id==='continue')return {...s,nextCheckpoint:false};
 if(id==='retire')return {...s,ended:'retired'};
 if(id==='pivot'){
  const n=say(book({...s,pivoted:true,profile:'steady',bakeryStart:s.round,bakeryTerm:null,nextCheckpoint:false},'轉職準備費',-2500),'你轉做固定班，舊債沒有消失。');
  return {...n,plan:plan(n)};
 }
 if(id==='close'){
  const q=cycleQuote(s);
  if(q.short)return {...s,ended:'failed',review:{round:s.round,short:q.short,need:q.need,evening:q.evening,operating:q.operating,interest:q.interest,borrowed:0}};
  let n=s,unborrowed=Math.max(0,s.cash-(s.loanThis?.net??0)),borrowed=s.loanThis?.net??0;
  const links=[];
  for(const b of q.bills){
   if(b.debt&&borrowed&&b.amount>unborrowed){
    const from=Math.min(b.amount-unborrowed,borrowed);
    links.push({round:s.round,from:s.loanThis.id,to:b.debt.id,label:b.label,amount:from,interest:Math.min(from,b.debt.interest||0)});
    borrowed-=from;
   } else if(b.amount>unborrowed)borrowed=Math.max(0,borrowed-(b.amount-unborrowed));
   unborrowed=Math.max(0,unborrowed-b.amount);
   n=book(n,'早上｜'+b.label,-b.amount);
  }
  n=book(n,bakeryArc(s)?'傍晚｜麵包坊薪資淨入帳':'傍晚｜本業收入',q.earned);
  for(const i of q.dueInvoices)n=book(n,'傍晚｜'+i.label,i.amount);
  const nextDebts=n.debts.filter(d=>d.due>s.round),op=q.operating+(s.business==='work'?2200:0);
  const streak=!nextDebts.length&&!s.loanThis&&s.funding!=='factor'&&s.business!=='sell'&&op>=0&&n.cash>=operations(s).cost?s.streak+1:0;
  n={...n,debts:nextDebts,invoices:n.invoices.filter(i=>i.due>s.round),round:s.round+1,paidRounds:s.paidRounds+1,streak,interestPaid:s.interestPaid+q.interest,financedInterest:s.financedInterest+links.reduce((a,x)=>a+x.interest,0),
   recoveries:s.recoveries+(streak===3?1:0),renewals:s.renewals+(links.length?1:0),peakDebt:Math.max(s.peakDebt,q.owed),
   links:[...s.links,...links].slice(-24),nextCheckpoint:s.round%5===0,business:null,funding:null,loanThis:null,
   review:{round:s.round,short:0,need:q.need,evening:q.evening,operating:op,interest:q.interest,borrowed:links.reduce((a,x)=>a+x.amount,0)}};
  return {...n,plan:plan(n)};
 }
 if(id==='borrow'){
  const l=loanOffer(s);if(!l)return null;
  const n=pushDebt(s,{label:'新短借 #'+s.nextId,amount:l.repay,interest:l.interest,due:l.due});
  return book(book({...n,funding:id,loanThis:{id:s.nextId,net:l.net},peakDebt:Math.max(s.peakDebt,owed(n))},'短借撥款 #'+s.nextId,l.gross),'預扣手續費',-l.fee);
 }
 if(id==='renegotiate'){
  const d=overdue(s),pay=Math.floor(d.amount/4),amount=d.amount-pay+900;
  let n=book({...s,funding:id,lastDelay:s.round,debts:s.debts.map(v=>v.id===d.id?{...v,amount,interest:900,due:s.round+2,extended:true}:v)},'改期・先還 '+d.label,-pay);
  return say({...n,peakDebt:Math.max(s.peakDebt,owed(n))},nt(d.amount)+' → 現在先付 '+nt(pay)+'；改期仍欠 '+nt(amount)+'。');
 }
 if(id==='factor'){
  const i=factorable(s);
  return book({...s,funding:id,invoices:s.invoices.filter(v=>v.id!==i.id)},'折價早收｜'+i.label,Math.floor(i.amount*.74));
 }
 const bakery=bakeryApply(s,id,book,say,pushInvoice);if(bakery)return bakery;
 if(id==='checkSlots')return say({...s,business:id,slotPending:s.round+1},'你和阿秀核完時段表。孟叔答應下週找另一攤坐下來談。');
 if(id==='shareSlot'){
  const n=book({...s,business:id,slotCoverUntil:s.round+1,lockUntil:s.round+1},'聯合攤備貨',-slots.jointCost);
  return say(pushInvoice(n,{label:'聯合攤分款',due:s.round+2,amount:slots.jointReceipt,kind:'slot'}),
    '你和另一攤同意併位；有共同時段，但下週得先給對方留出交貨時間。');
 }
 if(id==='sellSlot')return say(book({...s,business:id,slotConcedeFrom:s.round+1,slotConcedeUntil:s.round+2},
  '讓出熱門時段',slots.concedeCash),'你換到現在能用的錢。兩週內好時段都是別人的，收入會少一些。');
 if(id==='record')return say({...s,business:id,recordHelp:true},'你幫宜君核完出貨簿。她請你把一起核過的那一頁帶給孟叔。');
 if(id==='work')return book({...s,business:id},'現領短班',2200);
 if(id==='cut')return say(book({...s,lean:true,business:id},'縮攤調整費',-1200),'你減少了每週固定成本，未來也放棄一部分營業額。');
 if(id==='sell')return book({...s,sold:true,business:id},'一次性設備現領款',4200);
 const o=orderTerms(s);
 if(id==='order')return pushInvoice(book({...s,business:id},'大單墊貨款',-o.cost),{label:'大單尾款 #'+s.nextId,due:s.round+o.lag,amount:o.receipt,kind:'order'});
 if(id==='deposit'){
  const n=book(book({...s,business:id,lockUntil:s.round+o.exclusive},'大單現收訂金',o.advance),'有訂金大單墊貨',-o.cost);
  return pushInvoice(n,{label:'有訂金大單尾款 #'+s.nextId,due:s.round+o.lag,amount:o.net-o.advance,kind:'order'});
 }
 if(id==='partner'){
  const p=partnerTerms(s),n=book({...s,business:id,shareUntil:s.round+2,shareRate:p.share},'合夥人現付週轉金',p.cash);
  return pushDebt(n,{label:'合夥追加分潤',due:s.round+2,amount:p.tail});
 }
 if(id==='delay'){
  const i=resource(s,s.plan.delayId);
  return say({...s,business:id,invoices:s.invoices.map(v=>v.id===i.id?{...v,due:v.due+2,amount:v.amount+650,delayed:true}:v)},i.label+'改成兩週後領，追加 NT$650；今天沒有這筆入帳。');
 }
 return null;
}
export function cycleApply(s,at,id){
 const a=cycleActions(s,at).find(x=>x.id===id&&!x.reason);return a?advance(s,at,id):null;
}
export function cyclePreview(s,at,id){
 if(['close','retire','continue'].includes(id))return null;
 return cycleApply(s,at,id);
}
export function cycleStops(s){
 return [['market','小岑・週轉與帳期'],['bread','宜君・現領短班'],['grocery','阿秀・調整本業'],['park','孟叔・客戶與合夥條件'],['shop','阿哲・出清設備']]
  .filter(([at])=>cycleActions(s,at).length);
}
export function cashCalendar(s){
 // Preview known bills only, exclude hypothetical future events. End-of-day receipts cannot fund mornings.
 const op=operations({...s,round:Math.max(2,s.round)});
 return [s.round,s.round+1,s.round+2].map(t=>{
  if(t===s.round){const q=cycleQuote(s);return {week:s.offset+t,early:q.need,late:q.evening,label:'含已揭露的本週收支'};}
  const early=s.debts.filter(d=>d.due===t).reduce((x,d)=>x+d.amount,0)+op.cost;
  const late=s.invoices.filter(i=>i.due===t).reduce((x,d)=>x+d.amount,0);
  return {week:s.offset+t,early,late,label:'只列已知成本／約定款'};
 });
}

// Only recommend actions that actually lower the current morning shortfall.
// Evaluating a route is a pure quote: no cash, time or funding slot is spent.
const rescueOrder=['factor','renegotiate','sell','work','partner','borrow','cut','deposit','sellSlot'];
export function cycleRescues(s){
 if(s.ended||s.nextCheckpoint)return [];
 const gap=cycleQuote(s).short;
 if(!gap)return [];
 return cycleStops(s).flatMap(([spot,place])=>cycleActions(s,spot).flatMap(a=>{
  if(a.reason||!rescueOrder.includes(a.id))return [];
  const preview=cyclePreview(s,spot,a.id);
  if(!preview)return [];
  const short=cycleQuote(preview).short;
  return short<gap?[{spot,place,id:a.id,title:a.title,short}]:[];
 })).sort((a,b)=>a.short-b.short||rescueOrder.indexOf(a.id)-rescueOrder.indexOf(b.id));
}
export function cycleStep(s){
 if(s.ended)return {spot:null,kind:'ended'};
 const spot=cycleHost(s);
 if(s.nextCheckpoint)return {spot,kind:'checkpoint'};
 if(s.sceneRound!==s.round)return {spot,kind:'story'};
 const option=cycleRescues(s)[0];
 return option?{spot:option.spot,kind:'rescue'}:{spot,kind:'settle'};
}
export const cycleGoal=s=>cycleStep(s).spot;
