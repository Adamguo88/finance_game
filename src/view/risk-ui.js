import Risk from '../domain/risk.js';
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
  const progress=season?'<ol class="riskSeasonActs" aria-label="本章進度">'+(career?.steps??acts).map((a,i)=>'<li'+(i===season.act?' aria-current="step"':i<season.act?' data-past="true"':'')+'>'+a+'</li>').join('')+'</ol>':'';
  const foo=choices.map(x=>{const p=R.simulate(s,x.id);return '<button type="button" class="back risk-option" data-risk="'+x.id+'" '+(!p.can?'disabled':'')+'><strong>'+esc(x.name)+'</strong><small>'+esc(x.desc)+'</small>'+(!p.can?'<small class="riskReason">'+esc(p.reason)+'</small>':'')+'</button>';}).join('');
  return '<div class="riskHead"><div><p class="kicker">第 '+week(s)+(s.campaign?' 週　／　'+(career?esc(career.title)+' · 第 '+season.season+' 章':'初來乍到'):season?' 週　／　後續委託 '+season.season+' · 壓力 '+season.level+'/5':'/8 週　／　起始合約')+'</p><h2>'+esc(title)+'</h2></div><button class="back" id="risk-close">收起</button></div>'+
   progress+'<div class="riskNpc"><div>'+opts.portrait+'</div><div><p class="kicker">'+esc(opts.name)+'</p><p class="message">'+esc(story)+'</p></div></div>'+
   forecast(s)+'<details '+(!s.campaign&&(s.week===0||!!season)?'open':'')+'><summary>查看線索、下週帳單與承諾</summary>'+notice(s)+'</details>'+
   (funding.length?'<details '+(w.gap?'open':'')+'><summary>有限的週轉工具</summary><div class="riskTools">'+funding.map(v=>'<button type="button" class="back risk-option" data-tool="'+v.id+'"><strong>'+esc(v.name)+'</strong><small>'+esc(v.desc)+'</small></button>').join('')+'</div></details>':'')+
   (opts.tool?'<p class="riskBalance">要使用「'+esc(funding.find(x=>x.id===opts.tool)?.name||'週轉')+'」？這次使用確認後就會記帳。</p><div class="choices"><button id="risk-fund">確認使用週轉</button><button class="back" id="risk-cancel">取消</button></div>':
    sel?'<p class="message me">你選擇「'+esc(sel.x.name)+'」。這週做完後剩 '+R.money(sel.cash)+'，這仍然不是下週的安全線。</p><div class="choices"><button id="risk-commit">確認選擇，前往下一週</button><button class="back" id="risk-cancel">再想一想</button></div>':
    w.gap?'<div class="choices"><button id="risk-break">無法籌到現金，查看斷款原因</button></div>':
    '<div class="choices riskChoices">'+foo+'</div>');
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
