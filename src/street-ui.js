'use strict';

let streetDesk=false;
const streetH=()=>({DAY,WEEK});
const streetOpt=(title,hint,key,data={},enabled=true,style='')=>option(title,hint,key,{site:'hall',...data},enabled,style);
const streetEntry=()=>option('看戲院街施工案','兩週合作，可參加、可維持原營運。不付錢。','stOpen',null,true,'primary');
const streetBookkeeping=x=>Object.values(x.ar).sort((a,b)=>a.at-b.at);
function streetPanel(a){
 const x=s.street,back=option('回公所大廳','','stBack');
 const intro=workShopCard(a,'戲院街要封一半的路',[
  '老戲院的林家豪：「公告寫兩週，何姨怕晚市少一半。我能出一些指示牌和場地費，但得有人真的開門，或給附近攤商一個暫用的地方。」',
  '何秀蓮：「你有空間就談場地；想做生意也可以合攤。我先墊宣傳、帶熟客過去，成交後按約分。你不簽，我們不動你原來的生意。」',
  '封的是老戲院門口。玩家照常走地圖，引流也仍從你的河岸攤販售。'
 ]);
 intro.id='street-brief';
 if(!x){workshopJobActions(intro,[streetOpt('免費拿施工圖與日期','安排第一週與第二週。沒有簽約、沒有費用。','stRead',{},streetEligible(s,streetH()),'primary')]);return [back];}
 const p=streetPhase(s),pay=streetBookkeeping(x);
 const copy={intro:'施工開始前才能簽；還沒營業。',first:'正在跑第一週，成績用實做的份數或可用場地。',second:'第二週，不會自動承諾後續費用。',closed:'兩週結束，原營運照常。',out:'本輪退出、不參加或場地失約，原營運繼續。'};
 const card=workShopCard(a,'施工日期與合作帳',[
  '開工 '+moment(x.start)+'｜首週結算 '+moment(x.mid)+'｜結束 '+moment(x.end)+'。',
  copy[p]+(x.switchSite?' 這週改用 '+nameOf(x.switchSite)+'。':x.way?' 目前：'+STREET_OFFERS[x.way].name+(x.way==='space'?'／'+nameOf(x.site):'／'+modes[x.meal].name)+'。':''),
  '以下不用把餐點收入算第二次。已付專案費 '+money(x.spent)+'｜已收專案款 '+money(x.paid)+'｜已核定還未收 '+money(pay.reduce((n,x)=>n+x.amount,0))+'。',
  ...(pay.map(o=>'實際撥款日 '+moment(o.at)+'，'+money(o.amount)+' 尚未入袋。'))
 ]);
 card.id='street-project';
 if(p==='intro'&&!x.way){
  for(const k of ['own','shared']){
   const w=STREET_OFFERS[k],t=workShopCard(a,w.name,[
    '先付 '+money(w.fee)+'。指定午餐或晚餐，第一週至少兩班（各售 ≥4 份）、合計 '+w.required+' 份；其餘餐期照常。',
    k==='own'?'指示牌每一輪最多多 2 位來客，不一定成交。你保留全額營收。':'一起找熟客，每一輪最多多 3 位來客；每份售價的 20% 給何姨。水電、庫存還是自己處理。'
   ]);
   t.dataset.streetDeal=k;
   workshopJobActions(t,['noon','dinner'].map(m=>streetOpt('簽'+modes[m].name+'｜'+money(w.fee),'現付，不自動開門或採買。','stSign',{way:k,meal:m},s.shop.leased&&!s.shop.damage&&s.cash>=w.fee&&!s.open)));
  }
  const space=workShopCard(a,'提供空間，不必開攤',[
   '須有空置的住宅或辦公室；先付 '+money(STREET_OFFERS.space.fee)+' 整備。十四天不得另租、掛售或改建。',
   '首週交付，次週點交；每次需本人 45 分鐘。到截止仍完好才核定 9,200／13,800，各兩天後才收。'
  ]);
  space.dataset.streetDeal='space';
    for(const k of ['low','high'])if(streetSpace(s,k))space.append(E('small',{textContent:nameOf(k)+'原始出租參考 '+money(estateInfo(s,k).rent)+'／週，借用期間不能同時收租。'}));
  workshopJobActions(space,['low','high'].map(k=>streetOpt((k==='low'?'河岸':'坡地')+'提供空間','若沒有空置屋或場地有損傷，不能簽。','stSign',{way:'space',target:k},streetSpace(s,k)&&s.cash>=STREET_OFFERS.space.fee&&!s.open)));
  workshopJobActions(card,[streetOpt('照原址做，不參加','不扣費；本局不重啟這一輪。','stDecline'),option('到開工時間','只推進時鐘。暴雨仍會先停。','wait',x.start)]);
 }else if(x.way==='space'&&['intro','first','second'].includes(p)){
  const b=workShopCard(a,'場地交付與點交',[
   '第一週：'+(x.check[0]?'已現勘；等期末屋況。':'尚未交付。')+'　第二週：'+(x.check[1]?'已點交。':'尚未點交。'),
   '淹水不能假裝場地可用；先修再交，或退出。原有理賠是另一件事。'
  ]);
  workshopJobActions(b,[shortcutTask('到 '+nameOf(x.site),x.site)]);
 }else if(['own','shared'].includes(x.way)){
  const rows=x.stats.map((q,i)=>'第 '+(i+1)+' 週｜已完成 '+q.turns+' 班，售 '+q.units+' 份；原價合計 '+money(q.gross)+'，抽成 '+money(q.fee)+'，實收 '+money(q.net)+'。已售貨成本 '+money(q.cogs)+'。');
  const b=workShopCard(a,'何秀蓮的兩週出貨簿',rows);b.id='street-sales';
  if(p==='second'&&x.firstOK&&!x.second){
   b.append(E('small',{textContent:'林家豪：原店還沒能開，客人知道要去哪了。可以再安排一週，也可以先把錢放口袋。'}));
   workshopJobActions(b,[streetOpt('繼續第二週｜2,400','再完成一班且至少售 6 份才核定 '+money(STREET_OFFERS[x.way].grant)+'；兩週結束後等兩天。','stBacker',{},s.shop.leased&&!s.shop.damage&&s.cash>=STREET_CONFIRM_FEE,'primary')]);
  }
  if(p==='second'&&x.firstOK&&!x.second){
   const swap=workShopCard(a,'改提供空間，少一輪顧攤',[
    '林家豪：「第二週不用再做餐點，有空房就借給旁邊攤商放料。我們先現勘，再看期末屋況。」',
    '整理現付 '+money(STREET_SWITCH_FEE)+'。完成末週點交且到期完好，核定 '+money(STREET_SWITCH_PAY)+'，兩天後實收。原攤仍可正常營業，不再有路標客流或抽成。'
   ]);
   swap.id='street-switch';
   workshopJobActions(swap,['low','high'].map(k=>streetOpt('改用'+(k==='low'?'河岸':'坡地')+'空間','先付整理費；借用期間不得另租或出售。','stSwitch',{target:k},streetSpace(s,k)&&s.cash>=STREET_SWITCH_FEE,'primary')));
  }
  if(x.switchSite&&p==='second')workshopJobActions(b,[shortcutTask('到 '+nameOf(x.switchSite),x.switchSite)]);
  if(p==='first'||p==='second'&&x.second===true){
   const food=PLAN_FOOD[x.meal];workshopJobActions(b,[shortcutTask('去我的攤位','shop'),shortcutTask('到市場備'+modes[x.meal].name,'market',{market:food.market})]);
  }
 }
 const next=streetClock();
 if(next.length)workshopJobActions(card,next);
 if(['intro','first','second'].includes(p)&&x.way)workshopJobActions(card,[streetOpt('退出合作','已付費用不退，已核定款照日期入帳。','stExit',{},!s.open?.street,'destructive')]);
 return [back];
}
function streetClock(){
 const x=s.street,p=streetPhase(s);if(!x)return [];
 const events={intro:[x.start,'到戲院街開工'],first:[x.mid,'到戲院街首週結算'],second:[x.end,'到戲院街兩週結束']};
 const line=events[p],o=streetBookkeeping(x)[0];
 return [...(line?[option(line[1],moment(line[0])+'；途中原有帳單和天氣照常。','wait',line[0])]:[]),
  ...(o?[option('等到街區款實際入帳',moment(o.at)+'；未到不能花。','wait',o.at)]:[])];
}
function streetAtProperty(a,k){
 if(!streetLock(s,k))return [];
 const x=s.street,p=streetPhase(s),index=p==='first'?0:p==='second'?1:-1;
 const title=index===0?'臨時場地交付':index===1?'臨時場地點交':'已保留空間';
 const card=workShopCard(a,title,['戲院街暫用。暫停出租、出售、改建；修繕和理賠仍照常。',index<0?'等到 '+moment(x.start)+' 後可由本人到場。':x.check[index]?'已完成。結算時屋況仍須可用。':'由本人花 45 分鐘，必須在 '+moment(index===0?x.mid:x.end)+' 前完成。']);
 card.id='street-property';
 if(index>=0&&!x.check[index]&&(index===0||x.firstOK))workshopJobActions(card,[option(title+'｜45 分鐘','不即時領款；截止後才核對屋況。','stCheck',{site:k},streetSpace(s,k)&&dutyAllowed(s,STREET_CHECK)&&s.t+STREET_CHECK<(index===0?x.mid:x.end),'primary')]);
 return [shortcutTask('去公所看戲院街','hall',{arrival:'street'})];
}
function streetAtStall(a){
 const x=s.street,p=streetPhase(s);
 if(!x||x.site!=='shop'||p!=='first'&&!(p==='second'&&x.second===true))return;
 const w=STREET_OFFERS[x.way],q=x.stats[Number(p==='second')];
 const box=workShopCard(a,'戲院街｜'+modes[x.meal].name+'有路標',['從這個原攤開指定餐期才計。當週已完成 '+q.turns+' 班、售出 '+q.units+' 份。',w.share?'按每份扣 20% 分成；帳本與現金只認你實收。':'照原價入帳，不保證全售。']);
 workshopJobActions(box,[shortcutTask('去公所看戲院街','hall',{arrival:'street'})]);
}
function streetSkipping(until,pause){
 const x=s.street,phase=streetPhase(s);
 if(!x?.way||!['first','second'].includes(phase))return '';
 const i=Number(phase==='second'),at=i?x.end:x.mid;
 if(at>until||at>pause)return '';
 if(streetLeaseSite(s)&&!x.check[i])return '快轉會錯過'+(i?'第二週點交':'第一週交付')+'，該筆不會核定。仍要繼續？';
 const q=x.stats[i],w=STREET_OFFERS[x.way];
 if(!streetLeaseSite(s)&&(!i&&(q.turns<2||q.units<w.required)||i&&x.second&&(q.turns<1||q.units<6)))
  return '快轉將以現有 '+q.turns+' 班、'+q.units+' 份結算戲院街，達不到條件、已付費用不退。仍要繼續？';
 return '';
}
