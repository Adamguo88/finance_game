import {DEPOSIT, RENT, orders, expected, marketActions} from '../domain/market.js';
const esc=x=>String(x).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
const money=n=>'NT$'+n.toLocaleString('zh-TW');
const line=(k,v)=>'<div class="riskLine"><span>'+esc(k)+'</span><b>'+esc(v)+'</b></div>';
export const weekTitle=['一早的貨單','一張剛好能救你的訂單','早上先繳租'];
export function forecast(s){
 const f=expected(s);
 if(s.ending)return '';
 const due=(s.week===1?'後兩週・第 3 週':'第 3 週')+'早上：房租';
 return '<section class="market-forecast"><p class="kicker">收付款時程</p>'+
 line(due,money(RENT))+
 (s.route?line('第 3 週傍晚｜已約定，未入帳',money(f.base)):'')+
 (s.week>=2?'<p>'+esc(f.side)+'</p>':'')+
 '<p class="riskBalance '+(f.gap?'short':'')+'">'+
 (f.gap?'以現在的現金來看，早上還差 '+money(f.gap)+'。':'以現在的現金來看，付完房租還剩 '+money(s.cash-RENT)+'。')+
 '</p></section>';
}
function story(s,at){
 if(s.week===1&&at==='market')return '小岑把下週的貨單攤開：「整批最賺，可是貨款得你先墊。你要全接、拆成兩批，還是來排白班？」';
 if(s.week===2&&at==='park'){
  if(s.choice==='deposit')return '孟叔看著你手上的收據：「這筆已經付了。入帳之前，先別用它算房租。」';
  if(s.choice==='small')return '你回覆只接受現場付款。孟叔說：「到時對方不來，就把貨帶回去。」';
  if(s.choice==='decline')return '你收起邀請。孟叔問：「明早房租的錢留好了嗎？」';
  return '孟叔把一張採購邀約交給你。紙上寫著：「今天傍晚前交 '+money(DEPOSIT)+' 保證金。第 3 週晚間交割，退押金，另付 '+money(9000)+'。過了時段就給下一攤。」';
 }
 if(s.week===2&&!s.offered)return '先到河畔公園找孟叔，他有一張新的貨單。';
 if(s.week===2&&at==='market')return s.afternoon
  ? '小岑翻了翻今天的工時簿：「下午已經用掉，現在先把邀約處理好吧。」'
  : '小岑說：「要我從市場留存的窗口查邀約，還是幫你找原客戶談提前付款？下午只來得及做一件。」';
 if(s.week===2&&at==='bread')return s.afternoon
  ? '宜君指向排班表：「你今天的下午已經排滿。」'
  : '宜君還缺一個補貨的人：「現在幫完，今天就領工錢。不過你下午就沒空做別的了。」';
 if(s.week===3&&at==='home')return '林姨在門口等你：「是早上了。傍晚才付的款，先不算進來。來看你手上有多少。」';
 return '這裡沒有這週要處理的承諾。可以跟著地圖上的任務提示走。';
}
export function renderMarket(s,{at,name,portrait,pick}){
 const h=(title,kicker)=>'<div class="riskHead"><div><p class="kicker">'+kicker+'</p><h2 tabindex="-1">'+title+'</h2></div><button class="back" id="market-close">收起</button></div>';
 const facts=s.facts.map(x=>'<p>'+esc(x)+'</p>').join('');
 if(s.ending){
  const fail=s.ending==='failed';
  return h(fail?'房租沒繳上':'守住早市的三週','早市翻身・結局')+
  (fail?'<p class="riskBalance short">早上還差 '+money(s.gap)+'。原訂單或班薪未能等到傍晚結算。</p>':'<p class="riskBalance">房租先付清，傍晚收款後剩 '+money(s.cash)+'。</p>')+
  '<p>第 1 週的選擇：'+esc(orders[s.route].name)+'</p><div class="risk-note">'+facts+'</div>'+
  '<details open><summary>三週現金帳本</summary>'+s.history.map(x=>line('第 '+x.week+' 週｜'+x.label,(x.delta>=0?'+':'−')+money(Math.abs(x.delta))+' → '+money(x.after))).join('')+'</details>'+
  '<div class="choices"><button id="market-replay">用相同條件重玩</button><button class="back" id="market-roll">換一筆邀約重玩</button></div>';
 }
 const options=marketActions(s,at);
 const chosen=options.find(x=>x.id===pick&&!x.disabled);
 return h(esc(weekTitle[s.week-1]),'第 '+s.week+'/3 週・早市翻身')+
  '<div class="riskNpc"><div>'+portrait+'</div><div><p class="kicker">'+esc(name)+'</p><p class="message">'+esc(story(s,at))+'</p></div></div>'+
  forecast(s)+(s.week===2&&s.facts.length>1?'<div class="risk-note">'+esc(s.facts.at(-1))+'</div>':'')+
  (chosen?'<p class="message me">你：「'+esc(chosen.label)+'。」</p><p>'+esc(chosen.desc)+'</p><div class="choices"><button id="market-commit">確認，不可撤銷</button><button id="market-cancel" class="back">再考慮一下</button></div>':
   '<div class="choices riskChoices">'+options.map(x=>'<button class="back risk-option" data-market-choice="'+x.id+'" '+(x.disabled?'disabled':'')+'><strong>'+esc(x.label)+'</strong><small>'+esc(x.desc)+'</small></button>').join('')+'</div>')+
  (s.week===2&&at==='park'&&!s.afternoon?'<p class="muted">下午還空著。可以先在地圖去早市，或到麵包店再決定。</p>':'');
}
