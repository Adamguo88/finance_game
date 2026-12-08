import {slots} from '../domain/cycle-slots.js';
import {cycleEpisode} from '../domain/cycle-episodes.js';
import {cashCalendar,cycleActions,cycleHost,cyclePreview,cycleQuote,cycleRescues,cycleStep,cycleStops,cycleStory,openings,seasonOf,weekOf} from '../domain/market-cycle.js';
const esc=x=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const moneyCycle=n=>(n<0?'−':'')+'NT$'+Math.abs(n).toLocaleString('zh-TW');
const m=moneyCycle;
const line=(k,v)=>'<div class="riskLine"><span>'+esc(k)+'</span><b>'+esc(v)+'</b></div>';
const on=(s,r)=>s.offset+r;
export function cycleCalendar(s){
 return '<section class="market-forecast cycle-calendar" aria-label="三週現金日曆"><p class="kicker">三週現金日曆</p><div class="cycle-dates">'+cashCalendar(s).map((r,i)=>'<div><b>第 '+r.week+' 週</b>'+
 line('早上先付',m(r.early))+line(i?'約定晚款':'傍晚試算',m(r.late))+'</div>').join('')+'</div><small>後兩週只列已知固定成本與約定款。營業收入和新事件不提前入帳。</small></section>';
}
export function cycleCommitments(s){
 return '<details class="market-clue"><summary>欠款、利息與收款承諾</summary>'+
  (s.debts.length?s.debts.map(d=>line('第 '+on(s,d.due)+' 週早｜'+d.label,m(d.amount)+(d.interest?'（息 '+m(d.interest)+'）':''))).join(''):'<p>沒有未清債務或分潤尾款。</p>')+
  s.invoices.map(i=>line('第 '+on(s,i.due)+' 週晚｜'+i.label,m(i.amount))).join('')+
  (s.lockUntil>=s.round?'<p>獨家約束至第 '+on(s,s.lockUntil)+' 週，不能同時接短班。</p>':'')+
  (s.shareUntil>=s.round?'<p>每週本業分潤少 '+m(s.shareRate)+'，持續到第 '+on(s,s.shareUntil)+' 週。</p>':'')+
  (s.slotPending===s.round+1?'<p>你和阿秀已核完班表，第 '+on(s,s.slotPending)+' 週去找孟叔談換檔。</p>':'')+
  (s.slotConcedeUntil>=s.round?'<p>讓時段約定：第 '+on(s,s.slotConcedeFrom)+'～'+on(s,s.slotConcedeUntil)+' 週，本業每週少 '+m(slots.concedeLoss)+'。</p>':'')+'</details>';
}
function diary(s){
 const f=s.review;
 const review=f?'<p>第 '+on(s,f.round)+' 週：早帳 '+m(f.need)+'，傍晚 '+(f.short?'原可收 ':'實收 ')+m(f.evening)+'；本業例行淨流 '+m(f.operating)+'，到期利息 '+m(f.interest||0)+'。</p>':'';
 return '<section class="cycle-review"><p class="kicker">本局到目前為止</p>'+review+
 line('借款用在舊到期款的週數',s.renewals+' 次')+line('已付利息 ∕ 以新款付的利息',m(s.interestPaid)+' ∕ '+m(s.financedInterest))+
 line('結清且本業撐住',s.streak+' 週（目標 3 週）')+
 (s.streak>=3?'<p>已連續三週沒有欠款，本業涵蓋例行成本；你可以繼續經營。</p>':'')+
 '<details class="market-clue" '+(s.ended?'open':'')+'><summary>哪一筆新錢還了哪一筆舊債</summary>'+
 (s.links.length?s.links.slice().reverse().map(x=>line('第 '+on(s,x.round)+' 週｜新借 #'+x.from+' → '+x.label,m(x.amount)+(x.interest?'（含舊息 '+m(x.interest)+'）':''))).join(''):'<p>還沒有新借款用於舊債。</p>')+'</details>'+
 '<details class="market-clue"><summary>近期現金帳本</summary>'+s.log.slice().reverse().map(x=>line('第 '+on(s,x.round)+' 週｜'+x.label,(x.amount>=0?'+':'')+m(x.amount)+' → '+m(x.balance))).join('')+'</details></section>';
}
function preview(s,at,id){
 const p=cyclePreview(s,at,id);
 if(!p)return '';
 const q=cycleQuote(p);
 return '<div class="market-preview">'+line('可用現金',m(s.cash)+' → '+m(p.cash))+
  line('所有未清款',m(cycleQuote(s).owed)+' → '+m(q.owed))+
  (q.short?'<p class="market-warn">照這樣做，早上仍差 '+m(q.short)+'。</p>':'<p>以目前條件，早上付完剩 '+m(p.cash-q.need)+'。</p>')+'</div>';
}
function quickNavigation(s,at,task,episode,routes){
 const spot=task.spot!==at?task.spot:null;
 const neighbors=cycleStops(s).filter(([place])=>place!==spot&&place!==at);
 if(!spot&&!neighbors.length)return '';
 const top=spot?'<button type="button" id="cycle-jump" data-cycle-rescue="'+esc(spot)+'">'+
  (task.kind==='rescue'?'去談補款方案':task.kind==='story'?'去找 '+esc(episode.name):'回 '+esc(episode.name)+' 處結算')+'</button>':'';
 return '<nav class="cycle-quick" aria-label="對話中的快捷導航">'+top+
 (neighbors.length?'<details class="cycle-neighbors"><summary>其他地點</summary><div class="choices">'+neighbors.map(([id,label])=>{
  const route=routes.find(v=>v.spot===id);
  return '<button type="button" class="back risk-option" data-cycle-rescue="'+esc(id)+'"><strong>'+esc(label)+'</strong>'+
   (route?'<small>'+esc(route.title)+(route.short?'，試算仍差 '+m(route.short)+'。':'，試算可補足缺口。')+'</small>':'')+'</button>';
 }).join('')+'</div></details>':'')+'</nav>';
}
export function cycleThread(ep,animate=false,compact=false){
 const t=ep?.thread;if(!t)return '';
 return '<section class="cycle-thread'+(animate?' cycle-scene-enter':'')+'" aria-label="本期故事進度">'+
  '<p class="cycle-thread-kicker">'+esc(t.topic)+'</p><ol class="cycle-thread-steps">'+t.steps.map((x,i)=>
  '<li '+(t.step===i+1?'aria-current="step"':i+1<t.step?'class="done"':'')+'>'+esc(x)+'</li>').join('')+'</ol>'+
  (!compact&&t.label?'<p class="cycle-thread-context">'+esc(t.label)+'</p>':'')+'</section>';
}
export function cycleCashEffect(delta){
 if(!delta)return '';
 return '<div class="cycle-cash-effect '+(delta>0?'positive':'negative')+'" role="status"><span>本次現金異動</span><strong>'+
  (delta>0?'+':'')+m(delta)+'</strong></div>';
}
export function renderCycle(s,at,name,person,id,enter=false){
 const q=cycleQuote(s), ended=!!s.ended, checkpoint=s.nextCheckpoint&&!ended;
 const actions=cycleActions(s,at),selected=actions.find(a=>a.id===id&&!a.reason);
 const episode=cycleEpisode(s), host=cycleHost(s), task=cycleStep(s);
 const routes=at===host?cycleRescues(s):[];
 const dropping=q.short>0&&selected?.id==='close';
 const normal=routes.length?actions.filter(a=>a.id!=='close'):actions;
 const displayWeek=checkpoint?weekOf(s)-1:weekOf(s);
 const headline=ended?(s.ended==='retired'?'你收起這季的帳本':'這一次，付款沒有撐過早上'):
  checkpoint?'季末結算':at===host?episode.title:at==='home'?'林姨的到期帳單':at==='market'?'小岑的週轉條件':at==='park'?'誰願意先讓一步？':at==='bread'?'能現領的班':'先讓本業撐住';
 const header='<div class="riskHead market-head"><div><p class="kicker">續季經營・'+esc(openings[s.opening].title)+'｜第 '+displayWeek+' 週</p><h2 tabindex="-1">'+headline+'</h2></div><button class="back" id="cycle-close">收起</button></div>';
 if(ended)return header+
  (s.ended==='failed'?'<div class="market-outcome short"><b>早上短缺 '+m(q.short)+'</b><p>傍晚可收 '+m(q.evening)+'，但這一局沒等到。'+(q.interest>Math.max(0,q.operating)?'這次到期利息 '+m(q.interest)+'，已超過本業例行淨流可負擔的金額。':'')+'</p></div>':
   '<div class="market-outcome"><b>收隊時現金 '+m(s.cash)+'</b><p>仍欠 '+m(q.owed)+'。這是結束遊玩，未清款沒有一筆勾銷。</p></div>')+
  diary(s)+cycleCommitments(s)+'<div class="choices"><button id="cycle-replay">用相同條件重玩續季</button><button id="cycle-title" class="back">回到玩法選單</button></div>';
 const talk=at===host
  ?'<p class="message">'+esc(episode.lead)+'</p><p class="cycle-quote">'+esc(episode.aside)+'</p>'
  :'<p class="message">'+esc(cycleStory(s,at))+'</p>';
 const context='<div class="riskNpc cycle-scene"><div>'+person+'</div><div><p class="kicker">'+esc(name)+'</p>'+talk+'</div></div>';
 const status='<p class="riskBalance '+(q.short?'short':'')+'">'+(q.short?'今天早上缺 '+m(q.short)+'；晚款不能補早帳。':'今天早上的帳已留足。')+
   (q.interest?' 早上帳單含利息 '+m(q.interest)+'。':'')+'</p>';
 const routeHelp=routes.length&&s.round===1&&s.opening==='gap'?'<p class="risk-note">下週傍晚可收 '+m(13000)+'。可以找小岑折價早收或改期，不一定要借新錢。</p>':'';
 const choices=selected?'<p class="message me">'+esc(selected.title)+'</p><p>'+esc(selected.desc)+'</p>'+preview(s,at,selected.id)+
   '<div class="choices">'+(dropping?'<button class="back" id="cycle-cancel">回去找補款方法</button><button class="back" id="cycle-confirm">確定結束本局</button>':'<button id="cycle-confirm">確認</button><button class="back" id="cycle-cancel">再想一下</button>')+'</div>':
   '<div class="choices riskChoices">'+normal.map(a=>'<button class="back risk-option" data-cycle-choice="'+a.id+'" '+(a.reason?'disabled':'')+'><strong>'+esc(a.title)+'</strong><small>'+esc(a.desc)+'</small>'+(a.reason?'<small class="riskReason">'+esc(a.reason)+'</small>':'')+'</button>').join('')+'</div>'+
   (routes.length?'<details class="market-clue cycle-give-up"><summary>放棄尋找補款</summary><p>如果確定不嘗試補款，才記下這一次的斷款結果。</p><button class="back" data-cycle-choice="close">先看結束本局的影響</button></details>':'');
 const footer='<details class="market-clue cycle-calendar-sheet"><summary>展開三週現金日曆</summary>'+cycleCalendar(s)+'</details>'+cycleCommitments(s);
 return header+
  (!checkpoint&&!selected?quickNavigation(s,at,task,episode,routes):'')+
  (!selected&&at===host?cycleThread(episode,enter):'')+
  (checkpoint?(selected?'':context+diary(s)):selected?'':context+status+routeHelp)+
  choices+footer+
  (!checkpoint&&s.plan.pressures.length?'<p class="risk-note">本週已揭露：'+esc(s.plan.pressures.map(x=>x.label).join('、'))+'</p>':'')+
  (!checkpoint&&s.notes.length?'<p class="risk-note">'+esc(s.notes.at(-1).msg)+'</p>':'')+
  (!checkpoint&&s.review?'<details class="market-clue"><summary>上一週與借還紀錄</summary>'+diary(s)+'</details>':'');
}
