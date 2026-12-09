import {lifeEndings, marketStory} from '../content/dialogue/market/first-season.js';
import {formatMoney as money} from '../domain/money.js';
import {bakeryEligible, coopEligible, promiseLabel} from '../domain/market-commitments.js';
import {RENT, orders, expected, marketActions, marketPreview} from '../domain/market.js';
import {MARKET_TARGET, MARKET_WEEKS, nightProjection, season, stalls} from '../domain/night-market.js';
const esc=x=>String(x).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const line=(k,v)=>'<div class="riskLine"><span>'+esc(k)+'</span><b>'+esc(v)+'</b></div>';
export const weekTitle=['一早的貨單','一張剛好能救你的訂單','早上先繳租','這一季，要站在哪裡？','最後一筆到期款'];
const stamps=['接單','邀約','房租','簽攤','結算'];
export const marketGoal=s=>s.week<4?'先守住第 3 週早上的房租':'季末結算後，留下 '+money(MARKET_TARGET)+' 周轉金';
export function upcoming(s){
 const late=s.week>=4;
 return late?nightProjection(s):{...expected(s),need:RENT,repay:0};
}
export function marketStops(s){
 if(s.ending)return [];
 if(s.week===1&&!s.shiftPlan)return [['bread','宜君・接下下週的工作']];
 if(s.week===2&&s.offered){
  const rows=[];
  if(!s.afternoon)rows.push(['market','小岑・查證、預付或驗貨']);
  if(marketActions(s,'bread').length)rows.push(['bread','宜君・赴約、改期或短班']);
  return rows;
 }
 if(s.week===4){
  const rows=[];
  if(s.shiftPlan==='rescheduled'||!s.booth&&bakeryEligible(s))rows.push(['bread','宜君・完成盤點或談固定班']);
  if(!s.booth&&coopEligible(s))rows.push(['grocery','阿秀・談聯合攤位']);
  if(['premium','shared'].includes(s.booth)&&!s.prep)rows.push(['grocery','阿秀・安排備貨']);
  return rows;
 }
 if(s.week===5&&marketActions(s,'market').length)return [['market','小岑・詢問短借條件']];
 return [];
}
export function commitments(s){
 const primary=promiseLabel(s);
 const branch=s.inspected?'已驗貨，聯合攤位等你回覆。':
  s.route==='staged'&&s.week===2?'想與阿秀合夥，可先和小岑驗貨。':'';
 return '<section class="market-promises" aria-label="承諾手記"><p class="kicker">承諾手記</p><b>'+esc(primary)+'</b>'+
  (branch?'<small>'+esc(branch)+'</small>':'')+'</section>';
}
export function timeline(s){
 return '<ol class="market-timeline" aria-label="五週進度">'+stamps.map((x,i)=>
 '<li class="'+(i+1===s.week?'now':i+1<s.week?'past':'')+'" '+(i+1===s.week?'aria-current="step"':'')+'><b>'+(i+1)+'</b><span>'+x+'</span></li>').join('')+'</ol>';
}
export function forecast(s){
 if(s.ending)return '';
 const f=upcoming(s), late=s.week>=4;
 const morning=late?f.bills.map(([label,value])=>line(label,money(value))).join(''):line('房租',money(RENT));
 const evening=late?(s.booth?line('本局情境試算',money(f.invoice)):'<p>尚未簽攤，不列營業款。</p>')+(f.repay?line('短借還款','−'+money(f.repay)):''):
 (s.route?line('原訂單／白班・已約定',money(f.base)):'')+(s.week>=2?'<p>'+esc(f.side)+'</p>':'<p>尚未選擇接單方式。</p>');
 return '<section class="market-forecast" aria-label="收付款時程"><div class="market-forecast-top"><p class="kicker">第 '+(late?5:3)+' 週收付款</p><small>晚上的錢不能付早上的帳</small></div>'+
 '<div class="market-lanes"><div><b class="market-time">早上先付</b>'+morning+'</div><div><b class="market-time">傍晚才收</b>'+evening+'</div></div>'+
 '<p class="riskBalance '+(f.gap?'short':'')+'">'+
 (f.gap?'照目前安排，早上還差 '+money(f.gap)+'。':'照目前安排，先付 '+money(f.need)+'，手上剩 '+money(s.cash-f.need)+'。')+
 '</p></section>';
}
function clues(s){
 if(s.week===2&&s.offered)return '<details class="market-clue"><summary>查看邀約上的線索</summary><p>這位買方沒有從市場平時的窗口聯繫，並要求提早付款。這些不是詐騙的證明，附近的小岑可以用既有資料核對。</p></details>';
 if(s.week>=4)return '<details class="market-clue" '+(!s.booth?'open':'')+'><summary>查合約背面與天氣線索</summary>'+
 '<p><b>河堤天氣：</b>'+ (s.marketWeather==='rain'?'公告預計開攤時下雨。':'公告預計開攤時放晴。')+'</p>'+
 '<p>每條路都要先付前季貨款 '+money(season.base)+'。租攤額外收設備費；雨天未預約車隊，臨時搬運另收 '+money(season.rush)+'，且會損失部分貨品。</p>'+
 '<p>若想退攤改領工錢，已付的攤費不退，還得付 '+money(season.exit)+'。接受預付款或短借後不能再退攤。</p></details>';
 return '';
}
function preview(s,at,choice){
 const p=marketPreview(s,at,choice.id);
 if(!p)return '';
 const after=upcoming(p), d=p.cash-s.cash;
 return '<div class="market-preview">'+line('可用現金'+(d?' '+(d>0?'+':'−')+money(Math.abs(d)):''),money(s.cash)+' → '+money(p.cash))+
 '<p class="'+(after.gap?'market-warn':'')+'">'+(after.gap?'這樣做之後，早上還差 '+money(after.gap)+'。':'以現在能確定的現金，早上付款後還有 '+money(p.cash-after.need)+'。')+'</p></div>';
}
const latestFacts=s=>'<details class="market-clue market-memory"><summary>已知道的事・'+s.facts.length+' 則</summary>'+s.facts.map(x=>'<p>'+esc(x)+'</p>').join('')+'</details>';
export function renderMarket(s,{at,name,portrait,pick}){
 const h=(title,kicker)=>'<div class="riskHead market-head"><div><p class="kicker">'+kicker+'</p><h2 tabindex="-1">'+esc(title)+'</h2></div><button class="back" id="market-close">收起</button></div>';
 if(s.ending){
  const fail=s.ending==='failed', won=s.ending==='clear';
  const epilogue=lifeEndings[s.booth];
  const label=fail?(s.week===3?'房租沒繳上':'撐不到季末結算'):(epilogue?.[0]||'走完這一季');
  const route=orders[s.route]?.name, stall=stalls[s.booth]?.name;
  return h(label,'早市翻身・季末帳本')+timeline(s)+
  '<div class="market-outcome '+(fail?'short':won?'pass':'')+'"><b>'+esc(fail?'缺口 '+money(s.gap):'現金 '+money(s.cash))+'</b><p>'+
   esc(fail?'停在第 '+s.week+' 週早上；傍晚的款沒有計入。':won?'所有到期款已付，備用金也達標。':'到期款已付，但距離下一季的 '+money(MARKET_TARGET)+' 目標還差 '+money(MARKET_TARGET-s.cash)+'。')+'</p></div>'+
  (!fail&&epilogue?'<p class="market-epilogue">'+esc(epilogue[1])+'</p>':'')+
  '<p>'+esc([route,stall].filter(Boolean).join(' → '))+'</p>'+latestFacts(s)+
  '<details open><summary>逐筆現金帳本</summary>'+s.history.map(x=>line('第 '+x.week+' 週｜'+x.label,(x.delta>=0?'+':'−')+money(Math.abs(x.delta))+' → '+money(x.after))).join('')+'</details>'+
  (!fail?'<section class="market-continuation"><p class="kicker">第一季結束・不是整局結束</p><p>保留現金與你的身分，承接一筆今天到期的 10,000 貨款，往下一季。只要付得下去，沒有固定最後一週。</p><div class="choices"><button id="market-continue-gap">續季・差一口氣</button><button id="market-continue-spiral" class="back">續季・借來還債</button></div></section>':'')+
  '<div class="choices"><button id="market-replay">用相同條件重玩</button><button class="back" id="market-roll">換一組條件重玩</button></div>';
 }
 const options=marketActions(s,at), chosen=options.find(x=>x.id===pick&&!x.disabled);
 return h(weekTitle[s.week-1],'第 '+s.week+'/'+MARKET_WEEKS+' 週・早市翻身')+timeline(s)+
  '<div class="riskNpc"><div>'+portrait+'</div><div><p class="kicker">'+esc(name)+'</p><p class="message">'+esc(marketStory(s,at))+'</p></div></div>'+
  forecast(s)+clues(s)+commitments(s)+(s.facts.length?'<div class="risk-note">'+esc(s.facts.at(-1))+'</div>'+latestFacts(s):'')+
  (chosen?'<p class="message me">你：「'+esc(chosen.label)+'。」</p><p>'+esc(chosen.desc)+'</p>'+preview(s,at,chosen)+
   '<div class="choices"><button id="market-commit">確認，不可撤銷</button><button id="market-cancel" class="back">再考慮一下</button></div>':
   '<div class="choices riskChoices">'+options.map(x=>'<button class="back risk-option" data-market-choice="'+x.id+'" '+(x.disabled?'disabled':'')+'><strong>'+esc(x.label)+'</strong><small>'+esc(x.desc)+'</small>'+
    (x.reason?'<small class="riskReason">'+esc(x.reason)+'</small>':'')+'</button>').join('')+'</div>')+
  (marketStops(s).length&&['park','market'].includes(at)?'<p class="muted">也可以收起對話，在地圖上找紫色標記。</p>':'');
}
