import {riskSeason, seasonScene, seasonWindow, seasonDecisions, seasonOutline} from './risk-seasons.js';

const mod = (function(){
const cfg=[
 ['home','封街前的存款','林姨在月底前提醒你：帳上有餘額，不代表每一筆錢都可以用。這八週，你想有能力自己接單、守住住處。'],
 ['bread','要不要簽這張大單？','宜君找到一筆節慶團購。金額很好看，但你得先墊貨，而且付款日不是交貨日。'],
 ['shop','雨水灌進工作車','阿哲把車推到屋簷下。你的送料動線出了問題，今天得決定要修車還是走替代路線。'],
 ['office','房租期限和工坊租約','美伶攤開租約：要先鎖下空間，可以；但押金不是下個月的現金。'],
 ['market','冷藏故障前的抉擇','早市的冷藏櫃停了。貨還在裡頭。現在少花，不一定代表最後虧得少。'],
 ['bread','要發工錢，還是先留週轉？','你想把合作關係做下去，宜君問你能不能照談好的方式付工錢。'],
 ['park','點燈節的最後一個名額','孟叔留下最後一張攤位單。要先付場地和訂貨的錢，不必把報酬最高的那一格當成答案。'],
 ['home','這一輪到底站穩了沒？','林姨先看最後一筆帳，再看還錢和報酬。她不在乎帳面上未收到的承諾是不是很好看。']
];
const contractNames={big:'整批接單',small:'兩段交貨',day:'固定白班'};
const params={target:88,trust:4};
const lab=(amount,label,week)=>({amount,label,week});
const sum=a=>a.reduce((n,x)=>n+x.amount,0);
const o=(id,name,desc,out=0,x={})=>({id,name,desc,out,...x});
const money=n=>(n<0?'−':'')+'NT$'+Math.round(Math.abs(n)*1000).toLocaleString('zh-TW');
const lastWeek=()=>cfg.length-1;
const isExtension=s=>s.week>=cfg.length && !!s.extension;
const scene=s=>isExtension(s)?seasonScene(s):cfg[s.week];
function start(weather=Math.random()<.5?'wet':'clear',client=Math.random()<.5?'late':'steady',seed=Math.floor(Math.random()*2**32)){
 return {week:0,cash:58,debt:0,trust:2,weather,client,seed,prep:null,contract:null,loss:0,bridgeUsed:false,actionUsed:false,receipts:[],bills:[],history:[],events:[],ended:null,lateGap:0};
}
const rumor=s=>[
 s.weather==='wet'?'河川警戒：第 3 週有積水風險，第 5 週可能還有一筆臨時冷藏費。':'河川警戒已下修，交通仍要處理；第 5 週冷藏費可能比較低。',
 s.client==='late'?'客戶提醒：內部驗收排很滿，整批貨有晚付一週的風險。':'客戶平常付款正常，但先收訂金或談書面驗收比較可控。'
];
function baseBills(week,weather){
 return [lab(8,'基本生活與固定支出',week),
  ...(week===2||week===5?[lab(15,'房租・早上到期',week)]:[]),
  ...(week===4?[lab(weather==='wet'?12:6,'冷藏故障臨時分攤・早上到期',week)]:[])];
}
function windowOf(s){
 if(s.ended)return null;
 const w=s.week;
 if(isExtension(s)){
  const {bills,late}=seasonWindow(s,lab);
  return {week:w,bills,late,need:sum(bills),income:sum(late),gap:Math.max(0,sum(bills)-s.cash)};
 }
 const bills=[...baseBills(w,s.weather),...s.bills.filter(x=>x.week===w)];
 const late=[lab([17,15,13,10,8,11,12,14][w],'當週基礎收入・傍晚入帳',w),...s.receipts.filter(x=>x.week===w)].map(x=>{
  if(x.label.startsWith('整批尾款'))return {...x,amount:Math.max(0,x.amount-s.loss)};
  return x;
 });
 return {week:w,bills,late,need:sum(bills),income:sum(late),gap:Math.max(0,sum(bills)-s.cash)};
}
function checklist(s){
 return {cash:s.cash>=params.target,trust:s.trust>=params.trust,debt:s.debt===0};
}
function outline(s){
 if(isExtension(s))return seasonOutline(s.lastSeason?.endWeek===s.week&&s.ended?{...s,week:s.week-1}:s,money);
 const w=s.week;
 return [
 '房租在第 3、6 週**早上**各到期 NT$15,000，另有每週基本支出 NT$8,000。',
 s.prep==='terms'?'你已取得書面分批驗收條件，整批款在第 4 週傍晚。':rumor(s)[1],
 rumor(s)[0],
 ...(w<=5&&s.bridgeUsed?['已使用唯一一筆週轉額度。借款的到期日列在未來承諾。']:[]),
 ...(s.contract?[contractNames[s.contract]+' 已簽，不能無代價取消。']:[])
 ];
}
function decisions(s){
 if(isExtension(s))return seasonDecisions(s,o,lab,money);
 const w=s.week;
 if(w===0)return [
  o('insurance','買一次性的雨季保障','付保費 NT$10,000。有淹水且採正式修理，第 4 週傍晚退 NT$14,000。別把它算成今天的折扣。',10,{prep:'insurance'}),
  o('terms','花時間談訂單驗收條款','支出 NT$7,000，將整批款改成第 4 週傍晚付，但讓掉部分利潤。',7,{prep:'terms'}),
  o('cash','先保留現金','沒有成本，也沒有保障或提前驗收的條款。',0,{prep:'cash'})
 ];
 if(w===1)return [
  o('big','簽整批大單','墊 NT$44,000。'+(s.prep==='terms'?'第 4 週傍晚收 NT$91,000。':'最快第 5 週傍晚收 NT$107,000；若客戶晚付，拖到第 6 週。')+' 雨災可能另扣貨損。',44,{contract:'big',billTrust:1}),
  o('small','拆成兩段交貨','墊 NT$27,000。第 3 週傍晚收 NT$24,000、第 6 週再收 NT$40,000；付租的早上不能先用尾款。',27,{contract:'small'}),
  o('day','不上整批貨，維持固定白班','今天額外入帳 NT$11,000，第 4、6 週傍晚各多 NT$7,000。收入較穩，但放棄大單的利潤。',0,{contract:'day',earn:11})
 ];
 if(w===2)return [
  o('repair','正式修好工作車',s.weather==='wet'?'當天付 NT$22,000，不扣尾款。'+(s.prep==='insurance'?'第 4 週傍晚才收到 NT$14,000 理賠。':'未買保障，沒有理賠。'):'當天付 NT$13,000，不扣尾款。',s.weather==='wet'?22:13,{claim:s.weather==='wet'&&s.prep==='insurance'?14:0}),
  o('borrow','改成協力運送','今天只付 NT$7,000，第 5 週一早另付運費 NT$10,000。已簽整批單時要讓掉 NT$8,000 尾款。',7,{future:lab(10,'協力運送尾款',4),loss:s.contract==='big'?8:0}),
  o('walk','撐到雨停再改路','今天不必付錢。'+(s.contract==='big'?'整批延誤扣掉 NT$27,000 尾款，信任 −1。':'少做一趟臨時班，信任 −1。'),0,{loss:s.contract==='big'?27:0,billTrust:-1})
 ];
 if(w===3)return [
  o('space','鎖住工坊的乾燥位置','先付 NT$15,000，第 6 週傍晚返還 NT$6,000；第 5 週事故分攤已排定，押金不能拿來抵它。',15,{receive:lab(6,'工坊押金返還',5),billTrust:1,space:true}),
  o('assist','和同場攤位分租空間','先付 NT$5,000，第 6 週早上另付 NT$6,000。',5,{future:lab(6,'工坊分租尾款',5),space:true}),
  o('skipspace','不租，先留錢應付下週','現在不付錢。若下週選救貨，要再多花 NT$5,000。')
 ];
 if(w===4){
  const save=(s.space?11:16);
  return [
   o('rescue','花錢保住冷藏貨','今天再付 '+money(save)+'，第 7 週傍晚收 NT$27,000 二次銷售款。',save,{receive:lab(27,'救回貨品的二次銷售款',6),billTrust:1}),
   o('salvage','就地折讓出清','今天只進 NT$6,000，後面沒有較大的銷售款。',0,{earn:6}),
   o('delay','繼續存放等買家','今天付 NT$4,000。若天候放晴第 7 週收 NT$18,000，下雨只能回本 NT$4,000。',4,{receive:lab(s.weather==='wet'?4:18,'延後出售的回收款',6)})
  ];
 }
 if(w===5)return [
  o('wages','照原約付工錢','今天再付 NT$16,000，信任 +2。',16,{billTrust:2}),
  o('splitwage','只談一次延後付款','今天付 NT$7,000，第 8 週一早補 NT$12,000，信任 +1。',7,{future:lab(12,'答應補發的工錢',7),billTrust:1}),
  o('cutwage','改走單人攤位','今天付 NT$2,000 結清臨時改約費；下週只能做不需人手的攤位，信任 −1。',2,{smallStall:true,billTrust:-1})
 ];
 if(w===6)return [
  o('festival','預付大攤位與合作材料','今天付 NT$23,000。第 8 週傍晚收 '+money(s.weather==='wet'?21:61)+'：雨繼續下的場次，報酬可能不夠補成本。第 8 週一早仍要先結算已承諾的工錢。',23,{receive:lab(s.weather==='wet'?21:61,'點燈節攤位款',7),requires:!!s.smallStall?'前一關沒有保留團隊，接不了大攤。':null}),
  o('steadyFestival','做可預訂取貨的小攤','付 NT$8,000，第 8 週傍晚拿確定的 NT$24,000，信任 +1。',8,{receive:lab(24,'取貨預訂款',7),billTrust:1}),
  o('laborFestival','不墊貨，現場按工時領','今天額外入帳 NT$9,000，沒有下週尾款。',0,{earn:9})
 ];
 return [
  o('reserve','保留最後的現金','不再追加承諾，先完成八週結算。'),
  o('help','多留一筆幫街坊復原','花 NT$8,000 支援共同工具，信任 +1。你的現金仍要過線。',8,{billTrust:1}),
  o('repairTools','接一班簡單的收尾工作','今天淨入帳 NT$4,000，不增加信任。',0,{earn:4})
 ];
}
function levers(s){
 if(s.ended||s.actionUsed)return [];
 const opts=[];
 if(!s.bridgeUsed&&s.week<6&&s.trust>=2)opts.push({id:'bridge',name:'啟用唯一一次短借',desc:'現在拿 NT$18,000；兩週後早上還 NT$21,000，連本帶費。信用低於門檻就不能借。'});
 if(s.receipts.some(x=>x.week>=s.week&&x.label==='第二段確定款'))opts.push({id:'factor',name:'把已驗收的第二段款提前收',desc:'原 NT$40,000 改成今天 NT$30,000；後面不再入帳。整批未驗收尾款不能用這個方法。'});
 return opts;
}
function lever(s,id){
 const v=levers(s).find(x=>x.id===id);if(!v)return null;
 const n={...s,actionUsed:true,events:[...s.events,{week:s.week,name:v.name}]};
 if(id==='bridge')return {...n,bridgeUsed:true,cash:s.cash+18,debt:s.debt+21,bills:[...s.bills,{...lab(21,'短借還款（含費用）',s.week+2),owed:true}]};
 return {...n,cash:s.cash+30,receipts:s.receipts.filter(x=>x.label!=='第二段確定款')};
}
function simulate(s,id){
 if(s.ended)return null;const timing=windowOf(s),x=decisions(s).find(y=>y.id===id);
 if(id==='break')return timing.gap>0?{can:true,bankrupt:true,timing}:null;
 if(!x)return null;const after=s.cash-timing.need+timing.income-x.out+(x.earn||0);
 const reason=timing.gap?'早上缺 '+money(timing.gap)+'，未到帳的錢不能用。':x.requires|| (after<0?'傍晚結算後仍差 '+money(-after)+'。':'');
 return {can:!reason,timing,x,cash:after,reason};
}
function commit(s,id){
 const p=simulate(s,id);if(!p?.can)return null;
 if(p.bankrupt)return {...s,ended:'late',lateGap:p.timing.gap,failure:p.timing};
 const {timing,x,cash}=p,w=s.week;
 const n={...s,week:w+1,cash,actionUsed:false,debt:s.debt-sum(s.bills.filter(b=>b.week===w&&b.owed)),trust:s.trust+(x.billTrust||0),
  prep:x.prep||s.prep,contract:x.contract||s.contract,loss:s.loss+(x.loss||0),space:!!(x.space||s.space),smallStall:!!(x.smallStall||s.smallStall),
  bills:s.bills.filter(b=>b.week>w),receipts:s.receipts.filter(b=>b.week>w),
  history:[...s.history,{week:w,begin:s.cash,due:timing.need,income:timing.income,after:cash,name:x.name}]};
 if(x.future)n.bills.push(x.future);if(x.receive)n.receipts.push(x.receive);if(x.claim)n.receipts.push(lab(x.claim,'保險理賠・傍晚才到',3));
 if(x.contract==='big')n.receipts.push(lab(s.prep==='terms'?91:107,'整批尾款（驗收後）',s.prep==='terms'?3:s.client==='late'?5:4));
 if(x.contract==='small')n.receipts.push(lab(24,'第一段交件款',2),lab(40,'第二段確定款',5));
 if(x.contract==='day')n.receipts.push(lab(7,'固定白班加班費',3),lab(7,'固定白班加班費',5));
 if(isExtension(s)){
  n.extension={...s.extension,...x.seasonPatch};
  const c=riskSeason(s);
  if(c.act===3){
   n.lastSeason={season:c.season,level:c.level,name:c.name,endWeek:n.week,delta:n.cash-s.extension.openCash,target:c.target,reserve:c.reserve,
     original:n.extension.shipped==='full',passed:n.cash-s.extension.openCash>=c.target&&n.cash>=c.reserve};
   n.ended='season';
  }
 }
 if(w===lastWeek()){const ch=checklist(n);n.ended=ch.cash&&ch.trust&&ch.debt?'win':'short';}
 return n;
}
function continueContract(s){
 if(!['win','short','season'].includes(s.ended)||s.debt!==0||s.bills.length||s.receipts.length)return null;
 return {...s,ended:null,extension:{openCash:s.cash},actionUsed:false};
}
const api={cfg,params,start,scene,isExtension,riskSeason,continueContract,rumor,windowOf,outline,checklist,decisions,levers,lever,simulate,commit,money};
return api;
})();

export default mod;
