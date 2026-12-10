'use strict';

function districtPanel(a,target,i){
 const p=s.lots[target],x=districtView(s,target,i,{DAY,WEEK});
 if(!x)return [];
 const d=x.current,f=x.config;
 if(d?.phase==='works'){
  tenantSummary(a,'分區翻修｜原租客仍在原區',[
   f.space+'施工中，預計 '+moment(d.at)+' 交場；工程款 '+money(d.cost)+' 已付。','新區尚無租金。舊約照舊；首筆正常租金折讓 '+money(d.oldCredit)+'（只折一次）。'
  ]);
  return [option('等分區工程完工',moment(d.at)+'；也可以先去工作或顧別的生意。','wait',d.at)];
 }
 if(d?.phase==='paused'){
  tenantSummary(a,'分區翻修｜驗收暫停',['雨損未修好前，新區不收租，也還沒有額外維護支出。已付工程款沒有重扣。']);
  return p.damage?[]:[option('安排新區複驗','30 分鐘確認屋況、兩天後交場，不另付工程費。','districtRecheck',target,dutyAllowed(s,30),'primary')];
 }
 if(d?.phase==='active'){
  tenantSummary(a,'分區已開｜'+f.newUse,[
   '與原租約分開：新區每週 '+money(d.rate)+'，額外維護 '+money(d.hold)+'，滿租週差額 '+money(d.rate-d.hold)+'。',
   '新區累計已收 '+money(d.receipts)+'，下筆預計 '+moment(d.rentAt)+'。積水會停收，但維護照扣。'
  ]);
  return [option('等新區下筆租金','收到才算入帳；天災途中會停。','wait',d.rentAt),option('停止新區分租','不影響原住戶或已收租金，但停止新區後續收付；工程費不退。','districtClose',target)];
 }
 if(d?.phase==='closed'){
  tenantSummary(a,'新區已停止分租',['原租約按原條件繼續。這批試玩不開放重複施工。']);
  return [];
 }
 if(!x.ready||!x.condition)return [];
 if(!x.seen)return [option('和'+f.who+'查新用途','耗時 35 分鐘，不付款。先看空間與租約，'+moment(x.by)+' 前才可談成。','districtSurvey',target,s.t+35<x.by&&dutyAllowed(s,35))];
 const cashAfter=s.cash-x.cost,breakEven=Math.ceil((x.cost+x.rebate)/(x.extra-x.hold));
 tenantSummary(a,'房子不只用來等租金',[
  f.who+'：「現在用的地方不用搬。'+f.space+'可以另開出入口，但施工影響安寧，我願意換一次租金折讓。」',
  '買方則願意整棟接手，原租約照舊。'+moment(x.by)+' 前決定。',
  '基準出售估值 '+money(x.reference)+'；帶租約買方報 '+money(x.sale)+'。不簽也能維持現狀。',
  '分區要在正常收足租金的情況下約 '+breakEven+' 週，才補回工程費和這次折讓；空置、雨損會拖延。'
 ]);
 return [
  option('保留現有租約','不花錢，不增加承諾或更改租客，三期內不再提示這個提案。','districtKeep',target),
  option('帶租約整棟售出｜'+money(x.sale),'三天後才收現，若交割前新增雨損按實際扣；售後不再收租、不再付持有費，本局不能買回。','districtSale',target,true,'primary'),
  option('保留舊租客，分區翻修｜'+money(x.cost),'現在付工程款，付款後現金 '+money(cashAfter)+'。第一次正常舊租金折讓 '+money(x.rebate)+'。'+f.days+' 天完工，一週後才收第二區租金；每週增收 '+money(x.extra)+'、多付維護 '+money(x.hold)+'。','districtSplit',target,cashAfter>=0,'primary')
 ];
}
