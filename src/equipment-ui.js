'use strict';
let eqOpen=false;
const eqOpt=(label,help,key,id,able=true,style='')=>option(label,help,key,{site:'market',id},able,style);
function eqEntry(){
 return s.week||s.orders?[]:[eqOpt('市場設備行・二手冰櫃','可代賣、買修轉售，或留著出租；不用換模式。','eqOpen',null,true,'primary')];
}
function eqPanel(a){
 const g=s.gear,back=option('回批發市場','繼續看食材或其他店家，不會結束委託。','eqBack');
 const opts=[];
 if(!g)return [back];
 const label={open:'還沒簽',holding:'持有或受託中',shipping:'交接中',receivable:'已驗收・等帳期',paid:'已收款',closed:'已放棄',hiring:'出租中',kept:'已租滿兩週・保留設備',salvage:'等回收款',retired:'回收款已入帳',installed:'在我的河岸攤位使用'}[g.status];
 tenantSummary(a,'陳福生的二手冰櫃',[
  '陳福生：「熟識的餐廳收了，這台說有換過東西。市場想便宜收，民宿肯等真正修好。」',
  label+'｜實付 '+money(g.spent)+'，實收 '+money(g.received)+(g.unpaid?'；保養到期曾差 '+money(g.unpaid):'')+'。',
  '第一次來談後，阿玲可等兩天；民宿收驗證設備四天。錯過兩個報價不能另開本輪。'
 ]);
 for(const e of g.seen)tenantSummary(a,EQ_EVIDENCE[e].label,[EQ_EVIDENCE[e].text]);
 if(['open','holding'].includes(g.status)){
  for(const [id,d] of Object.entries(EQ_EVIDENCE))if(!g.seen.includes(id))
   opts.push(eqOpt(d.label,d.minutes+' 分鐘；'+(d.fee?'費用 '+money(d.fee)+'。':'不花錢。'),'eqProbe',id,s.cash>=d.fee&&dutyAllowed(s,d.minutes)));
 }
 if(g.status==='open'){
  const p=eqKnown(g)?EQ_PRICE.negotiated:EQ_PRICE.ask;
  tenantSummary(a,'先看會壓住多少現金',[
   '買斷先付 '+money(p)+'，'+(s.cash>=p?'手上剩 '+money(s.cash-p):'還少 '+money(p-s.cash))+'；維修、搬入及其他照原時間付。',
   '代售不墊成本，但買家入帳後只能拿四分之一。'
  ]);
  opts.push(eqOpt('代售・不墊買款','只拿成交額 25%，不攤維修費。還要等買方驗收和各自帳期。','eqDeal','consign',true,'primary'),
   eqOpt('買下機器｜'+money(p),(eqKnown(g)?'有兩份資料，已談折讓。':'現況買斷；尚有未確認的故障。')+' 付款後要賣或自行修，不能退回。','eqDeal','buy',s.cash>=p),
   eqOpt('不接這台冰櫃','不花其他錢；檢查費不退。','eqExit',null,true));
 }
 if(g.status==='holding'){
  if(!g.repaired&&g.fixedAt)opts.push(option('等設備修好',moment(g.fixedAt)+' 預計回到市場。','wait',g.fixedAt));
  if(!g.repaired&&!g.fixedAt&&g.seen.includes('load')){
   const bought=g.mode==='buy';
   opts.push(eqOpt(bought?'付維修費｜3,400':'請原主自費送修',bought?'本人需兩小時。':'安排 30 分鐘，設備一天後才回來。','eqFix',null,bought?s.cash>=3400&&dutyAllowed(s,120):dutyAllowed(s,30)));
  }
  for(const id of ['fast','slow']){
   const q=eqBuyer(s,g,id),reason=g.fixedAt&&!g.repaired?'機器還在修。':q.why;
   const buyer=id==='fast'?'賣給市場阿玲':'交給民宿供應部';
   tenantSummary(a,buyer,[
    '交付截止 '+moment(q.by)+'｜'+(g.mode==='consign'?'成交價 '+money(q.gross)+'，你的抽成 '+money(q.net):'你的收入 '+money(q.net))+'。',
    id==='fast'?'驗收當場入帳；如果還沒修，就是按現況估價。':'驗收四天後才付，你得先撐過其他帳。'
   ]);
   opts.push(eqOpt(buyer+'｜'+money(q.net),reason||'本人交接 '+q.mins+' 分鐘。','eqSend',id,!reason&&dutyAllowed(s,q.mins),'primary'));
  }
  if(g.mode==='buy')opts.push(eqOpt('保留設備，租給河岸攤商','兩週各 7,800，前兩筆保養各 2,400 先扣；收款日遇暴雨停業，本週沒租金。不另轉賣。','eqHire',null,g.repaired&&eqKnown(g)&&dutyAllowed(s,45)));
  else if(!g.fixedAt)opts.push(eqOpt('退回代售委託','不再交接給買家；已付檢查費不退。','eqExit',null));
 }
 if(g.status==='receivable')opts.push(option('等民宿款入帳',moment(g.freight.payAt)+'；途中固定帳仍照付。','wait',g.freight.payAt,true,'primary'));
 if(g.status==='paid'&&g.trust&&!g.followAt)opts.push(eqOpt('接受回訪：代看設備清單','履約後才能接。本人 40 分鐘，兩天後收 4,600；不用再買機器。','eqFollow',null,dutyAllowed(s,40)));
 if(g.followAt&&!g.followPaid)opts.push(option('等估價費入帳',moment(g.followAt)+'；不是簽約拿錢。','wait',g.followAt));
 if(g.status==='kept')opts.push(eqOpt('交給回收商｜11,600','45 分鐘交機，兩天後收款，只能交機一次。','eqSalvage',null,dutyAllowed(s,45)));
 if(g.status==='salvage')opts.push(option('等回收款','同局帳單照常。','wait',g.salvageAt));
 if(g.status==='hiring'){
  const n=eqSchedule(s).find(e=>e.k==='eq-hire-pay');
  if(n)opts.push(option('等設備租金',moment(n.at)+'；之前要先付保養費。','wait',n.at,true,'primary'));
 }
 return [...opts,back];
}
function eqShop(a){
 if(s.week||s.orders||!s.gear)return [];
 const g=s.gear,o=[];
 const opt=(name,hint,key,enabled)=>option(name,hint,key,{site:'shop'},enabled);
 if(g.status==='installed'){
  tenantSummary(a,'自用冰櫃',[eqCold(s)?'供電中｜只使新進生食材在遊戲內多存一天，不增加 72 份上限。':'未提供額外保存期，檢查積水和電費。','持有耗電每週 1,600；停止使用後，仍有延長期的批次回到原保存期。']);
  o.push(opt('拆下冰櫃','30 分鐘。已買食材回到原保存期。','eqUninstall',dutyAllowed(s,30)));
  if(!g.power)o.push(opt('恢復冰櫃用電','先繳清未付並修好店面。','eqResume',!s.due&&!s.shop.damage));
 }else if(g.status==='holding'&&g.mode==='buy'&&g.repaired&&eqKnown(g)){
  o.push(opt('安裝自用冰櫃｜2,000','1 小時；只能自用、賣出或租給別人擇一。裝後每週付 1,600。','eqInstall',s.cash>=2000&&!s.shop.damage&&dutyAllowed(s,60)));
 }
 return o;
}
function eqLedger(a){
 const g=s.gear;
 if(!g?.mode)return;
 const future=g.status==='receivable'?g.freight.net:0;
 tenantSummary(a,'二手設備行',['實付 '+money(g.spent)+'｜實收 '+money(g.received)+(future?'｜民宿待收 '+money(future):'')+'。保留機器不是現金。']);
}
function eqAgenda(a){
 const rows=eqSchedule(s);
 if(!rows.length)return [];
 const title={'eq-fixed':'設備修復','eq-delivered':'交機','eq-paid':'民宿付款','eq-follow':'估價款','eq-hire-fee':'設備保養費','eq-hire-pay':'設備租金','eq-salvage':'回收款','eq-power':'自用冰櫃電費'};
 tenantSummary(a,'設備行日程',rows.map(r=>title[r.k]+'｜'+moment(r.at)+'。'));
 return [option('去市場設備行','只帶路，不會簽約或付費。','eqGo')];
}
