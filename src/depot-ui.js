'use strict';

let depotDesk=false;
const depotUiH=()=>({DAY,WEEK,dutyAllowed});
const depotOpt=(title,hint,key,params={},ok=true,style='')=>option(title,hint,key,{site:'garage',...params},ok,style);
const depotIn=s=>depotEligible(s,depotUiH());
const depotEntry=()=>option('看備件採購與庫存','可以市場合單、公寓改倉，或繼續現買。','dpOpen');
function depotOrderView(a,o){
 const open=s.t>=o.at,late=s.t+o.pick>=o.keep,site=o.site,bad=o.mode==='bulk'&&s.lots[site].damage;
 const card=workShopCard(a,open?'備件已到站，尚未點收':'已付款，備件在途',[
  '訂了 '+o.n+' 箱，實付 '+money(o.cost)+'。到 '+nameOf(site)+' 點收需 '+o.pick+' 分鐘，完成必須早於 '+moment(o.keep)+'。',
  open?bad?'倉屋受損，先修再點收。':'貨到了，但還不能在工坊用。':'預計 '+moment(o.at)+' 抵達；不能提早點收。'
 ]);card.id='depot-pending';
 if(active===site){
  workshopJobActions(card,[option('親自點收｜'+o.pick+' 分鐘',late?'快到截止，來不及點收。':'到貨、屋況正常且本人有空才算入庫。','dpPickup',{site,id:o.id},open&&!late&&!bad&&dutyAllowed(s,o.pick),'primary')]);
 }else{
  workshopJobActions(card,[shortcutTask('到 '+nameOf(site)+' 點收備件',site)]);
 }
 if(active==='garage')workshopJobActions(card,[depotOpt('取消這筆預購','退 '+money(o.cost-o.fee)+'，物流保留費 '+money(o.fee)+' 不退。','dpCancel',{id:o.id})]);
}
function depotPane(a){
 const w=s.depot,h=depotUiH(),items=depotStock(s),back=option('回工坊','','dpBack');
 const top=workShopCard(a,'備件採購簿',[
  '黃志偉：「散買貴，但趕得上。買三箱價錢低，有周轉和地方放才合理，不要把下一張還沒接到的單當現金。」',
  '每箱可以替一案的標準材料。遇不同規格仍須補付規格料，工費不含。已付未領、到期或受損都不能拿去工坊開工。'
 ]);top.id='depot-book';
 if(w?.pending)depotOrderView(a,w.pending);
 const c=workShopCard(a,'備件庫存與已付現金',[
  '現存 '+items.reduce((a,b)=>a+b.n,0)+' 箱｜已用 '+(w?.used??0)+' 箱｜到期 '+(w?.expired??0)+' 箱｜雨損 '+(w?.rain??0)+' 箱。',
  '現付料款扣退款後 '+money(w?.bought??0)+'｜已付整建 '+money(w?.setup??0)+'｜已付維護 '+money(w?.hold??0)+'。另有未付倉費 '+money(w?.unpaid??0)+'。',
  ...(items.map(o=>(o.mode==='bulk'?'屋內整批':'已領單箱')+' × '+o.n+'；每箱已付 '+money(o.unit)+'，'+moment(o.until)+' 到期。')),
  ...(w?.salvage?['已排清倉 '+money(w.salvage.total)+'，'+moment(w.salvage.at)+' 才收。']:[])
 ]);c.id='depot-ledger';
 const own=workShopCard(a,'有空屋，才有備件倉',[
  w?.state==='building'?'施工到 '+moment(w.at)+'。':w?.state==='open'?'已使用 '+nameOf(w.where)+(s.lots[w.where].damage?'（目前受損）':'')+'，每週維護 '+money(DEPOT_HOLD)+'，沒單仍要付。':w?.state==='closed'?'已停用，這局回到單箱合單或現買。':'能從空置住宅或辦公室轉用途，整建 '+money(DEPOT_SETUP)+'、需兩天、每週 '+money(DEPOT_HOLD)+'。期間不可同時租出／賣屋。',
  '買三箱要準備 '+money(DEPOT_ORDERS.bulk.unit*DEPOT_ORDERS.bulk.n)+'，點收後 18 天內用掉。河岸有雨損風險，保單只依原建物，不補箱子。',
  '把整建、三箱和第一週維護合計，需要 '+money(DEPOT_SETUP+DEPOT_ORDERS.bulk.unit*DEPOT_ORDERS.bulk.n+DEPOT_HOLD)+'。也先算原屋能否出租。',
  '現買標準料約 19,000–26,000／案；一週用不到一箱時，別只看 12,800 的進價。'
 ]);
 own.id='depot-property';
 if(!w||w.state==='none'){
  for(const k of ['low','high'])if(depotSpace(s,k))own.append(E('small',{textContent:nameOf(k)+'原出租參考 '+money(estateInfo(s,k).rent)+'／週。'}));
  workshopJobActions(own,['low','high'].map(k=>depotOpt('用'+(k==='low'?'河岸':'坡地')+'空屋整建｜'+money(DEPOT_SETUP),
   '不動租客；須空屋。決定後立即支付。','dpBuild',{k},depotSpace(s,k)&&s.cash>=DEPOT_SETUP&&s.due===0)));
 }else if(depotActive(s)){
  workshopJobActions(own,[shortcutTask('到 '+nameOf(w.where)+' 看備件倉',w.where),
   depotOpt('停用備件倉','未點收整批須先取消或處理。停止維護，現存整批每箱折價 '+money(DEPOT_SALVAGE)+'，明天才收。','dpClose',{},w.pending?.mode!=='bulk','destructive')]);
 }
 const buy=workShopCard(a,'兩種先付後用',[
  '單箱隔天到市場，不用另外養一棟房，但到貨兩天內仍要去點收。',
  '三箱兩天運抵，有倉才送；可能可以少付料款，也可能卡住下一案的現金。'
 ]);
 buy.id='depot-orders';
 for(const mode of ['small','bulk']){
  const x=depotQuote(s,mode,h);
  if(!x)continue;
  const row=workShopCard(buy,x.name,[
   '實付 '+money(x.cost)+'｜每箱 '+money(x.unit)+'｜點收後 '+x.life+' 天有效。',
   x.why||'抵達 '+moment(x.at)+'；未在 '+moment(x.keep)+' 前點收，要扣 '+money(x.fee)+' 再退款。'
  ]);
  row.dataset.depotOrder=mode;
  workshopJobActions(row,[depotOpt('預付 '+money(x.cost),'先付款，不會把料直接放進工坊。','dpOrder',{mode},!x.why,'primary')]);
 }
 workshopJobActions(c,depotClock());return [back];
}
function depotClock(){
 const w=s.depot;if(!w)return [];
 const o=w.pending,t=w.at,clear=w.salvage;
 return [...(w.state==='building'&&t>s.t?[option('到備件倉完工',moment(t)+'；原帳單照常。','wait',t)]:[]),
  ...(o&&o.at>s.t?[option('到備件抵達',moment(o.at)+'；只到站，並不自動點收。','wait',o.at)]:[]),
  ...(o&&o.at<=s.t&&o.keep>s.t?[option('到備件點收截止','未點收會扣物流保留費。','wait',o.keep)]:[]),
  ...(clear&&clear.at>s.t?[option('等備件清倉款',moment(clear.at)+'；尚不可用。','wait',clear.at)]:[])];
}
function depotRoom(a,k){
 const w=s.depot,b=workShopCard(a,'這間屋是備件倉',[
  '工坊運輸、進貨與屋況共用同一間房。倉未停用前不能出租、轉手或改建。',
  s.lots[k].damage?'待修；在途貨不會算進庫存，已受損的備件不由原保單理賠。':w.state==='building'?'還在施工。完工才能整批送貨。':'房屋目前可點收；就算這週沒單，原維護仍到期。'
 ]);b.id='depot-site';
 if(w.pending?.site===k)depotOrderView(a,w.pending);
 const opts=[shortcutTask('去工坊看備件簿','garage',{arrival:'depot'})];
 if(s.lots[k].damage)opts.unshift(recLock(s,k)?shortcutTask('去公所排修繕','hall',{arrival:'recovery'}):option('修理｜'+money(s.lots[k].damage),'修好才能在這裡領用或點收。','repair',k,s.cash>=s.lots[k].damage,'primary'));
 return opts;
}
