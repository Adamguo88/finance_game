'use strict';
const coopH=()=>({DAY,WEEK,qty,dutyAllowed});
function coopBook(a){
 const x=s.coop,h=coopH();
 if(!coopOffer(s,h)&&!x)return;
 const offered=coopOffer(s,h);
 const p=workShopCard(a,'下一步合作｜市場或社區',[
  '完成三週試營後，不一定要接一樣的三位客戶。方淑芬這輪只替你留一個點交時段。也可以保持原本生意，不必花錢。',
  '市場會開早餐取貨，社區會改下輪的工坊時程。兩邊不會同時發新資格；重新選要過 28 天並完成另一輪試營。',
  ...(x?.branch?['現有：'+COOP_DEALS[x.branch].label+'。']:[]),
  ...(x?.pending?['已約 '+COOP_DEALS[x.pending.branch].label+'｜'+moment(x.pending.open)+' 起，'+moment(x.pending.cut)+' 前須完成。']:[])
 ]);p.id='coop-book';p.dataset.branch=x?.branch??'';p.dataset.pending=x?.pending?.branch??'';
 if(x?.pending)workshopJobActions(p,[shortcutTask('去合作點交',COOP_DEALS[x.pending.branch].site,{arrival:'coop'})]);
 if(!offered)return;
 workshopJobActions(p,Object.entries(COOP_DEALS).filter(([k])=>k!==x?.branch).map(([k,d])=>
  option('預約 '+d.label,
   d.dialog+' 先付 '+money(COOP_FEE)+' 不退、明天到場補 '+money(d.tail)+'。'+(k==='market'&&(!s.shop.leased||s.shop.damage)?' 先備妥能開的攤位。':''),
   'coopChoose',{branch:k,site:'garage'},!s.due&&s.cash>=COOP_FEE&&(k!=='market'||s.shop.leased&&!s.shop.damage))
 ));
}
function coopAt(a,k){
 const p=coopPending(s);
 if(!p||COOP_DEALS[p.branch].site!==k||s.week)return [];
 const d=COOP_DEALS[p.branch];
 const c=workShopCard(a,'合作點交｜'+d.label,[d.dialog,'要親自留 30 分鐘。'+moment(p.open)+' 到 '+moment(p.cut)+'，完成才生效。','已付登記費 '+money(COOP_FEE)+'，現在還不算合作成功。']); c.id='coop-handshake';
 const ok=s.t>=p.open&&s.t+30<=p.cut&&dutyAllowed(s,30)&&s.cash>=d.tail&&!s.due&&(p.branch!=='market'||s.shop.leased&&!s.shop.damage);
 return s.t<p.open?[option('等合作點交開放',moment(p.open)+'；照常處理其他帳款。','wait',p.open)]:
  [option('簽合作並付尾款｜'+money(d.tail),ok?'點交後才使用新的生意選項。':'檢查時段、現金、休息與應付帳。','coopClose',{site:k,round:p.round},ok,'primary')];
}
function coopBreakfast(a){
 if(s.week||s.coop?.branch!=='market')return [];
 const why=coopBuyWhy(s,coopH());
 const box=workShopCard(a,'合作早餐｜不賣給散客',[
  '美珠的通勤取餐限定。早上 05:00–06:00 可開始點收一次，共 12 份，進貨 15 分鐘。',
  '先取貨再開早餐，再等 06:30–08:00 時段，每半小時最多 4 份。不用另接單；自己和員工都能顧。暴雨沒人來，當天 10:00 未售全部報廢。'
 ]);box.id='coop-breakfast';
 return [option('取 12 份通勤飯糰｜'+money(COOP_BOX*COOP_UNIT),(why?why+' ':'')+'一份 '+money(COOP_PRICE)+'，賣滿原價 '+money(COOP_BOX*COOP_PRICE)+'。開四班賣滿，未扣租與分成的毛利才超過簽約費。','coopStock',{site:'market'},!why,'primary'),...(s.t%DAY>360||s.coop.stockDay===Math.floor(s.t/DAY)*DAY?[toward(300,'等下次合作進貨')]:[]),shortcutTask('回我的攤位','shop')];
}
