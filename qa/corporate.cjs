'use strict';
const A=require('node:assert/strict'),{newState,action,advance,DAY,WEEK}=require('../src/engine.js');
const {estateInfo}=require('../src/estate.js');
const {corpForecast,corpOffer}=require('../src/corporate.js');
const target='high';
const sign=(s,mode)=>action(s,'corpSign',{target,mode});
const fit=(s,by)=>action(s,'corpFit',{target,by});
function fixture(cash=35000){
 const s=newState(),p=s.lots[target];
 Object.assign(p,{stage:'ready',level:2,kind:'tower',revision:1});
 s.cash=cash;
 s.agenda.push({id:'test-hold',at:s.t+WEEK,k:'estateHold',target,token:1});
 return {s,p};
}
{
 const {s,p}=fixture(),at=s.t,i=estateInfo(s,target),quick=corpOffer(s,i,'quick'),premium=corpOffer(s,i,'premium');
 A.equal(corpForecast(s,target,quick,estateInfo).first,null);
 A(corpForecast(s,target,premium,estateInfo).first);
 A.equal(quick.gross,73920);
 A.equal(sign(s,'quick'),'');A.equal(s.cash,32000);
 A(sign(s,'premium'));A(action(s,'sell',target));A(action(s,'rent',target));A(action(s,'stopRent',target));
 advance(s,at+DAY);A.equal(s.cash,56640);
 advance(s,at+21*DAY);A.equal(p.corpLast.received,73920);A.equal(p.corpLast.spent,3000);
 A.equal(s.due,0);A(!p.tenant);A(sign(s,'quick'));
 advance(s,p.vacantUntil);A.equal(sign(s,'quick'),'');
}
{
 const {s,p}=fixture(),t=s.t;
 A(sign(s,'split'));
 A.equal(sign(s,'premium'),'');A.equal(s.cash,7000);
 A.equal(fit(s,'self'),'');A.equal(p.corp.status,'running');
 A.equal(s.cash,7000);advance(s,t+WEEK);A.equal(s.cash,0);A.equal(s.due,7900);
 advance(s,t+21*DAY-1);A.equal(s.cash,0);A.equal(s.due,22800);
 advance(s,t+21*DAY);A.equal(s.cash,110880);A.equal(s.due,37700);
 A.equal(p.corpLast.received,110880);
 advance(s,t+21*DAY);A.equal(s.cash,110880);
}
{
 const {s,p}=fixture(65000);
 s.haul={contract:{id:'supply',status:'receivable'},history:[]};A(sign(s,'split'));
 s.haul={contract:{id:'supply',status:'paid',delayed:true},history:[]};A(sign(s,'split'));
 s.haul={contract:{id:'supply',status:'paid',delayed:false},history:[]};
 const start=s.t;A.equal(sign(s,'split'),'');A.equal(fit(s,'crew'),'');A.equal(s.t,start+15);
 A.equal(s.cash,33000);A.equal(p.corp.status,'fitting');A(fit(s,'crew'));A(action(s,'corpCancel',{target}));
 advance(s,start+360);A.equal(p.corp.status,'running');
 advance(s,start+3*DAY);A.equal(s.cash,48000);
 advance(s,start+21*DAY);A.equal(p.corpLast.received,106080);
}
{
 const {s,p}=fixture(),at=s.t;A.equal(sign(s,'premium'),'');
 advance(s,at+2*DAY-120);A.match(fit(s,'self'),/錯過/);A.equal(s.cash,7000);
 advance(s,at+2*DAY);A(!p.tenant);A.equal(p.corpLast.received,0);
 A(!s.agenda.some(x=>x.k.startsWith('corp-')));A.equal(p.corpLast.spent,28000);
 A(action(s,'corpSign','high'));
}
console.log('PASS corporate: cash-gap forecast, cash only at scheduled receipt, rent/sale exclusivity, missed inspection, prior evidence and staged collection.');
{
 const {s,p}=fixture(250000);
 const at=s.t;
 A.equal(sign(s,'premium'),'');A.equal(fit(s,'self'),'');
 // No payout before the end and fixing late does not erase a missed occupancy week.
 p.damage=6000;
 advance(s,at+WEEK);
 A.equal(p.corp.skipped,36960);A.equal(p.corp.rents[0].amount,73920);
 p.damage=0;
 advance(s,at+3*WEEK);
 A.equal(p.corpLast.received,73920);A.equal(p.corpLast.skipped,36960);
}
{
 const {s,p}=fixture(36000);
 const at=s.t;
 s.haul={contract:{id:'supply',status:'paid'},history:[]};
 A.equal(sign(s,'split'),'');A.equal(fit(s,'self'),'');
 advance(s,at+3*DAY);A.equal(p.corp.received,15000);
 p.damage=6000;
 advance(s,at+3*WEEK);
 A.equal(p.corpLast.received,15000);A.equal(p.corpLast.returned,0);
 A.equal(p.corpLast.returnDue,15000);A.equal(p.corpLast.skipped,110880);
}
