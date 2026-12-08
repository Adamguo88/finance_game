import {bakeryEligible, coopEligible, promiseLabel} from '../domain/market-commitments.js';
import {DEPOSIT, RENT, orders, expected, marketActions, marketPreview} from '../domain/market.js';
import {MARKET_TARGET, MARKET_WEEKS, nightProjection, season, stalls} from '../domain/night-market.js';
const esc=x=>String(x).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const money=n=>(n<0?'−':'')+'NT$'+Math.abs(n).toLocaleString('zh-TW');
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
const lifeEndings={
 premium:['橋頭有了你的招牌','你留在橋頭做獨立攤主。貨由你選、價由你開，天氣變了也得自己扛。孟叔把那張攤位牌翻過來，讓你親手寫名字。'],
 coop:['三個人的攤位','阿秀把出貨簿推過來，封面多了你的名字。你們把車、貨和風險一起分，不必每場雨都靠自己撐。'],
 steady:['宜君交給你的鑰匙','凌晨第一爐還沒出，宜君把備用鑰匙遞給你。她記得你那天怎麼守約，願意把下一季的班交給你。'],
 shared:['攤位旁留了半張桌','阿秀把桌子往旁邊挪了一點。你們先保持小規模，下一場再看要不要一起多進貨。'],
 helper:['小鎮還有下一班','你把攤位留給別人。今晚先領工錢、守住手上的現金，下次再決定要不要自己開攤。']
};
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
function story(s,at){
 if(s.week===1&&at==='bread')return s.shiftPlan?'宜君翻了翻班表：「下週下午給你留著，不能來就先跟我說。」':'宜君說：「下週下午缺一個人盤點，做完當場領錢。你願意先把那個時段留給我嗎？」';
 if(s.week===1&&at==='market')return '小岑把貨單攤開：「整批最賺，可是貨款得你先墊。你要全接、拆成兩批，還是來排白班？」';
 if(s.week===2&&at==='park'){
  if(s.choice==='deposit')return '孟叔看著你手上的收據：「這筆已經付了。入帳之前，先別用它算房租。」';
  if(s.choice==='small')return '你回覆只接受現場付款。孟叔說：「對方不來，就把貨帶回去。」';
  if(s.choice==='decline')return '你收起邀請。孟叔問：「明早房租的錢留好了嗎？」';
  return '孟叔把一張採購邀約交給你。紙上寫著：「今天傍晚前交 '+money(DEPOSIT)+' 保證金。第 3 週晚間交割，退押金，另付 '+money(9000)+'。過了時段就給下一攤。」';
 }
 if(s.week===2&&!s.offered)return '先到河畔公園找孟叔，他有一張新的貨單。';
 if(s.week===2&&at==='market')return s.afternoon
  ? '小岑翻了翻工時簿：「下午已經用掉，先把邀約處理好吧。」'
  : '小岑說：「要我從市場留存的窗口查邀約，還是請原客戶提前付款？下午只來得及做一件。」';
 if(s.week===2&&at==='bread'&&s.shiftPlan==='booked')return s.afternoon?'宜君看著班表：「你今天已經排了別的事。現在跟我改約，還來得及。」':'宜君把第一箱貨搬出來：「你有空照約來嗎？真撞期就先說，我們可以換到第 4 週。」';
 if(s.week===2&&at==='bread')return s.afternoon
  ? '宜君指向排班表：「你下午已經排滿。」'
  : '宜君還缺一個補貨的人：「現在幫完，今天就領工錢。不過你下午就沒空做別的了。」';
 if(s.week===3&&at==='home')return '林姨在門口等你：「傍晚才付的款，先別算進來。你手上的錢，夠繳房租嗎？」';
 if(s.week===4&&at==='park')return s.booth?'孟叔把合約收進抽屜：「攤位敲定了。要備車或預支貨款，現在去找阿秀還來得及。」':
  '孟叔指向入口第一個攤位：「這個位置，晴天最好賣。可是攤費只包位置，不包冰箱和搬運。把背面也看完再簽。」';
 if(s.week===4&&at==='bread'){
  if(s.booth==='steady')return '宜君把班表交給你：「這一季就跟我們做。下週結算不用到夜市，直接回麵包店。」';
  if(s.shiftPlan==='rescheduled')return '宜君把盤點簿翻到上次約好的那頁：「你照改期的時間來了。先把工作做完，錢今天給你。」';
  if(bakeryEligible(s))return '宜君把門拉開：「你之前有把盤點做完，我想留你下來。收入沒有橋頭大攤那麼高，但不用租攤或墊貨。」';
  if(s.shiftPlan==='missed')return '宜君收起班表：「那天空等了一個下午，固定班我已經排給別人。」';
  return '宜君正在整理本季的班表。';
 }
 if(s.week===4&&at==='grocery'&&!s.booth&&coopEligible(s))return '阿秀認出你簽過的驗貨單：「那一批貨你有跟著點。這回一起擺攤，車也跟我們共用。」';
 if(s.week===4&&at==='grocery'&&s.booth==='coop')return '阿秀把共用貨車號碼寫在你的手記上：「下週直接來這裡，我們一起結帳。」';
 if(s.week===4&&at==='grocery')return s.prep?'阿秀在帳上畫勾：「備貨只能選一次。你已經選好了。」':
  '阿秀放下紙箱：「我要嘛幫你訂有棚貨車，要嘛幫你跑一趟，找場地方預支。收攤前，你只能選一件。」';
 if(s.week===5&&at==='bread'&&s.booth==='steady')return '麵包店的燈先亮了。宜君說：「早上還是先結自己的貨款。今晚領班薪，不用等夜市的客人。」';
 if(s.week===5&&at==='grocery'&&s.booth==='coop')return '阿秀把聯合攤的帳攤開：「車隊已經到，不另外收搬運。早上的共攤支出結完，晚上再分款。」';
 if(s.week===5&&at==='park')return s.marketWeather==='rain'?'雨沿著河堤打進來。孟叔捲起一張濕掉的招牌：「沒有訂有棚車，現在搬貨更貴。你的帳還撐得住嗎？」':
  '河堤好不容易放晴。孟叔搬來一張結帳桌：「先結貨款跟設備費，今晚賣完，才是你的收入。」';
 if(s.week===5&&at==='market')return '小岑把短借條款轉過來：「今天拿到的不是本金全額。先算扣完費實拿多少，也別漏掉傍晚要還的錢。」';
 return '這裡沒有這週要處理的承諾。可以跟著地圖上的任務提示走。';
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
  (!fail?'<section class="market-continuation"><p class="kicker">第一季結束・不是整局結束</p><p>保留現金與你的身分，承接一筆今天到期的 NT$10,000 貨款，往下一季。只要付得下去，沒有固定最後一週。</p><div class="choices"><button id="market-continue-gap">續季・差一口氣</button><button id="market-continue-spiral" class="back">續季・借來還債</button></div></section>':'')+
  '<div class="choices"><button id="market-replay">用相同條件重玩</button><button class="back" id="market-roll">換一組條件重玩</button></div>';
 }
 const options=marketActions(s,at), chosen=options.find(x=>x.id===pick&&!x.disabled);
 return h(weekTitle[s.week-1],'第 '+s.week+'/'+MARKET_WEEKS+' 週・早市翻身')+timeline(s)+
  '<div class="riskNpc"><div>'+portrait+'</div><div><p class="kicker">'+esc(name)+'</p><p class="message">'+esc(story(s,at))+'</p></div></div>'+
  forecast(s)+clues(s)+commitments(s)+(s.facts.length?'<div class="risk-note">'+esc(s.facts.at(-1))+'</div>'+latestFacts(s):'')+
  (chosen?'<p class="message me">你：「'+esc(chosen.label)+'。」</p><p>'+esc(chosen.desc)+'</p>'+preview(s,at,chosen)+
   '<div class="choices"><button id="market-commit">確認，不可撤銷</button><button id="market-cancel" class="back">再考慮一下</button></div>':
   '<div class="choices riskChoices">'+options.map(x=>'<button class="back risk-option" data-market-choice="'+x.id+'" '+(x.disabled?'disabled':'')+'><strong>'+esc(x.label)+'</strong><small>'+esc(x.desc)+'</small>'+
    (x.reason?'<small class="riskReason">'+esc(x.reason)+'</small>':'')+'</button>').join('')+'</div>')+
  (marketStops(s).length&&['park','market'].includes(at)?'<p class="muted">也可以收起對話，在地圖上找紫色標記。</p>':'');
}
