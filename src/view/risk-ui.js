import Risk from '../domain/risk.js';
import {npcResponse, openingSpeech, playerReply} from '../content/dialogue/campaign/index.js';
'use strict';
const mod = (function(){
 const R=Risk;
 const esc=x=>String(x).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));

 const due=x=>'<div class="riskLine"><span>'+esc(x.label)+'</span><b>'+R.money(x.amount)+'</b></div>';
 const list=(rows,empty='無')=>rows.map(due).join('')||'<p class="muted">'+empty+'</p>';
 const check=(k,pass)=>'<div class="riskCheck '+(pass?'pass':'fail')+'"><span>'+esc(k)+'</span><b>'+(pass?'達成':'未達成')+'</b></div>';
 const week=s=>s.week+1;
 const acts=['議約','準備','交貨','結算'];
 function forecast(s){
  const w=R.windowOf(s);if(!w)return '';
  return '<div class="riskGrid"><section><p class="kicker">① 早上先扣</p>'+list(w.bills)+'</section><section><p class="kicker">② 傍晚才入帳</p>'+list(w.late)+'</section></div>'+
   '<p class="riskBalance '+(w.gap?'short':'')+'">'+(w.gap?'這關早上的現金缺口：'+R.money(w.gap)+'。傍晚原本會進來的 '+R.money(w.income)+' 現在不能動用。':'先付 '+R.money(w.need)+'，剩 '+R.money(s.cash-w.need)+' 撐到傍晚。')+'</p>';
 }
 function notice(s){
  const known=s.bills.map(x=>'<p>第 '+(x.week+1)+' 週早上｜'+esc(x.label)+' '+R.money(x.amount)+'</p>').join('');
  return '<div class="risk-note"><p class="kicker">線索｜現在就知道的事</p>'+R.outline(s).map(x=>'<p>'+esc(x.replaceAll('**',''))+'</p>').join('')+
   (known?'<p class="kicker">已簽下的額外付款</p>'+known:'')+'</div>';
 }
 function orderNumbers(p){
  const q=p.x.order;
  return '<dl class="orderNumbers">'+
   '<div><dt>本週墊貨</dt><dd>−'+R.money(q.cost)+'</dd></div>'+
   '<div><dt>本週預估結餘</dt><dd class="orderCash">'+R.money(p.cash)+'</dd></div>'+
   '<div><dt>照量交、一次結款</dt><dd class="orderPayout">'+R.money(q.fullPay)+'<small>第 '+(q.payWeek+1)+' 週傍晚</small></dd></div></dl>';
 }
 function orderCards(quotes){
  return '<section class="orderCompare" aria-labelledby="order-compare-title"><h3 id="order-compare-title">選這張單的規模 <small>共 2 種・點卡片試算</small></h3>'+
   '<div class="orderCompareGrid">'+quotes.map(p=>'<article class="orderCard" data-size="'+p.x.order.size+'">'+
    '<h4>'+esc(p.x.name)+'</h4><p>'+esc(p.x.order.note)+'</p>'+orderNumbers(p)+
    (p.x.order.extra?'<p class="orderFine">'+esc(p.x.order.extra)+'</p>':'')+
    (!p.can?'<p class="riskReason">'+esc(p.reason)+'</p>':'')+
    '<button type="button" class="back orderPreview" data-risk="'+p.x.id+'" aria-label="'+esc(playerReply(p.x))+' 試算，不會扣款" '+(!p.can?'disabled':'')+'>這樣回覆</button></article>').join('')+'</div>'+
   '<p class="orderFine">合約收款不是利潤，也不是手上的錢。備援、驗收費或縮量會改變最後實收。</p></section>';
 }
 function orderSelection(p){
  return '<section class="orderSelection" aria-label="訂單試算"><p class="kicker">訂單試算・尚未確認</p><h3>'+esc(p.x.name)+'</h3>'+
   orderNumbers(p)+(p.x.order.extra?'<p class="orderFine">'+esc(p.x.order.extra)+'</p>':'')+
   '<p class="orderFine">本週結餘已算入當週基本收入與支出，不含未來的合約收款。</p></section>';
 }
 function compactForecast(s,w){
  return '<details class="orderKnown"><summary><span>看本週帳務</span> <span class="orderKnownAmounts">早上 −'+R.money(w.need)+'　傍晚 +'+R.money(w.income)+'</span></summary>'+
   '<p class="orderFine">早上先從現金付帳，傍晚才入帳。預計收入和未收貨款都不能拿去補早上的缺口。</p>'+forecast(s)+'</details>';
 }
 function chatNpc(name,portrait,text,key){
  return '<div class="campNpc"><div class="campNpcAvatar">'+portrait+'</div><div class="campNpcBody"><div class="campNpcMeta"><b>'+esc(name)+'</b><button type="button" class="back" data-dialogue-skip hidden>顯示全文</button></div>'+
   '<div class="campBubble"><span class="campReadOnce">'+esc(text)+'</span><span class="campTextSpace" aria-hidden="true">'+esc(text)+'</span><span data-dialogue-line="'+key+'" aria-hidden="true">'+esc(text)+'</span></div></div></div>';
 }
 function campaignChat(s,opts,story,sel){
  const first=s.week===0?openingSpeech:story;
  const more=s.week===0?'<details class="campaignSpeech"><summary>林姨的完整交代</summary><p>'+esc(story)+'</p></details>':'';
  if(!sel)return '<section class="campChat" aria-label="角色對話">'+chatNpc(opts.name,opts.portrait,first,s.week+'-first')+more+'</section>';
  return '<section class="campChat" aria-label="你和角色的對話">'+
   '<details class="campaignSpeech"><summary>回看上一句</summary><p>'+esc(first)+'</p>'+more+'</details>'+
   '<div class="campPlayer" tabindex="-1" data-camp-player><b>你</b><p>'+esc(playerReply(sel.x))+'</p></div>'+
   chatNpc(opts.name,opts.portrait,npcResponse(sel.x,R.money),s.week+'-'+sel.x.id)+'</section>';
 }
 function render(s,opts){
  const career=R.careerOf(s);
  if(s.ended){
   const a=R.checklist(s),tail=s.history.at(-1),ext=R.isExtension(s);
   const review=s.history.slice(-8).map(x=>'<div class="riskLine"><span>第 '+(x.week+1)+' 週・'+esc(x.name)+'</span><b>'+R.money(x.after)+'</b></div>').join('');
   const trace=s.events.filter(e=>e.week>=Math.max(0,s.week-8)).map(e=>'<p>第 '+(e.week+1)+' 週・'+esc(e.name)+'</p>').join('');
   return '<div class="riskHead"><div><p class="kicker">'+(s.campaign?(career?.title??'溪谷小鎮'):'硬核篇')+'・結算</p><h2 tabindex="-1">現金斷在第 '+week(s)+' 週</h2></div><button class="back" id="risk-close">收起</button></div>'+
    '<p class="riskBalance short">早上欠 '+R.money(s.lateGap)+'，傍晚原本有 '+R.money(s.failure.income)+' 會入帳，但你沒能撐到那時候。</p>'+list(s.failure.bills)+
    (!ext&&!s.campaign?check('八週現金至少 '+R.money(R.params.target),a.cash)+check('街坊信任至少 '+R.params.trust,a.trust)+check('無短借未清款',a.debt):'')+
    (tail?'<p class="risk-note">上一個決定：「'+esc(tail.name)+'」。做完後剩下 '+R.money(tail.after)+'。</p>':'')+
    '<details open><summary>最近八週現金軌跡</summary>'+review+trace+'</details><div class="choices"><button id="risk-replay" class="back">同一局條件，從頭重玩</button><button id="risk-roll" class="back">重抽天氣、客戶與後續變局</button></div>';
  }
  const w=R.windowOf(s),[,title,story]=R.scene(s),choices=R.decisions(s),funding=R.levers(s),sel=opts.pick&&R.simulate(s,opts.pick);
  const season=R.isExtension(s)?R.riskSeason(s):null;
  const quotes=career&&season?.route==='big'&&season.act===0?choices.map(x=>R.simulate(s,x.id)):null;
  const progress=season?'<ol class="riskSeasonActs" aria-label="本章進度">'+(career?.steps??acts).map((a,i)=>'<li'+(i===season.act?' aria-current="step"':i<season.act?' data-past="true"':'')+'>'+a+'</li>').join('')+'</ol>':'';
  const shortIntro=s.campaign&&s.week===0&&opts.compact;
  const foo=choices.map(x=>{const p=R.simulate(s,x.id);return '<button type="button" class="back risk-option" data-risk="'+x.id+'" '+(!p.can?'disabled':'')+'><strong>'+esc(s.campaign?playerReply(x):x.name)+'</strong>'+(!shortIntro?'<small>'+esc(x.desc)+'</small>':'')+(!p.can?'<small class="riskReason">'+esc(p.reason)+'</small>':'')+'</button>';}).join('');
  const titleLine='<div class="riskHead"><div><p class="kicker">第 '+week(s)+(s.campaign?' 週　／　'+(career?esc(career.title)+' · 第 '+season.season+' 章':'初來乍到'):season?' 週　／　後續委託 '+season.season+' · 壓力 '+season.level+'/5':'/8 週　／　起始合約')+'</p><h2>'+esc(title)+'</h2></div>'+
   '<div class="riskHeadActions">'+(s.campaign&&!w.gap?'<button type="button" id="risk-jump">'+(sel?'看試算 ↓':'看選項 ↓')+'</button>':'')+'<button class="back" id="risk-close">收起</button></div></div>';
  const speech='<div class="riskNpc"><div>'+opts.portrait+'</div><div><p class="kicker">'+esc(opts.name)+'</p><p class="message">'+esc(story)+'</p></div></div>';
  const npc=s.campaign?campaignChat(s,opts,story,sel):speech;
  const numbers=s.campaign&&!w.gap?compactForecast(s,w):forecast(s);
  const clues='<details '+(!s.campaign&&(s.week===0||!!season)?'open':'')+'><summary>查看線索、下週帳單與承諾</summary>'+notice(s)+'</details>';
  const tools=funding.length?'<details '+(w.gap?'open':'')+'><summary>達成早上付款的方案</summary><div class="riskTools">'+funding.map(v=>'<button type="button" class="back risk-option" data-tool="'+v.id+'"><strong>'+esc(v.name)+'</strong><small>'+esc(v.desc)+'</small></button>').join('')+'</div></details>':'';
  const nonOrderPreview=s.campaign?
   '<section class="campaignPreview"><p class="kicker">試算・錢還沒扣</p><h3>'+esc(sel?.x.name??'')+'</h3>'+(shortIntro&&sel?'<p>'+esc(sel.x.desc)+'</p>':'')+'<p>本週確認後，現金預估剩 <strong>'+R.money(sel?.cash??0)+'</strong>。只試算這週，不會提前收未來的款。</p></section>':
   '<p class="message me">你選擇「'+esc(sel?.x.name??'')+'」。這週做完後剩 '+R.money(sel?.cash??0)+'，這仍然不是下週的安全線。</p>';
  const controls=opts.tool?'<p class="riskBalance">要使用「'+esc(funding.find(x=>x.id===opts.tool)?.name||'週轉')+'」？這次使用確認後就會記帳。</p><div class="choices"><button id="risk-fund">確認使用週轉</button><button class="back" id="risk-cancel">取消</button></div>':
   sel?(quotes&&sel.x.order?orderSelection(sel):nonOrderPreview)+'<div class="choices"><button id="risk-commit">'+(quotes?'確認接單，前往下一週':'確認選擇，前往下一週')+'</button><button class="back" id="risk-cancel">'+(quotes?'回到方案比較':'回到本週選項')+'</button></div>':
   w.gap?'<div class="choices"><button id="risk-break">無法籌到現金，查看斷款原因</button></div>':
   quotes?orderCards(quotes):'<div class="choices riskChoices">'+foo+'</div>';
  const objective=s.campaign?'<p class="campaignObjective"><b>這週要做什麼</b>　'+esc(R.objective(s))+'</p>':'';
  const choicesBlock='<section id="risk-choice-list" aria-label="本週選項">'+(s.campaign&&!w.gap&&!quotes&&!sel?'<h3 class="campaignChoiceTitle">本週選一項回覆 <small>共 '+choices.length+' 句・先試算再確認</small></h3>':'')+controls+'</section>';
  return titleLine+objective+progress+npc+(s.campaign&&!w.gap?choicesBlock+numbers+clues+tools:numbers+clues+tools+choicesBlock);
 }
 function outcome(r){
  return r.passed?'達標':'已結清，未達挑戰';
 }
 function summaries(s){
  const career=R.careerOf(s);
  const intro=career?'<p><strong>第 1 週選擇：'+esc(career.title)+'</strong></p>':'';
  if(!s.summaries.length)return intro;
  return intro+'<details><summary>歷次結算（'+s.summaries.length+'）</summary>'+[...s.summaries].reverse().map(r=>
   '<section class="risk-note"><p><strong>第 '+r.endWeek+' 週｜'+esc(r.name)+'：'+outcome(r)+'</strong></p>'+
   '<p>留存現金 '+R.money(r.cash)+'</p>'+
   (r.season?'<p>'+esc(r.result??(r.original?'原量交付':'縮量交付'))+'</p><p>本次淨變動 '+R.money(r.delta)+'（目標 '+R.money(r.target)+'、留存至少 '+R.money(r.reserve)+'）</p>':
    check('現金至少 '+R.money(R.params.target),r.goals.cash)+check('街坊信任至少 '+R.params.trust,r.goals.trust)+check('無短借未清款',r.goals.debt))+'</section>').join('')+'</details>';
 }
 function handoff(s){
  const r=s.summaries.at(-1);
  if(s.campaign&&!s.ended&&s.week===1)return '已走上「'+R.careerOf(s).title+'」，帳本照原樣帶進第 2 週。';
  return !s.ended&&r?.endWeek===s.week?'第 '+r.endWeek+' 週'+(r.passed?'結算達標':'已結清・未達標')+'，已接到第 '+week(s)+' 週。':'';
 }
 return {render,week,summaries,handoff};
})();

export default mod;
