'use strict';
let bayletDesk=false;
const bayletEntry=()=>option('暫讓第二工位','跨行經營缺現金時考慮。不是賣掉工位或新增借款。','bayletOpen',null,true,'primary');
function bayletPane(a){
 const x=s.baylet,why=bayletReason(s),opts=[];
 const p=workShopCard(a,'工位讓給同業，資金還是時間？',[
  '曾正彥：「你同時有租屋、攤又有工位。在別的生意急著用錢時，可以暫讓工位給我。帳期和使用期間都寫清楚。」',
  '整理費 6,000，親自留 45 分鐘。讓渡期間維護由對方付，但自己的客戶只能借外部工位；不再分給另一張店長／固定檔期合約。',
  '這不是快轉套利。期滿可本人花一小時交回；兩天內沒來，公所會代辦並收 4,800。'
 ]);p.id='baylet-pane';p.dataset.state=x?.state??'offer';
 if(x){
  const t=BAYLET_TERMS[x.plan];
  p.append(E('p',{className:'state',textContent:t.label+'｜已付 '+money(x.fees)+'｜實收 '+money(x.received)+'｜已由對方負擔維護 '+money(x.covered)+'。'+(x.unpaid?' 未付 '+money(x.unpaid)+'。':'')}));
  if(bayletLive(s)){
   p.append(E('p',{textContent:'交回：'+moment(x.due)+' 起，'+moment(x.cut)+' 前須完成。'+(t.first?'已經實收，交回不再入帳。':'未收 '+money(t.gross)+'，不可先花。')}));
   if(x.state==='occupied')opts.push(option('等到工位可點交',moment(x.due)+'；不代你處理。','wait',x.due));
   if(x.state==='return')opts.push(option('本人點交工位｜1 小時','先確認工作與時間；點交完成才回復自有工位。','bayletBack',{site:'garage',n:x.n},s.t+BAYLET_CHECK<=x.cut&&dutyAllowed(s,BAYLET_CHECK),'primary'));
   if(x.cut>s.t)opts.push(option('等到交接截止',moment(x.cut)+'；將改代辦並收 4,800。','wait',x.cut));
  }else p.append(E('p',{textContent:'上段已交回；至少到 '+moment(x.again)+' 並驗收新的原委託，可再談。'}));
 }
 if(!bayletLive(s)){
  if(why)p.append(E('p',{textContent:why}));
  const h=cashWeekNow();
  p.append(E('p',{textContent:h.first?'七天已排支出有缺口 '+money(h.first.gap)+'；再看資本支出時不要把未收當現金。':'七天已排帳單暫無缺口；買地、備料等還沒承諾的支出不在裡面。'}));
  for(const [plan,b] of Object.entries(BAYLET_TERMS)){
   opts.push(option(b.label,b.npc+' '+(b.first?'付整理後口袋立即淨增 '+money(b.gross-BAYLET_FEE)+'。':'今天先少 6,000，按時點交入帳 '+money(b.gross)+'。'),
    'bayletSign',{site:'garage',plan},!why&&s.cash>=BAYLET_FEE&&dutyAllowed(s,BAYLET_PREP),b.first?'primary':''));
  }
 }
 if(s.shop.leased)opts.push(shortcutTask(relaySite(s)==='high'?'去坡地備援店':'去我的攤位',relaySite(s)));
 for(const [site,l] of Object.entries(s.lots))if(l.tenant)opts.push(shortcutTask('看租屋｜'+nameOf(site),site));
 opts.push(option('看七天現金表','只看已排與有條件的變動，不動用資金。','cwOpen'),option('回第二工位','','bayletLeave'));
 return opts;
}
