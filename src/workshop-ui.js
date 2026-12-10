'use strict';

let workshopOpen=false;
const wsStatus={offer:'尚未接',accepted:'待完成',working:'進行中',receivable:'驗收完成・等帳期',paid:'已入帳',missed:'失約',withdrawn:'已撤單'};
function workShopCard(a,title,lines){
 const c=E('section',{className:'summaryBox tenancyCard'});
 c.append(E('strong',{textContent:title}));
 for(const line of lines)c.append(E('small',{textContent:line}));
 a.append(c);return c;
}
function workshopJobActions(card,choices){
 if(!choices.length)return;
 const row=E('div',{className:'commands workshopJobActions'});
 row.append(...choices.map(btn));card.append(row);
}
const wsOpt=(title,help,key,data={},ok=true,style='')=>option(title,help,key,{site:'garage',...data},ok,style);
function workshopPanel(a){
 const {w,defs}=wsView(s),back=option('回獨立檢測所','不會改車況、現金或時間。','wsBack');
 if(!w.mode){
  workShopCard(a,'志偉修車廠・轉手前的交代',[
   '周老闆要離開小鎮；他希望保住熟客，技師想要一份穩定工作。你接的是接下來的生意，不是帳本上的舊收入。',
   '可以先查三項，再決定怎麼接。不必簽約也能做原本的小鎮工作。',
   '若今天全買，扣掉 '+money(w.soleQuote)+' 後'+(s.cash>=w.soleQuote?'剩 '+money(s.cash-w.soleQuote)+'。':'尚差 '+money(w.soleQuote-s.cash)+'。')+'估計第一週工位與生活費 14,000，尚不含零件、整備或其他資產。'
  ]);
  for(const id of w.seen)workShopCard(a,WS_EVIDENCE[id].label,[WS_EVIDENCE[id].result]);
  return [...Object.entries(WS_EVIDENCE).filter(([id])=>!w.seen.includes(id)).map(([id,q])=>wsOpt(q.label,q.minutes+' 分鐘。','wsProbe',{id},dutyAllowed(s,q.minutes))),
   ...(w.seen.includes('ledger')&&w.seen.includes('lift')&&!w.negotiated?[wsOpt('帶著資料談價','40 分鐘。舊款與設備風險有憑據，原老闆才會讓價。','wsNegotiate',{},dutyAllowed(s,40))]:[]),
   wsOpt('全買修車廠｜'+money(w.soleQuote),'全收新案。每週工位 6,000；車隊業務另需整備設備 18,000。','wsSign',{id:'sole'},s.cash>=w.soleQuote),
   wsOpt('合夥接手｜30,000','先查帳才可簽。每張實收只拿 75%；每週工位 3,500，設備自付 9,000。','wsSign',{id:'partner'},w.seen.includes('ledger')&&s.cash>=30000),
   wsOpt('只接代修，不買店','無固定成本。承接後外包 8,000；驗收四天後收 16,000。','wsSign',{id:'broker'},true,'primary'),back];
 }
 const deal=WS_DEALS[w.mode],opts=[];
 if(s.growth||growthEligible(s)){
  const growth=workShopCard(a,'工坊長期合作',['自己投資第二工位，或先借用協力工位。每週不同客戶、整備條件與帳期。']);
  workshopJobActions(growth,[option('看工坊長期合作','不扣錢，不改原合約。','wsGrowOpen',null,true,'primary')]);
 }
 workShopCard(a,deal.label,[
  '目前：已入帳 '+money(w.received)+'｜已實付 '+money(w.spent)+'｜原到期未付 '+money(w.unpaid)+'（目前總未付看帳本）。',
  '客戶信任 '+w.client+'｜供應商信用 '+w.supplier+(w.staff?'｜技師留任':'｜未留任技師')+'。',
  '本輪回顧 '+moment(w.reviewAt)+'，已排款項照常，不會結束自由探索。'
 ]);
 if(!w.closed&&!w.exitAt)haulPlan(a);
 if(w.report)workShopCard(a,'兩週營運快照',[
  '實收 '+money(w.report.received)+'｜實付 '+money(w.report.spent)+'｜現金收支 '+(w.report.received-w.report.spent>=0?'+':'')+money(w.report.received-w.report.spent)+'。',
  '快照當下總未付 '+money(w.report.due)+'。帳期款可能在快照後再入帳。'
 ]);
 if(w.closed){workShopCard(a,'已交割',['不追溯取消欠款或讓舊客戶應收消失。']);return [back];}
 if(w.exitAt){workShopCard(a,'等工位交割',[moment(w.exitAt)+' 才實收；不是當下變現。']);
  return [option('等到交割','天災照常；到期款按原時點處理。','wait',w.exitAt),back];
 }
 if(deal.fix&&!w.fixed&&!w.report)opts.push(wsOpt('整備升降架｜'+money(deal.fix),'本人工作 2 小時；只影響車隊單，小保養可以先做。','wsFix',{},s.cash>=deal.fix&&dutyAllowed(s,120)));
 if(w.mode!=='broker'&&!w.staff&&!w.report&&w.seen.includes('staff')&&s.t<w.opened+3*DAY)opts.push(wsOpt('留下技師黃志偉｜4,500','兩週；之後能把工單交給他，不會複製工位。','wsRetain',{},s.cash>=4500));
 for(const d of defs){
  const inv=w.invoice[d.id];
  const note=[wsStatus[d.status]+'｜委託收入 '+money(d.net)+(deal.slice<1?'（已扣合夥分收）':'')+'。'];
  if(d.status==='offer'||d.status==='accepted')note.push('截止 '+moment(d.deadline)+'；'+(d.delay?'驗收 '+d.delay+' 天後才付款。':'驗收即付款。')+(d.lift&&!w.fixed?' 須整備升降架。':''));
  if(d.payAt&&d.status==='receivable')note.push('預計 '+moment(d.payAt)+' 入帳，現在還不能花。');
  if(inv)note.push(inv.paid?(inv.gap?'零件款到期未足額 '+money(inv.gap)+'。':'零件款已結。'):'零件款 '+money(inv.amount)+' 到期 '+moment(inv.at)+'，比車隊應收可能更早。');
  if(d.status==='working') note.push('預計 '+moment(w.busyUntil)+' 完成，鎮上的其他行程照常。');
  const card=workShopCard(a,d.name,note),job=[];
  if(w.report){
   if(d.status==='receivable')job.push(option('等入帳：'+d.name,'仍照常結其他收支。','wait',d.payAt));
   workshopJobActions(card,job);continue;
  }
  if(d.status==='offer')job.push(wsOpt('接：'+d.name,'不會立刻領錢。','wsAccept',{id:d.id},s.t<d.deadline));
  if(d.status==='accepted'&&d.id==='fleet'&&!d.delayed){
   job.push(wsOpt('向陳經理改期兩天',w.client>=1?'靠先前履約紀錄換展延；代價：訂單總額減 3,200，回款也跟著往後。':'要先有一張履約紀錄。','wsDelay',{id:d.id},w.client>=1));
  }
  if(d.status==='accepted'&&!d.parts){
   if(d.outside)job.push(wsOpt('預付外包｜'+money(d.partsPrice),'花 30 分鐘確認備料，再交外包做。','wsParts',{id:d.id},s.cash>=d.partsPrice&&dutyAllowed(s,30)));
   else job.push(option('去車行旁的零件商','現買 '+money(d.partsPrice)+(d.canCredit?'，或四天後付 '+money(d.credit):'；暫無帳期。'),'travel','dealer',true,'primary'));
  }
  if(d.status==='accepted'&&d.parts){
   const gate=w.busyUntil<=s.t&&s.t+d.duration<d.deadline&&(!d.lift||w.fixed);
   if(d.outside)job.push(wsOpt('排給外包：'+d.name,'本人派工 15 分鐘；其餘在背景完成。','wsWork',{id:d.id,by:'outside'},gate&&dutyAllowed(s,15),'primary'));
   else {
    job.push(wsOpt('自己做：'+d.name,d.duration+' 分鐘；工作期間不能再接本人差事。','wsWork',{id:d.id,by:'self'},gate&&dutyAllowed(s,d.duration),'primary'));
    if(w.staff)job.push(wsOpt('交給技師：'+d.name,'本人派工 15 分鐘；你可以離開做其他事。','wsWork',{id:d.id,by:'staff'},gate&&dutyAllowed(s,15)));
   }
  }
  if(d.status==='working')job.push(option('等到完工：'+d.name,'時間會向前，其他活動照常。','wait',w.busyUntil));
  if(d.status==='receivable')job.push(option('等入帳：'+d.name,'會跨過帳單才等到款，先留意可用現金。','wait',d.payAt));
  workshopJobActions(card,job);
 }
 const due=wsUpcoming(s).find(e=>e.k==='ws-invoice');
 if(due)opts.push(option('等到下筆零件帳',moment(due.at)+' 會扣款，不會自動向客戶提早收錢。','wait',due.at));
 if(!w.report)opts.push(option('等到兩週回顧','可能錯過工單；已排到期款會照付。','wait',w.reviewAt));
 if(w.mode!=='broker')opts.push(wsOpt('安排止損退出','交割 2 天。已加工的應收、已買零件的款、已到期未付都留著。','wsExit',{},w.busyUntil<=s.t,'destructive'));
 return [...opts,back];
}
function workshopParts(a){
 const {w,defs}=wsView(s);
 if(!w.mode||w.closed||w.exitAt||w.report)return [];
 const pending=defs.filter(d=>d.status==='accepted'&&!d.outside&&!d.parts);
 if(!pending.length)return [];
 workShopCard(a,'車行旁的零件商',['材料對到一張委託。已接單不等於已備料；月結也不是收入。']);
 return [...pending.flatMap(d=>[
  wsOpt('現付零件：'+d.name+'｜'+money(d.partsPrice),'30 分鐘。今天扣款，沒有月結費。','wsParts',{site:'dealer',id:d.id,terms:'cash'},s.cash>=d.partsPrice&&dutyAllowed(s,30)),
  wsOpt('四天後付：'+d.name+'｜'+money(d.credit),d.canCredit?'現在不扣，但到期仍要從同一錢包付款。':'要先對過帳、不欠零件款，且供應商須肯給帳期。','wsParts',{site:'dealer',id:d.id,terms:'credit'},d.canCredit&&dutyAllowed(s,30))
 ]),option('回修車廠','只帶路，不會自動施工。','wsGo')];
}
function workshopLedger(a){
 const w=s.workshop;
 if(!w?.mode)return;
 const outstanding=Object.values(w.invoice).filter(i=>!i.paid).reduce((n,i)=>n+i.amount,0);
 const j=haulFocus(s);
 const ar=Object.values(w.orders).filter(o=>o.status==='receivable').reduce((n,o)=>n+o.net,0)+(j?.status==='receivable'?j.net:0);
 if(j)workShopCard(a,'社區合約',['實付 '+money(s.haul.spent)+'｜實收 '+money(s.haul.received)+'。'+(j.status==='receivable'?' 待收 '+money(j.net)+'；未入帳不能花。':'')]);
 workShopCard(a,'修車廠',['待收 '+money(ar)+'｜未到期零件款 '+money(outstanding)+'。','尚未收到的款不包含在手上現金；到期未付計入通用未付。']);
}

function workshopClock(a){
 const list=wsUpcoming(s).slice(0,4);
 if(!list.length)return [];
 const show={'ws-hold':'工位費','ws-invoice':'付零件款','ws-deadline':'工單截止','ws-receipt':'客戶付款','ws-complete':'預計完工','ws-exit':'退場交割'};
 workShopCard(a,'工坊日程',list.map(e=>(WS_JOBS[e.job]?.name?'【'+WS_JOBS[e.job].name+'】':'')+show[e.k]+' '+moment(e.at)+'。'));
 return [option('去修車廠處理','只帶路，不會付錢、備料或派工。','wsGo')];
}
