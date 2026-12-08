import Risk from '../domain/risk.js';
'use strict';
const mod = (function(){
 const R=Risk;
 const esc=x=>String(x).replace(/[&<>"']/g,k=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[k]));
 const tag=x=>'<span class="riskTag">'+esc(x)+'</span>';
 const due=x=>'<div class="riskLine"><span>'+esc(x.label)+'</span><b>'+R.money(x.amount)+'</b></div>';
 const list=(rows,empty='無')=>rows.map(due).join('')||'<p class="muted">'+empty+'</p>';
 const check=(k,pass)=>'<div class="riskCheck '+(pass?'pass':'fail')+'"><span>'+esc(k)+'</span><b>'+(pass?'達成':'未達成')+'</b></div>';
 const week=s=>s.ended==='season'?s.week:R.isExtension(s)?s.week+1:Math.min(s.week+1,R.cfg.length);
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
 function render(s,opts){
  if(s.ended){
   const good=s.ended==='win',gap=s.ended==='late',a=R.checklist(s),tail=s.history.at(-1),ext=R.isExtension(s),finished=s.ended==='season'?s.lastSeason:null;
   const completedTitle=finished?(finished.passed?'續約達標':'本季結清，未達挑戰'):(good?'合約站穩了':gap?'現金斷在第 '+week(s)+' 週':'活下來了，但仍未過關');
   const review=s.history.slice(-8).map(x=>'<div class="riskLine"><span>第 '+(x.week+1)+' 週・'+esc(x.name)+'</span><b>'+R.money(x.after)+'</b></div>').join('');
   const trace=s.events.filter(e=>e.week>=Math.max(0,s.week-8)).map(e=>'<p>第 '+(e.week+1)+' 週・'+esc(e.name)+'</p>').join('');
   const next=R.continueContract(s);
   return '<div class="riskHead"><div><p class="kicker">'+(ext?'硬核篇・續約':'硬核篇・八週')+'結算</p><h2 tabindex="-1">'+completedTitle+'</h2></div><button class="back" id="risk-close">收起</button></div>'+
    (gap?'<p class="riskBalance short">早上欠 '+R.money(s.lateGap)+'，傍晚原本有 '+R.money(s.failure.income)+' 會入帳，但你沒能撐到那時候。</p>'+list(s.failure.bills):'')+
    (finished?'<p class="message">「'+esc(finished.name)+'」的'+(finished.original?'原量交付':'縮量交付')+'的貨款已結清。現金結餘 '+R.money(s.cash)+'；本季淨變動 '+R.money(finished.delta)+'。</p>'+
     check('本季淨增加至少 '+R.money(finished.target),finished.delta>=finished.target)+check('留存現金至少 '+R.money(finished.reserve),s.cash>=finished.reserve):
     !ext?check('八週現金至少 '+R.money(R.params.target),a.cash)+check('街坊信任至少 '+R.params.trust,a.trust)+check('無短借未清款',a.debt):'')+
    (gap&&tail?'<p class="risk-note">上一個決定：「'+esc(tail.name)+'」。做完後剩下 '+R.money(tail.after)+'。可從帳本回查當時留下的承諾。</p>':'')+
    (next?'<p class="risk-note">這筆已結清，可以停在這裡，也可帶著原本的現金與職涯繼續。下一輪是壓力 '+R.riskSeason(next).level+'/5。</p><div class="choices"><button id="risk-continue">'+(finished?'接受下一輪續約':'續約：前往第 9 週')+'</button></div>':'')+
    '<details'+(gap?' open':'')+'><summary>最近八週現金軌跡</summary>'+review+trace+'</details><div class="choices"><button id="risk-replay" class="back">同一局條件，從頭重玩</button><button id="risk-roll" class="back">重抽天氣、客戶與續約變數</button></div>';
  }
  const w=R.windowOf(s),[,title,story]=R.scene(s),choices=R.decisions(s),funding=R.levers(s),sel=opts.pick&&R.simulate(s,opts.pick);
  const season=R.isExtension(s)?R.riskSeason(s):null;
  const progress=season?'<ol class="riskSeasonActs" aria-label="本季進度">'+acts.map((a,i)=>'<li'+(i===season.act?' aria-current="step"':i<season.act?' data-past="true"':'')+'>'+a+'</li>').join('')+'</ol>':'';
  const foo=choices.map(x=>{const p=R.simulate(s,x.id);return '<button type="button" class="back risk-option" data-risk="'+x.id+'" '+(!p.can?'disabled':'')+'><strong>'+esc(x.name)+'</strong><small>'+esc(x.desc)+'</small>'+(!p.can?'<small class="riskReason">'+esc(p.reason)+'</small>':'')+'</button>';}).join('');
  return '<div class="riskHead"><div><p class="kicker">第 '+week(s)+(season?' 週　／　續約 '+season.season+' · 壓力 '+season.level+'/5':'/8 週　／　起始合約')+'</p><h2>'+esc(title)+'</h2></div><button class="back" id="risk-close">收起</button></div>'+
   progress+'<div class="riskNpc"><div>'+opts.portrait+'</div><div><p class="kicker">'+esc(opts.name)+'</p><p class="message">'+esc(story)+'</p></div></div>'+
   forecast(s)+'<details '+(s.week===0||!!season?'open':'')+'><summary>查看天候、客戶及未來帳單</summary>'+notice(s)+'</details>'+
   (funding.length?'<details '+(w.gap?'open':'')+'><summary>有限的週轉工具</summary><div class="riskTools">'+funding.map(v=>'<button type="button" class="back risk-option" data-tool="'+v.id+'"><strong>'+esc(v.name)+'</strong><small>'+esc(v.desc)+'</small></button>').join('')+'</div></details>':'')+
   (opts.tool?'<p class="riskBalance">要使用「'+esc(funding.find(x=>x.id===opts.tool)?.name||'週轉')+'」？這次使用確認後就會記帳。</p><div class="choices"><button id="risk-fund">確認使用週轉</button><button class="back" id="risk-cancel">取消</button></div>':
    sel?'<p class="message me">你選擇「'+esc(sel.x.name)+'」。這週做完後剩 '+R.money(sel.cash)+'，這仍然不是下週的安全線。</p><div class="choices"><button id="risk-commit">簽下並推進一週</button><button class="back" id="risk-cancel">再想一想</button></div>':
    w.gap?'<div class="choices"><button id="risk-break">無法籌到現金，查看斷款原因</button></div>':
    '<div class="choices riskChoices">'+foo+'</div>');
 }
 return {render,week};
})();

export default mod;
