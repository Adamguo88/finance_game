'use strict';

// All durations are game minutes; every recurring bill or rent is booked by the clock.
const estateSites={
 low:{name:'河岸空地',price:22000,houseRent:4400},
 high:{name:'坡地空地',price:30000,houseRent:3200}
};
const estateKinds={
 house:{label:'出租住宅',nextLabel:'翻修住宅',prep:9000,build:9000,duration:1440,rent:4400,hold:0,upgrade:16000,upgradeDuration:2880,upgradeRent:1800,upgradeHold:700,addedValue:18000,upgradeValue:13000,damage:18000,upgradeDamage:6000,marketDays:1},
 office:{label:'商務辦公室',nextLabel:'複合商辦',prep:22500,build:36000,duration:2880,rent:11000,hold:2100,upgrade:35000,upgradeDuration:4320,upgradeRent:5400,upgradeHold:1000,addedValue:65000,upgradeValue:41000,damage:28000,upgradeDamage:10000,marketDays:2},
 tower:{label:'出租公寓大樓',nextLabel:'複合住宅大樓',prep:38000,build:68000,duration:4320,rent:19300,hold:4600,upgrade:60000,upgradeDuration:5760,upgradeRent:8700,upgradeHold:2300,addedValue:125000,upgradeValue:71000,damage:43000,upgradeDamage:17000,marketDays:3},
 development:{label:'建商住宅案',nextLabel:'整棟建案',prep:47000,build:88000,duration:5760,rent:0,hold:5100,upgrade:78000,upgradeDuration:7200,upgradeRent:0,upgradeHold:2600,addedValue:163000,upgradeValue:108000,damage:52000,upgradeDamage:19000,marketDays:3}
};
function corpRentalApi(){return typeof module!=='undefined'&&module.exports?require('./corporate.js'):{corpAction,corpEvent};}
function tenancyApi(){return typeof module!=='undefined'&&module.exports?require('./tenancy.js'):{tenancyAction,tenancyEvent};}
function districtApi(){return typeof module!=='undefined'&&module.exports?require('./district.js'):{districtHold,districtAction,districtEvent};}
const estateMoney=n=>Math.round(n).toLocaleString('zh-TW');
function estateRent(s,target){
 const p=s.lots[target],f=estateSites[target];
 if(!p||!f||p.stage!=='ready')return 0;
 const kind=estateKinds[p.kind]||estateKinds.house;
 return (kind===estateKinds.house?f.houseRent:kind.rent)+(p.level===2?kind.upgradeRent:0);
}
function estateDamage(s,target){
 const p=s.lots[target];
 if(!p||p.stage!=='ready'||target!=='low'||p.damage)return 0;
 const kind=estateKinds[p.kind]||estateKinds.house;
 return kind.damage+(p.level===2?kind.upgradeDamage:0);
}
function estateInfo(s,target){
 const p=s.lots[target],f=estateSites[target];
 if(!p||!f)return null;
 const kind=p.kind||'house',c=estateKinds[kind],ready=p.stage==='ready';
 const level=p.level??(ready?1:0),label=level===2?c.nextLabel:c.label;
 const fullValue=f.price+(ready?c.addedValue+(level===2?c.upgradeValue:0):0)-5000;
 const held=p.stage==='prep'||p.stage==='build'||ready;
 const hold=held?c.hold+(level===2?c.upgradeHold:0)+districtApi().districtHold(p):0;
 return {kind,stage:p.stage,level,label,tenant:!!p.tenant,damage:p.damage,hold,lotPrice:f.price,
   saleValue:['empty','transferred'].includes(p.stage)?0:Math.max(0,fullValue-p.damage),rent:estateRent(s,target),
   listing:p.listing||null,upgrade:p.upgrade||null,completionAt:p.upgrade?.at??p.completionAt??null,
   nextCost:p.stage==='land'?c.prep:p.stage==='prep'?c.build:0,
   cancelRefund:p.stage==='prep'?Math.floor(c.prep*.4):0,
   canUpgrade:ready&&level<2&&!p.damage&&!p.listing&&!p.tenant&&!p.upgrade,upgradeCost:c.upgrade};
}
function estateQueue(s,target,k,at,h){
 const p=s.lots[target];
 const token=p.revision??0,id=k+':'+target+':'+token+':'+at;
 h.event(s,id,at,k,{target,token});return id;
}
function estateAction(s,key,arg,h){
 if(typeof key!=='string'||!key.startsWith('district')&&!['lot','build','rent','sell','upgrade','stopRent','cancelPrep','tenantCare','tenantExtend','tenantRenew','tenantAuto','tenantDeal','corpSign','corpFit','corpCancel'].includes(key))return null;
 const target=(typeof arg==='object'&&arg!==null)?arg.target:arg;
 if(!Object.hasOwn(estateSites,target))return '找不到地塊。';
 const p=s.lots[target],f=estateSites[target],info=estateInfo(s,target);
 const cfg=estateKinds[info.kind];
 if(key.startsWith('district'))return districtApi().districtAction(s,key,target,h,info);
 if(p.district&&['works','paused','active'].includes(p.district.phase)&&['sell','corpSign'].includes(key))return '新區正在施工、待複驗或分租中；先完成並結束新區才能改整棟用途。';
 const corp=corpRentalApi().corpAction(s,key,arg,h,info);
 if(corp!==null)return corp;
 if(key==='lot'){
   if(p.stage!=='empty')return '已買下此地。';
   if(!h.spend(s,f.price))return '購地金額不夠。';
   Object.assign(p,{stage:'land',revision:(p.revision??0)+1});
   h.say(s,'買下'+f.name+'，在地圖上可以看到。','good');return '';
 }
 if(p.listing)return '物件已掛牌，等待交割；期間不能再施工、出租或重售。';
 if(key==='cancelPrep'){
   if(p.stage!=='prep')return '只有付了首期、尚未開工的計畫才能取消。';
   const refund=info.cancelRefund,revision=p.revision??0;
   s.cash+=refund;
   s.estateRefunds=(s.estateRefunds||0)+refund;
   s.agenda=s.agenda.filter(e=>!(e.k==='estateHold'&&e.target===target&&e.token===revision));
   s.lots[target]={stage:'land',damage:0,tenant:false,policy:null,revision:revision+1};
   h.say(s,'已取消'+cfg.label+'，退回首期款 '+estateMoney(refund)+'。土地仍歸你，往後不再扣此建案持有費；已欠費用照算。','bill');
   return '';
 }
 if(key==='build'){
   if(p.stage!=='land'&&p.stage!=='prep')return '先買地；施工不能重複發起。';
   const kindId=arg?.kind??p.kind??'house';
   if(!Object.hasOwn(estateKinds,kindId))return '找不到這種建築。';
   if(p.stage==='prep'&&kindId!==p.kind)return '第一期已確定建案，第二期不能更換用途。';
   const first=p.stage==='land',k=estateKinds[kindId],cost=first?k.prep:k.build;
   if(!h.dutyAllowed(s,60)||!h.spend(s,cost))return '這階段需要 '+estateMoney(cost)+' 與一小時。';
   const start=s.t;h.advance(s,start+60);h.duty(s,start,s.t);
   if(first){
     Object.assign(p,{stage:'prep',kind:kindId,level:0});
     if(k.hold>0)estateQueue(s,target,'estateHold',s.t+h.WEEK,h);
     h.say(s,k.label+'首期完成。準備好可再付第二期。','good');
   }else{
     Object.assign(p,{stage:'build',completionAt:s.t+k.duration});
     estateQueue(s,target,'build',p.completionAt,h);
     h.say(s,k.label+'已開工，'+(k.duration/h.DAY)+' 天後完工。等待期間可做其他事。','good');
   }
   return '';
 }
 if(!s.week){
   const result=tenancyApi().tenancyAction(s,key,arg,h,info);
   if(result!=null)return result;
 }
 if(key==='rent'){
   if(p.stage!=='ready'||p.tenant||p.damage||p.upgrade)return '須等完工修繕，且沒有租客或施工。';
   if(!info.rent)return '這是整棟出售的建案，不接分戶租客。';
   p.tenant=true;p.rentAt=s.t+h.WEEK;
   estateQueue(s,target,'tenant',p.rentAt,h);
   h.say(s,'租客入住：第一次租金將在一週後進帳。','good');return '';
 }
 if(key==='stopRent'){
   if(!p.tenant)return '目前沒有租客。';
   p.tenant=false;p.rentAt=null;s.agenda=s.agenda.filter(e=>!(e.k==='tenant'&&e.target===target));
   h.say(s,'停止出租，未到期租金不再入帳。','bill');return '';
 }
 if(key==='upgrade'){
   if(!info.canUpgrade)return '僅能升級未出租、未掛牌且無待修的一級完工物件。';
   if(!h.dutyAllowed(s,120)||!h.spend(s,cfg.upgrade))return '升級需要 '+estateMoney(cfg.upgrade)+' 與兩小時。';
   const start=s.t;h.advance(s,start+120);h.duty(s,start,s.t);
   p.upgrade={at:s.t+cfg.upgradeDuration};
   estateQueue(s,target,'build',p.upgrade.at,h);
   h.say(s,'開始升級為'+cfg.nextLabel+'，施工會在背景繼續。','good');return '';
 }
 if(key==='sell'){
   if(!['land','ready'].includes(p.stage)||p.tenant||p.upgrade)return '只可出售空地或未出租且不在施工的完工物件。';
   const days=p.stage==='land'?1:cfg.marketDays;
   p.listing={at:s.t+days*h.DAY,price:info.saleValue,damage:p.damage};
   estateQueue(s,target,'estateSale',p.listing.at,h);
   h.say(s,'已掛牌，預計 '+days+' 天後交割，成交前不會收到錢。現有損傷及掛牌後新增損傷從售價扣除。','news');return '';
 }
}
function estateEvent(s,e,h){
 if(e.k.startsWith('district-'))return districtApi().districtEvent(s,e,h);
 if(e.k.startsWith('corp-')&&corpRentalApi().corpEvent(s,e,h))return true;
 if(!['build','tenant','tenant-care','estateSale','estateHold'].includes(e.k))return false;
 const p=s.lots[e.target],f=estateSites[e.target];
 if(!p||!f||(p.revision??0)!==e.token)return true;
 const info=estateInfo(s,e.target);
 if(tenancyApi().tenancyEvent(s,e,h,info))return true;
 if(e.k==='build'){
   if(p.upgrade?.at===e.at){
     p.upgrade=null;p.level=2;s.builds++;
     if(estateInfo(s,e.target).hold>0&&!s.agenda.some(z=>z.k==='estateHold'&&z.target===e.target))estateQueue(s,e.target,'estateHold',e.at+h.WEEK,h);
     h.say(s,f.name+'的'+estateKinds[info.kind].nextLabel+'升級完工。','good');
   }else if(p.stage==='build'&&p.completionAt===e.at){
     p.stage='ready';p.level=1;p.completionAt=null;s.builds++;
     h.say(s,f.name+'的'+info.label+'完工了。'+(info.kind==='development'?'到工地掛牌，整棟賣出。':'可以找租客或掛牌出售。'),'good');
   }
 }
 if(e.k==='tenant'&&p.tenant&&p.rentAt===e.at){
   if(p.damage)h.say(s,f.name+'屋況未修好，本期租金沒有進帳。','bad');
   else if(info.rent>0){h.income(s,info.rent);h.say(s,'收到 '+f.name+'租金 '+estateMoney(info.rent)+'。','good');}
   p.rentAt=e.at+h.WEEK;estateQueue(s,e.target,'tenant',p.rentAt,h);
 }
 if(e.k==='estateHold'&&info.hold>0){
   const paid=h.settle(s,info.hold);
   h.say(s,f.name+'每週持有費 '+estateMoney(info.hold)+'｜實付 '+estateMoney(paid)+(paid<info.hold?'，差額轉未付':'')+'。',paid<info.hold?'bad':'bill');
   estateQueue(s,e.target,'estateHold',e.at+h.WEEK,h);
 }
 if(e.k==='estateSale'&&p.listing?.at===e.at){
   const value=Math.max(0,p.listing.price-Math.max(0,p.damage-p.listing.damage));
   h.income(s,value);
   s.agenda=s.agenda.filter(z=>!(z.target===e.target&&z.token===e.token&&['build','tenant','tenant-care','estateSale','estateHold','district-fit','district-rent'].includes(z.k)));
   s.lots[e.target]=p.listing.withTenant
    ?{stage:'transferred',kind:p.kind,level:p.level,damage:0,tenant:false,policy:null,revision:p.revision}
    :{stage:'empty',damage:0,tenant:false,policy:null,revision:p.revision};
   h.say(s,(p.listing.withTenant?'帶租約整棟交割，':'已交割，')+'實收 '+estateMoney(value)+'。'+(p.listing.withTenant?'租客由買方接手。':'')+'本地塊不再產生租金或持有費；舊事故與理賠紀錄保留。','good');
 }
 return true;
}
if(typeof module!=='undefined')module.exports={estateKinds,estateInfo,estateRent,estateDamage,estateAction,estateEvent};
