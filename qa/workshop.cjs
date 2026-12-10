'use strict';
const A=require('node:assert/strict');
const g=require('../src/engine.js');
const {wsView,wsUpcoming}=require('../src/workshop.js');
const op=(s,key,id,extra={})=>g.action(s,key,{site:key==='wsParts'&&id!=='referral'?'dealer':'garage',id,...extra});
const ok=(s,key,id,extra)=>A.equal(op(s,key,id,extra),'',key+'/'+id);
const no=(s,key,id,extra)=>A(op(s,key,id,extra),key+'/'+id);
{
 const s=g.newState();
 no(s,'wsSign','partner');no(s,'wsNegotiate');
 ok(s,'wsProbe','ledger');ok(s,'wsProbe','lift');ok(s,'wsNegotiate');
 no(s,'wsNegotiate');ok(s,'wsSign','sole');A.equal(s.cash,6000);
 no(s,'wsSign','broker');no(s,'wsProbe','staff');
 ok(s,'wsAccept','local');no(s,'wsParts','local',{site:'garage'});ok(s,'wsParts','local',{terms:'cash'});
 no(s,'wsParts','local',{terms:'cash'});ok(s,'wsWork','local',{by:'self'});
 A.equal(s.cash,13000);A.equal(s.earn,13000);A(wsView(s).defs.some(x=>x.id==='repeat'));
}
{
 const s=g.newState();
 ok(s,'wsProbe','ledger');ok(s,'wsSign','sole');A.equal(s.cash,2000);
 ok(s,'wsAccept','local');ok(s,'wsParts','local',{terms:'credit'});
 const inv=s.workshop.invoice.local;g.advance(s,inv.at-1);A.equal(s.cash,2000);A.equal(s.due,0);
 g.advance(s,inv.at);A.equal(s.cash,0);A.equal(s.due,5000);A.equal(s.workshop.supplier,-1);
 ok(s,'wsAccept','fleet');no(s,'wsParts','fleet',{terms:'credit'});no(s,'wsWork','fleet',{by:'self'});
 ok(s,'wsExit');const after=s.workshop.exitAt;g.advance(s,after-1);A.equal(s.cash,0);
 g.advance(s,after);A.equal(s.cash,16000);A.equal(s.due,5000);
 A.equal(g.action(s,'pay'),'');A.equal(s.cash,11000);A.equal(s.due,0);no(s,'wsExit');
}
{
 const s=g.newState();
 ok(s,'wsProbe','ledger');ok(s,'wsProbe','staff');ok(s,'wsSign','partner');
 ok(s,'wsFix');ok(s,'wsRetain');no(s,'wsRetain');
 ok(s,'wsAccept','fleet');no(s,'wsDelay','fleet');
 ok(s,'wsAccept','local');ok(s,'wsParts','local',{terms:'cash'});
 ok(s,'wsWork','local',{by:'staff'});A.equal(s.cash,10500);
 no(s,'wsExit');g.advance(s,s.workshop.busyUntil);A.equal(s.cash,20250);
 ok(s,'wsDelay','fleet');no(s,'wsDelay','fleet');A.equal(s.workshop.orders.fleet.net,18600);
 ok(s,'wsParts','fleet',{terms:'credit'});A.equal(s.cash,20250);
 ok(s,'wsWork','fleet',{by:'staff'});g.advance(s,s.workshop.busyUntil);
 const o=s.workshop.orders.fleet,inv=s.workshop.invoice.fleet;
 A.equal(o.status,'receivable');A(inv.at<o.payAt);A.equal(s.cash,20250);
 g.advance(s,inv.at);A.equal(s.cash,6750);A.equal(s.workshop.supplier,1);
 g.advance(s,o.payAt);A.equal(o.status,'paid');A.equal(s.earn,28350);
 A(wsUpcoming(s).every(e=>e.at>s.t));
}
{
 const s=g.newState();
 ok(s,'wsSign','broker');ok(s,'wsAccept','referral');no(s,'wsParts','referral',{terms:'credit'});
 ok(s,'wsParts','referral',{terms:'cash'});ok(s,'wsWork','referral',{by:'outside'});
 A.equal(s.cash,52000);g.advance(s,s.workshop.busyUntil);A.equal(s.cash,52000);
 g.advance(s,s.workshop.orders.referral.payAt);A.equal(s.cash,68000);no(s,'wsAccept','referral');
 g.advance(s,s.workshop.reviewAt);
 A.deepEqual([s.workshop.report.received,s.workshop.report.spent],[16000,8000]);A.equal(s.cash,52000);
}
{
 const s=g.newState();ok(s,'wsSign','broker');ok(s,'wsAccept','referral');
 g.advance(s,s.workshop.orders.referral.deadline);
 A.equal(s.workshop.orders.referral.status,'missed');A.equal(s.workshop.client,-1);no(s,'wsAccept','referral');
 const other=g.newWeek('weekday');no(other,'wsSign','broker');A(!other.workshop);
}
console.log('PASS: garage evidence and pricing, sole liquidity trap and exit, partner staffing + delay + supplier terms, broker + late refusal, fixed modes unaffected.');
