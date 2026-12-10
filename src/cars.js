'use strict';
const CAR_POINTS=Object.freeze([
 {id:'body',label:'板件與接縫'},{id:'tires',label:'輪胎與磨耗'},
 {id:'cabin',label:'內裝與警示燈'},{id:'bay',label:'引擎室可見處'}
]);
const CAR_CASES=Object.freeze([
 {id:'rain',name:'雨季到店',description:'兩輛同級通勤車，同樣可以檢查，也都可以不買。'},
 {id:'commute',name:'通勤到店',description:'不同批次的車，同級同價，車況得重新確認。'}
]);
const CAR_CHECKS={
 body:{fee:1600,minutes:45,label:'車身結構複查'},
 mech:{fee:1200,minutes:45,label:'底盤與機件複查'}
};
const CAR_REPAIRS={
 tires:{fee:3600,minutes:90,label:'更換耗損胎組'},
 alignment:{fee:1800,minutes:60,label:'換磨耗件、調整定位'},
 body:{fee:18000,minutes:240,label:'結構修復（仍須揭露原狀）'}
};
const CAR_CANDIDATES={
 a:{name:'青石 1.5',asking:49800,mileage:'約 8 萬公里',ad:'林怡君說：「通勤自用，平常有保養，輪胎可能快換了。」',
  points:{body:'兩側接縫大致一致，但目視無法排除以往修復。',tires:'前輪快到磨耗指示，短期需編更換費。',cabin:'內裝有常見磨損，啟動後警示燈熄滅。',bay:'可見處乾燥；只看得到表面。'},
  records:'有連續保養紀錄；輪胎留有安裝年份，未找到結構處置單。',drive:'沒有明顯偏移，粗糙路面胎噪較大。'},
 b:{name:'白溪 1.5',asking:36800,mileage:'約 11 萬公里',ad:'陳志宏說：「便宜是因為換新車，方向有點偏，調一調就好。」',
  points:{body:'有一面色澤不同，單靠補漆不能判斷是否傷到結構。',tires:'前輪內側磨耗不均，原因仍不明。',cabin:'方向盤位置看起來稍偏，儀表沒有持續亮燈。',bay:'可見處未見明顯滲漏；無法用這一步判斷偏移原因。'},
  records:'基本保養單齊；有一次外觀補漆記載，沒有附底部量測結果。',drive:'平整路上仍輕微偏向一側；試駕只能確認症狀，不能判定原因。'}
};
const CAR_FINDINGS={
 tires:{body:'此項測量未見明顯結構尺寸異常，但不是全車保證。',mech:'胎紋接近磨耗下限；這次檢查未重現車身偏移。',repair:'tires',raw:46500,fixed:53500},
 alignment:{body:'此項量測落在檢查範圍內，補漆本身不代表車身受損。',mech:'檢查重現單側偏移；發現磨耗件與定位偏差，估價可先處理這兩項。',repair:'alignment',raw:34900,fixed:43000},
 body:{body:'本次量測有結構尺寸不符，和外觀修補相符；即使修復也應揭露這項紀錄。',mech:'確認方向偏移及不均磨耗，但單做定位不能排除車身問題，建議先做車身量測。',repair:'body',raw:24500,fixed:43500}
};
const carFleet=()=>typeof module!=='undefined'&&module.exports?require('./fleet.js'):{fleetBusy,fleetDeduction};
const carOwn=(obj,id)=>Object.hasOwn(obj,id);
const carHistory=s=>s.carsTrial??null;
const carNewRecord=()=>({points:[],records:false,drive:false,checks:[],negotiated:false,discount:0});
function carNewSession(){
 return {caseId:'rain',locked:false,closed:false,records:{a:carNewRecord(),b:carNewRecord()},owned:null,history:[]};
}
function carFinding(state,id){return CAR_FINDINGS[id==='a'?'tires':state.caseId==='rain'?'body':'alignment'];}
function carKnownRepair(state,id){
 const r=state.records[id];
 if(id==='a')return r.points.includes('tires')||r.checks.includes('mech')?'tires':null;
 const actual=carFinding(state,id).repair;
 if(actual==='body')return r.checks.includes('body')?'body':null;
 return r.checks.includes('mech')?'alignment':null;
}
function carEvidence(state,id){
 const r=state.records[id],confirmed=carKnownRepair(state,id);
 if(confirmed==='body')return 2800;
 if(confirmed==='alignment')return 2300;
 if(confirmed==='tires')return r.records?2600:2000;
 if(id==='b'&&r.drive&&r.points.includes('tires'))return 900;
 return 0;
}
function carView(s){
 const state=carHistory(s)||carNewSession();
 const owner=state.owned, visible=owner&&!owner.sold;
 const cars=Object.entries(CAR_CANDIDATES).map(([id,c])=>{
  const r=state.records[id];
  const finding=carFinding(state,id);
  return {id,name:c.name,asking:c.asking,offer:c.asking-r.discount,mileage:c.mileage,ad:c.ad,
   points:Object.fromEntries(CAR_POINTS.map(p=>[p.id,r.points.includes(p.id)?c.points[p.id]:null])),
   records:r.records?c.records:null,drive:r.drive?c.drive:null,
   checks:Object.fromEntries(Object.entries(CAR_CHECKS).map(([k,x])=>[k,{...x,result:r.checks.includes(k)?finding[k]:null}])),
   negotiated:r.negotiated,discount:r.discount,available:!state.closed&&!owner,hasEvidence:carEvidence(state,id)>0};
 });
 return {caseId:state.caseId,cases:CAR_CASES,caseLocked:state.locked||state.closed,cars,
  checks:CAR_CHECKS,fees:{transfer:500},closed:state.closed,owned:visible?carOwnerView(state):null,
  history:state.history.map(x=>({...x}))};
}
function carOwnerView(state){
 const o=state.owned,c=CAR_CANDIDATES[o.id],known=carKnownRepair(state,o.id);
 const finding=carFinding(state,o.id);
 const r=state.records[o.id], notes=[];
 if(r.drive)notes.push(c.drive);
 for(const k of r.checks)notes.push(finding[k]);
 if(known&&!r.checks.length)notes.push('目視發現胎紋磨耗。');
 if(o.repaired)notes.push('已執行：'+CAR_REPAIRS[o.repaired].label+'。原車狀況不因維修紀錄而隱匿。');
 if(!notes.length)notes.push('未完成獨立檢查，將如實標記車況未確認。');
 // Consignment quote is revealed only after requesting appraisal; buyer's amount is not a diagnostic conclusion.
 return {id:o.id,name:c.name,price:o.price,fee:500,repaired:o.repaired,
  repairOptions:known&&!o.repaired&&!o.saleAt?[{id:known,...CAR_REPAIRS[known]}]:[],
  saleQuote:o.saleQuote??null,saleAt:o.saleAt??null,disclosure:notes};
}
function carAction(s,key,v,h){
 if(!['carCase','carInspect','carRecords','carDrive','carNegotiate','carBuy','carCheck','carRepair','carQuote','carSale','carAbort'].includes(key))return null;
 const garage=key==='carCheck'||key==='carRepair';
 if(v?.site!==(garage?'garage':'dealer'))return garage?'請先到獨立保修廠。':'請先到車商。';
 if(s.shift)return '先完成或放棄現在的班次。';
 const state=s.carsTrial??(s.carsTrial=carNewSession());
 if(state.closed)return '本輪看車已結束；不能重置、再翻賣或領款。';
 if(key==='carCase'){
  if(state.locked||!CAR_CASES.some(c=>c.id===v.id))return '開始看車後不能切換這批車。';
  state.caseId=v.id;return '';
 }
 if(key==='carAbort'){
  if(state.owned)return '已過戶，不能用離開看車取消交易。';
  state.closed=true;state.locked=true;
  state.history.push({kind:'abort',at:s.t});
  h.say(s,'你選擇不買。已付的檢查費與花掉的時間不會退。','news');return '';
 }
 if(carFleet().fleetBusy(s)&&['carCheck','carRepair','carQuote','carSale'].includes(key))return '這台車商用短租中。車行完成還車驗收後，才能辦檢修或寄售。';
 if(s.haul?.carUntil>s.t&&['carCheck','carRepair','carQuote','carSale'].includes(key))return '自用車正在送修繕料，等領回再辦。';
 if(['carRepair','carQuote','carSale'].includes(key)){
  const o=state.owned;
  if(!o||o.sold||o.saleAt)return '沒有可處理的車，或已在等結算。';
  if(key==='carRepair'){
   const repair=carOwn(CAR_REPAIRS,v.kind)?CAR_REPAIRS[v.kind]:null;
   if(o.repaired||!repair||carKnownRepair(state,o.id)!==v.kind)return '請先驗明可處理的項目，不可重複維修。';
   if(!h.dutyAllowed(s,repair.minutes)||!h.spend(s,repair.fee))return '現金不足，或現在需要先休息。';
   o.repaired=v.kind;o.saleQuote=null;
   carTime(s,repair.minutes,h);
   state.history.push({kind:'repair',at:s.t,amount:repair.fee,id:o.id});
   h.say(s,'已完成'+repair.label+'，支出 '+repair.fee+'。','bill');return '';
  }
  const finding=carFinding(state,o.id);
  if(key==='carQuote'){
   if(o.saleQuote!==null)return '已取得目前狀況的寄售報價。';
   if(!h.dutyAllowed(s,30))return '請先休息，再做寄售估價。';
   carTime(s,30,h);
   o.saleQuote=Math.max(0,(o.repaired===finding.repair?finding.fixed:finding.raw)-carFleet().fleetDeduction(s));
   h.say(s,'買方按現況估價 '+o.saleQuote+'；估價不是診斷，現在沒有任何款項入帳。','news');
   return '';
  }
  if(o.saleQuote===null)return '先取得報價與揭露清單，再決定是否寄售。';
  o.saleAt=s.t+2*h.DAY;
  h.event(s,'car-sale:once',o.saleAt,'car-sale');
  h.say(s,'已確認寄售，登記揭露事項。尾款兩天後才可動用。','news');
  return '';
 }
 if(!carOwn(CAR_CANDIDATES,v.id))return '找不到這輛車。';
 if(state.owned&&(state.owned.id!==v.id||key!=='carCheck'||state.owned.saleAt))return '已選車過戶，不能重複購入或換車。';
 const c=CAR_CANDIDATES[v.id],r=state.records[v.id];
 if(key==='carBuy'){
  const price=c.asking-r.discount;
  if(!h.spend(s,price+500))return '現金不夠付車款和 500 過戶費。';
  state.locked=true;
  state.owned={id:v.id,price,repaired:null,saleQuote:null,saleAt:null,sold:false};
  state.history.push({kind:'purchase',at:s.t,amount:price+500,id:v.id});
  h.say(s,'一次付清 '+(price+500)+'（含過戶費）。現在持有車輛，還不是收益。','bill');
  return '';
 }
 if(key==='carNegotiate'){
  if(r.negotiated)return '每輛只接受一次議價。';
  r.negotiated=true;r.discount=carEvidence(state,v.id);state.locked=true;
  h.say(s,r.discount?'依現有證據，車商讓價 '+r.discount+'。':'這次缺乏足夠證據，沒有讓價。','news');return '';
 }
 let mins, mark, fee=0;
 if(key==='carInspect'){
  if(!CAR_POINTS.some(p=>p.id===v.part)||r.points.includes(v.part))return '這個部位無法再檢查。';
  mins=10;mark=()=>r.points.push(v.part);
 }else if(key==='carRecords'||key==='carDrive'){
  const field=key==='carRecords'?'records':'drive';
  if(r[field])return '已經看過這項資料。';
  mins=key==='carRecords'?10:25;mark=()=>{r[field]=true;};
 }else if(key==='carCheck'){
  if(!carOwn(CAR_CHECKS,v.kind)||r.checks.includes(v.kind))return '這項檢查不存在或已完成。';
  const def=CAR_CHECKS[v.kind];mins=def.minutes;fee=def.fee;mark=()=>r.checks.push(v.kind);
 }else return null;
 if(!h.dutyAllowed(s,mins)||fee&&!h.spend(s,fee))return '現金不足，或現在需要先休息。';
 state.locked=true;carTime(s,mins,h);mark();
 if(fee){
  state.history.push({kind:'inspection',at:s.t,amount:fee,id:v.id,check:v.kind});
  h.say(s,'獨立檢查已出報告，支出 '+fee+'。','bill');
 }
 return '';
}
function carTime(s,mins,h){
 const start=s.t;h.advance(s,start+mins);h.duty(s,start,s.t);
}
function carEvent(s,e,h){
 if(e.k!=='car-sale')return false;
 const state=carHistory(s),o=state?.owned;
 if(e.id!=='car-sale:once'||!o||o.sold||o.saleAt!==e.at||o.saleQuote===null)return true;
 o.sold=true;state.closed=true;h.income(s,o.saleQuote);
 state.history.push({kind:'sale',at:s.t,amount:o.saleQuote,id:o.id});
 h.say(s,'寄售款 '+o.saleQuote+' 實際入帳。這筆交易已結案。','good');
 return true;
}
if(typeof module!=='undefined')module.exports={CAR_POINTS,CAR_CASES,carView,carAction,carEvent};
