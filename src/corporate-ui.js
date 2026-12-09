'use strict';
let corpFocus=null;
function corpPanel(a,target,i){
 const p=s.lots[target],c=p.corp,j=p.corpLast;
 const opts=[];
 if(j&&!c)tenantSummary(a,'上期企業租約',[
  j.reason,'實收 '+money(j.received)+'｜裝修與處理實付 '+money(j.spent)+'｜停用扣減 '+money(j.skipped)+'。未含建物持有費。'+
   (j.returned||j.returnDue?' 提前款退 '+money(j.returned)+'，退費未付 '+money(j.returnDue)+'。':'')
 ]);
 if(c){
  const key=CORP_TERMS[c.mode],status=c.status==='setup'?'待驗收':c.status==='fitting'?'安排施工中':'已入住';
  tenantSummary(a,key.label,[
   status+'｜租期到 '+moment(c.ends)+'。不會自動重簽。',
   '已實付 '+money(c.spent)+'｜已實收 '+money(c.received)+(c.skipped?'｜未收到 '+money(c.skipped):'')+'。未含持有費。',
   ...c.rents.filter(r=>r.status==='unpaid').map(r=>'預計 '+moment(r.at)+(r.amount<0?' 退回最多 '+money(Math.min(c.received,-r.amount)):' 收 '+money(r.amount))+'；尚未結。'),
   ...(c.status==='running'?[]:['驗收請於 '+moment(c.fitBy)+' 前完成。逾期不退已付訂料。'])
  ]);
  if(c.status==='setup'){
   for(const [by,q] of Object.entries(CORP_FIT)){
    const ok=!p.damage&&s.t+q.minutes<c.fitBy&&s.cash>=q.cash&&dutyAllowed(s,q.prep);
    opts.push(option(by==='self'?'自己監工與點交':'派工班處理｜4,000',by==='self'?'本人占 2 小時，不另付安裝費。':'派工 15 分鐘，六小時後回報，可並行別件事。','corpFit',{target,by},ok,by==='self'?'primary':''));
   }
   opts.push(option('撤回企業租約','沒開工可以撤回；已付訂料不退，不會收到租金。','corpCancel',{target},true,'destructive'));
  }else if(c.status==='fitting'){
   opts.push(option('等工班回報',moment(c.fitAt)+'；同局的其他帳單和訂單還是照時計算。','wait',c.fitAt));
  }else{
   const next=c.rents.find(r=>r.status==='unpaid');
   if(next)opts.push(option('等到下筆企業租金',moment(next.at)+'；遇大雨先停。','wait',next.at));
   opts.push(option('等到企業租期結束','下一期自行找房客；沒有自動續約。','wait',c.ends));
  }
  return opts;
 }
 if(!corpEligible(s,target,i))return null;
 const focus=corpFocus?.target===target?corpFocus.mode:null;
 tenantSummary(a,'企業租約・三週',['可選一般出租。企業占用整棟，起租後不能同時掛賣或複製租金。']);
 const modes=Object.keys(CORP_TERMS);
 for(const k of modes){
  const d=corpOffer(s,i,k);
  if(!d.can)continue;
  opts.push(option('看報價：'+d.label,'簽約不必答應；可以先比回款表。','corpFocus',{mode:k,target},true));
 }
 if(focus&&modes.includes(focus)){
  const d=corpOffer(s,i,focus);
  if(d.can){
   const f=corpForecast(s,target,d,estateInfo);
   const script=focus==='quick'?'林柏宏：「工作室下週就要搬，什麼都不用改。每週可以先付，但我們只能租三週。」':
    focus==='premium'?'許雅婷：「整層有產值，不過我們要改動線。材料由你先付，財務會等第三週一起結。」':
    '許雅婷：「上次你準時交貨，我可以先請款 15,000。總額要少 4,800，尾款第三週。」';
   tenantSummary(a,'報價預覽：'+d.label,[
    script,
    '先付 '+money(d.fitCost)+'｜三週總收 '+money(d.gross)+'｜簽後手上 '+money(f.open)+'。',
    ...d.at.map((at,n)=>moment(at)+' 預計收 '+money(d.receipts[n])+'。'),
    f.first?'⚠ 帳有可能付不出：'+moment(f.first.at)+'，'+f.first.label+'後少 '+money(-f.first.amount)+'。':
     '按既知帳單及準時回款估算，三週最低可用 '+money(f.min)+'。',
    '只計已知固定帳與本約、以先扣帳再收租估算，不含新交易、追加工班費、積水、其他應收'+(s.due?'；你還有未付 '+money(s.due):'')+'。'+(d.fit?' 材料不退，兩天內驗收。':'')
   ]);
   const timeline=E('details',{className:'summaryBox tenancyCard corpFlow'});
   timeline.append(E('summary',{textContent:'展開三週現金流：'+f.rows.length+' 筆'}));
   let projected=f.open;
   for(const row of f.rows){
    projected+=row.amount;
    timeline.append(E('small',{textContent:moment(row.at)+'｜'+row.label+' '+(row.amount>0?'+':'−')+
      money(Math.abs(row.amount))+' → '+(projected<0?'差 '+money(-projected):'餘 '+money(projected))}));
   }
   a.append(timeline);
   opts.push(option('簽約：'+d.label,d.fit?'照報價先付訂料；沒有現金預支。':'第一筆明天才入帳。','corpSign',{mode:focus,target},s.cash>=d.fitCost,'primary'));
  }
 }
 return opts;
}
function corpClock(a){
 const jobs=corpAgenda(s);
 if(!jobs.length)return [];
 tenantSummary(a,'企業租約排程',jobs.map(j=>nameOf(j.target)+'｜'+(j.kind==='fit'?'驗收截止 ':'預計回款 ')+moment(j.at)+'。'));
 return jobs.map(j=>option('去看 '+nameOf(j.target)+' 的企業租約','只帶路，不會簽約、施工或提前收租。','travel',j.target));
}
function corpLedger(a){
 for(const [target,p] of Object.entries(s.lots)){
  const c=p.corp;
  if(c)tenantSummary(a,nameOf(target)+'・企業租約',[
    '已付 '+money(c.spent)+'｜已收 '+money(c.received)+'｜尚未結算 '+money(c.rents.filter(r=>r.status==='unpaid').reduce((n,r)=>n+r.amount,0))+'。'
  ]);
 }
}
