'use strict';
let managerDesk=false;
const mgrH=()=>({DAY,WEEK,dutyAllowed});
const mgrOp=(label,sub,key,extra={},ok=true,style='')=>option(label,sub,key,{site:'garage',id:s.manager?.id,...extra},ok,style);
const mgrEntry=()=>option('看店長三週試營','試試自己留哪些決定；一般工作不是永遠都要自己點。','mgrOpen',null,true,'primary');
function mgrDesk(a){
 const m=s.manager,h=mgrH(),d=m?.current,back=option('回第二工位','','mgrBack');
 const open=workShopCard(a,'方淑芬的三週試營簿',[
  '淑芬：「讓我處理例行工。我不想把房租、生活費的現金拿去囤料，也不會替你答應只有老闆能簽的事。」',
  '自營或授權都試相同三位客戶。試營開始後，每週只發這一案，不再同時提供普通散案或三張固定約。',
  '授權上限含料、店長工資及費用。店長不得借款、不得把手上現金扣到 '+money(MGR_RESERVE)+' 以下。你手動決定時則自己承擔。'
 ]);open.id='mgr-book';
 coopBook(a);
 if(mgrCanSign(s)){
  const s1=workShopCard(a,'選一個方式｜簽下不即時扣款',[
   '接下來三位：'+MGR_ROWS.map(r=>r.name).join('、')+'。',
   '較寬的授權方便，但每個啟動的工案都要多付店長費。留的錢可以用來開攤、修房或等回款。'
  ]);
  const compare=Object.entries(MGR_PLANS).map(([plan,p])=>{
   const auto=MGR_ROWS.filter(x=>p.fee&&x.kit+MGR_SETUP+p.fee<=p.max);
   const expected=MGR_ROWS.reduce((n,x)=>n+x.kit+(auto.includes(x)?MGR_SETUP+p.fee:MGR_SELF),0);
   const ownerTime=MGR_ROWS.reduce((n,x)=>n+(auto.includes(x)?(x.owner?MGR_WITNESS:0):MGR_PREP+MGR_WITNESS),0);
   return {plan,p,expected,ownerTime};
  });
  s1.append(E('p',{className:'state',textContent:'假設三案都做完：沒授權的由你接，並留足時段。下表不含原工位與家庭支出，不把還沒到的款當現金。'}));
  workshopJobActions(s1,compare.map(({plan,p,expected,ownerTime})=>mgrOp(p.label,
   '三案共付 '+money(expected)+'，本人約 '+ownerTime+' 分鐘。'+(p.fee?'每案自動上限 '+money(p.max)+'，保留 '+money(MGR_RESERVE)+'。':'沒有店長費。'),
   'mgrSign',{plan},true,plan==='lean'?'primary':'')));
  if(coopCommunity(s)){
   const r=MGR_COMMUNITY;
   const q=workShopCard(a,'社區急件版｜本人多驗一次',[r.dialog,
    '只替換第二週的社區案，不增加單量。一般版第 5 天中午前驗，驗後 5 天收 '+money(MGR_ROWS[1].gross)+'；急件第 3 天 09:30 前驗，隔天收 '+money(r.gross)+'。其餘兩案一樣。'
   ]);
   workshopJobActions(q,Object.entries(MGR_PLANS).map(([plan,p])=>
    mgrOp(p.label+'｜社區急件版','第二週'+(p.fee&&r.kit+MGR_SETUP+p.fee<=p.max?'可依預備金由店長備料，仍需本人驗。':'需本人備料及驗收。')+' 失約已付不退。','mgrSign',{plan,community:true},true,plan==='wide'?'primary':'')
   ));
  }
 }else if(!mgrLock(s)){
  open.append(E('p',{textContent:bayletLive(s)?'工位暫讓中。點交取回後，才可再簽店長試營。':'須已開放第二工位、至少完成三批、無未付帳單及未完成工單，且無現行客戶保留檔期。'}));
 }
 if(m){
  const pending=Object.values(m.sales).reduce((total,q)=>total+q.gross,0);
  const p=workShopCard(a,m.state==='active'?(s.t<m.start?'已安排，等開始':'試營進行中'):'本輪已結算',[
   MGR_PLANS[m.plan].label+(m.community?'（社區急件版）':'')+'｜'+moment(m.start)+' 至 '+moment(m.end)+'。',
   '已完成 '+m.done+' 批｜店長備料 '+m.npc+' 批｜未接 '+m.skips+'｜失約 '+m.missed+'。',
   '這輪管理操作 '+m.decisions+' 次（選試營、自己備料或驗收、主動放棄／退出）；帶路、看通知與等時間不算。',
   '已實付 '+money(m.cashOut)+'｜已入帳 '+money(m.cashIn)+'｜各輪待收 '+money(pending)+'，未扣原本固定持有。',
   ...m.results.map(r=>r.name+'｜'+({receivable:'已驗收（等或已收款）',skipped:'不接，未花錢',missed:'已失約',ready:'等你本人',making:'整備中',self:'自行備料',approval:'等你決定'}[r.phase]??r.phase)+'｜個案已付 '+money(r.cost)+'。')
  ]);p.id='mgr-status';p.dataset.phase=m.state;
  if(m.last)p.append(E('p',{textContent:m.last.detail}));
  if(d&&m.state==='active'&&!['missed','skipped','receivable'].includes(d.phase)){
   const c=workShopCard(a,d.name,[
    d.dialog,'期限 '+moment(d.due)+'；驗收後 '+d.lag+' 天才收 '+money(d.gross)+'。',
    d.phase==='approval'?d.why+'，目前未扣。':d.phase==='ready'?'已備好，需本人到場驗收 45 分鐘。':d.phase==='making'?'預計 '+moment(d.finish)+' 完工。':'這週由你自己決定要不要接。',
    '下一步：'+(['approval','self'].includes(d.phase)?'現付 '+money(d.kit+MGR_SELF)+'，親自整備 '+MGR_PREP+' 分鐘後還要驗收；不接則不扣款。':money(d.cost)+' 已付，並不算有收入。')
   ]);c.id='mgr-action';c.dataset.phase=d.phase;
   if(['approval','self'].includes(d.phase))workshopJobActions(c,[mgrOp('自己備料施工｜'+money(d.kit+MGR_SELF),'現在支付並做完準備。不是替你加碼授權。','mgrMake',{i:d.i},mgrCanSelf(s,d,h),'primary'),mgrOp('這案不接','這週不花錢；下一週按原授權。','mgrDecline',{i:d.i})]);
   if(d.phase==='ready')workshopJobActions(c,[mgrOp('本人驗收｜45 分鐘','按原規格簽字；仍須等帳期。','mgrCheck',{i:d.i},s.t+MGR_WITNESS<=d.due&&dutyAllowed(s,MGR_WITNESS),'primary')]);
  }
  workshopJobActions(p,mgrClock());
  if(m.state==='active')workshopJobActions(p,[mgrOp('結束試營，回一般合作','已付不退，應收照常。若手上已開工先做完。','mgrExit',{},!d||!['making','ready','checking'].includes(d.phase),'destructive')]);
 }
 return [back];
}
function mgrClock(){
 const m=s.manager;if(!m)return [];
 const d=m.current,rows=[];
 const adds=(label,t)=>{if(t>s.t)rows.push(option(label,moment(t)+'；其他帳單仍照原日。','wait',t));};
 if(m.state==='active'){
  if(s.t<m.start)adds('到店長試營開始',m.start);
  else{
   if(d?.phase==='making')adds('等店長或工坊完工',d.finish);
   if(mgrDeadline(s)!=null)adds('到目前委託期限',d.due);
   if(d&&d.i<2)adds('到試營下週',m.start+(d.i+1)*WEEK);
   else adds('等三週試營結束',m.end);
  }
 }
 const nxt=Object.values(m.sales).sort((a,b)=>a.at-b.at)[0];
 if(nxt)adds('等店長簿入款',nxt.at);
 return rows;
}
