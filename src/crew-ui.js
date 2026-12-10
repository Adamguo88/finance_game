'use strict';

let crewDeskOpen=false;
const crewH=()=>({DAY,WEEK,modes});
const crewIn=(s,k)=>crewActive(s)||crewCanSign(s)||(k==='shop'&&s.crew);
const crewEntry=()=>option('排班簿｜張雅雯','安排代班與工坊協作，先看時間與費用。','crewOpen');
function crewTotals(a,c,title){
 const stats=workShopCard(a,title,[
  '代班 '+c.started+' 班（未開 '+c.missed+'）｜工坊 '+c.bench+' 批。',
  '已付保留與工費 '+money(c.fees)+'｜代班完成已售 '+c.sold+' 份，實收 '+money(c.sales)+'，已售成本 '+money(c.cogs)+'。',
  '未扣攤租、報廢或工坊原料。工坊完工還需要你親自驗收，客戶帳期不變。'
 ]);
 stats.id='crew-totals';return stats;
}
function crewStockMargin(s,x){
 return crewUsable(s,x).reduce((n,b)=>{
  const price=b.q==='ready'?MEALS[b.id].price:b.q==='premium'?premiumPrice(x.m):modes[x.m].price;
  return n+b.n*(price-batchValue(b));
 },0);
}
function crewPanel(a,site){
 const c=crewActive(s),prior=s.crew,soon=crewRows(s)[0],back=option(site==='garage'?'回工坊':'回攤位','','crewBack');
 const intro=workShopCard(a,'張雅雯的排班簿',c?[
  '合作到 '+moment(c.end)+'。保留費 '+money(CREW_BASE)+' 已付，沒有自動續約。',
  c.busy?'目前在做：'+c.busy.label+'，預計 '+moment(c.busy.end)+' 完成。':c.recoverUntil>s.t?'現在是轉場休息，至 '+moment(c.recoverUntil)+'。':'目前有空；排別的工作同一時間需留 60 分鐘轉場休息。',
  ...(soon?['下一班：'+soon.label+'，'+moment(soon.start)+'。']:[]),
  '本人可以同時工作、休息或處理房務。她替你顧貨與收錢，不幫你採買、代收貨、簽案或驗收。'
 ]:[
  '同一人可以去攤位或工坊，一個時段只能在一處。只在自由探索提供。',
  '先付 '+money(CREW_BASE)+' 保留費，七天終止、不自動續約。那週沒排一班也不退；攤位、工坊各次再付工費。',
  ...(prior?['上期到期，沒有扣新一期。']:[])
 ]);
 intro.id='crew-board';
 if(!c){
  if(prior)crewTotals(a,prior,'上期結算');
  if(crewCanSign(s))workshopJobActions(intro,[option('簽七天協作｜'+money(CREW_BASE),'現在扣保留費；還沒有排任何工作。','crewSign',{site},s.cash>=CREW_BASE,'primary')]);
  return [back];
 }
 crewTotals(a,c,'本期現金與動作');
 if(site==='garage'){
  const list=crewRows(s);
  const box=workShopCard(a,'攤與工坊共用人手',[
   ...list.map(x=>x.label+'｜'+moment(x.start)+' 到 '+moment(x.end)),
   '工坊合約仍可自己做、借外部工位或請原合作師傅。若要安排雅雯，回第二工位看本案與目前排班。'
  ]);
  workshopJobActions(box,[shortcutTask('去攤位看排班','shop',{arrival:'crew'})]);
  return [back];
 }
 const slots=crewSlots(s,crewH());
 if(!slots.length)return [back];
 const list=workShopCard(a,'排一班，不代選商品或工作',[
  '到班時攤位可用、現金足夠，且開門時至少有一份未過期存貨，才支出班費、沿用實際人流結帳。可以先排班再備料。',
  '排班最多預約 2 班。到班前撤班免班費；保留費不退。'
 ]);
 list.id='crew-slots';
 for(const x of slots){
  const max=crewStockMargin(s,x);
  const row=workShopCard(list,x.label+'｜'+moment(x.start),[
    '到 '+moment(x.end)+' · 到班費 '+money(x.fee)+' · '+(x.qty?x.qty+' 份現有存貨能撐到開門。':'還沒有能撐到開門的存貨。'),
    ...(x.qty?['若現有貨全部售出，毛利最多 '+money(max)+'，'+(max<x.fee?'仍差 '+money(x.fee-max)+' 才打平班費。':'超過班費 '+money(max-x.fee)+'。')+' 還沒扣保留費與攤租。']:[])
  ]);
  row.dataset.crew=x.m;
  const food=PLAN_FOOD[x.m];
  const go=shortcutTask('去市場備'+modes[x.m].name,'market',{market:food.market,ingredient:food.raw});
  workshopJobActions(row,[x.existing?option('撤掉這班','免本班班費，不退保留費。','crewCancel',{site,id:x.id}):option('排這一班',x.reason||'只留時間，不進貨也不先扣班費。','crewBook',{site,id:x.id},!x.reason,'primary'),go]);
 }
 if(s.growth)workshopJobActions(list,[shortcutTask('去第二工位','garage',{arrival:'growth'})]);
 return [back];
}

function crewClock(){
 const c=crewActive(s);if(!c)return [];
 const x=crewRows(s)[0];
 return [...(x?[option('到雅雯'+x.label+'排班時間','按原備貨和場地狀況開門，途中帳單照常。','wait',x.start)]:[]),
  ...(c.busy&&c.busy.end>s.t?[option('等雅雯做完'+c.busy.label,'工坊仍不代驗收，攤位依實際賣出結帳。','wait',c.busy.end)]:[]),
  option('到本期協作結束','不會續約或自動進貨。','wait',c.end)];
}

function crewMarket(a,m,mins){
 const x=crewRows(s).find(x=>x.m===m);
 if(!x)return;
 const late=s.t+mins>=x.start;
 const msg=late?'這筆要 '+mins+' 分鐘，來不及給前面已排的代班。可留給後續餐期；若現在缺貨，到班將跳過。':'已排雅雯代班 '+moment(x.start)+'。新貨須在到班之前進冰櫃。';
 a.append(E('p',{className:late?'state':'marketNote',textContent:msg}));
}
