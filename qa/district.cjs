'use strict';
const A=require('node:assert/strict');
const {newState,action,advance,WEEK,DAY}=require('../src/engine.js');
const {estateInfo}=require('../src/estate.js');
const {districtView}=require('../src/district.js');
const h={DAY,WEEK};
function ok(s,k,v){A.equal(action(s,k,v),'',k);}
function no(s,k,v){A(action(s,k,v),k);}
function setup(target='high',kind='tower'){
 const s=newState();s.cash=750000;ok(s,'lot',target);
 ok(s,'build',{target,kind});ok(s,'build',{target,kind});advance(s,estateInfo(s,target).completionAt);
 ok(s,'upgrade',target);advance(s,estateInfo(s,target).completionAt);
 if(s.lots[target].damage)ok(s,'repair',target);
 // This is the site's earliest forecast conditional after signing; exercise P19 lease intake first.
 ok(s,'rent',{target,mode:'direct'});ok(s,'tenantCare',{target,route:'hired'});
 const p=s.lots[target],v=p.lease;
 ok(s,'tenantAuto',{target,mode:'on'});
 no(s,'districtSurvey',target);
 if(target==='low')s.agenda.find(e=>e.k==='storm').at=s.t+250*DAY;
 advance(s,v.end+5*WEEK);
 A.equal(v.term,3);
 return {s,p,v,i:estateInfo(s,target),target};
}
function survey(q){
 const {s,target,i}=q,cash=s.cash,t=s.t;
 no(s,'districtSplit',target);
 ok(s,'districtSurvey',target);
 A.equal(s.cash,cash);A.equal(s.t,t+35);no(s,'districtSurvey',target);
 const terms=districtView(s,target,i,h);
 A(terms.seen);return terms;
}
{
 const q=setup(),{s,p,v,target}=q,x=survey(q),t=s.t,cash=s.cash;
 A.equal(x.sale,207740);A.deepEqual([x.cost,x.rebate,x.extra,x.hold],[62000,6300,11200,4200]);
 ok(s,'districtKeep',target);A.equal(s.cash,cash);A.equal(s.t,t);A.equal(p.lease,v);
 A.equal(districtView(s,target,q.i,h),null);
 ok(s,'tenantDeal',{target,mode:'lower'});advance(s,v.end);
 A.equal(v.term,4);A.equal(p.tenant,true);A.equal(v.rate,21840);
}
{
 const q=setup(),{s,p,v,target}=q,x=survey(q),cash=s.cash,earn=s.earn;
 ok(s,'districtSale',target);A.equal(s.cash,cash);A.equal(s.earn,earn);A.equal(p.tenant,true);
 no(s,'stopRent',target);no(s,'districtSale',target);
 A(p.listing.at<v.end);
 advance(s,p.listing.at-1);A.equal(s.earn,earn);
 advance(s,p.listing.at);A.equal(s.earn,earn+x.sale);A.equal(s.lots[target].stage,'transferred');A.equal(s.lots[target].kind,'tower');no(s,'lot',target);
 A(!s.agenda.some(e=>e.target===target&&['tenant','estateHold'].includes(e.k)));
}
{
 const q=setup('low','office'),{s,p,target}=q,x=survey(q);
 ok(s,'districtSale',target);s.agenda.find(e=>e.k==='storm').at=p.listing.at;
 const earn=s.earn;advance(s,p.listing.at);
 A.equal(s.earn,earn+x.sale-38000);A(s.damage.some(d=>d.target===target));
}
{
 const q=setup(),{s,p,v,target}=q,x=survey(q),c=s.cash,earn=s.earn;
 s.cash=61999;no(s,'districtSplit',target);A.equal(p.district,undefined);A.equal(v.improvementCredit??0,0);
 s.cash=c;ok(s,'districtSplit',target);A.equal(s.cash,c-62000);A.equal(p.tenant,true);A.equal(v.improvementCredit,6300);
 no(s,'districtSplit',target);no(s,'sell',target);no(s,'corpSign',{target,mode:'quick'});
 const d=p.district;
 ok(s,'tenantDeal',{target,mode:'lower'});advance(s,v.end);
 A.equal(s.earn,earn+18900);A.equal(v.improvementCredit,0);A.equal(v.term,4);
 advance(s,d.at);A.equal(d.phase,'active');A.equal(d.receipts,0);A.equal(estateInfo(s,target).hold,11100);
 const next=d.rentAt;advance(s,next-1);A.equal(d.receipts,0);
 advance(s,next);A.equal(d.receipts,11200);advance(s,next);A.equal(d.receipts,11200);
 ok(s,'districtClose',target);A.equal(p.lease,v);A.equal(estateInfo(s,target).hold,6900);
 no(s,'districtSplit',target);advance(s,next+WEEK);A.equal(d.receipts,11200);
}
{
 const q=setup('low','office'),{s,p,v,target}=q;survey(q);
 ok(s,'districtSplit',target);const d=p.district;ok(s,'tenantDeal',{target,mode:'lower'});
 s.agenda.find(e=>e.k==='storm').at=d.at;
 advance(s,d.at);A.equal(d.phase,'paused');A.equal(d.rentAt,null);A.equal(estateInfo(s,target).hold,3100);
 no(s,'districtRecheck',target);ok(s,'repair',target);const c=s.cash;
 ok(s,'districtRecheck',target);A.equal(s.cash,c);no(s,'districtRecheck',target);
 advance(s,d.at);A.equal(d.phase,'active');A.equal(d.receipts,0);A.equal(estateInfo(s,target).hold,5560);
 advance(s,d.rentAt);A.equal(d.receipts,6560);A(p.lease===v);
}
console.log('PASS district: review gating, keep, attached sale, same-time storm adjustment, one renovation charge and rebate, protected lease, secondary account, close, repair and recheck.');
