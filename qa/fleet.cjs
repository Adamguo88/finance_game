'use strict';
const A=require('node:assert/strict'),g=require('../src/engine'),F=require('../src/fleet'),{tenancyCar}=require('../src/tenancy'),{haulRoute}=require('../src/haul');
const dealer={site:'dealer'},garage={site:'garage'},h=g,day=g.DAY;
const act=(s,k,v)=>A.equal(g.action(s,k,v),'',k);
const offer=(s,id)=>F.fleetOffers(s,h).find(d=>d.id===id);
function start(full=true){
 const s=g.newState();
 for(const kind of full?['body','mech']:['body'])act(s,'carCheck',{...garage,id:'a',kind});
 act(s,'carInspect',{...dealer,id:'a',part:'tires'});
 act(s,'carRecords',{...dealer,id:'a'});
 act(s,'carNegotiate',{...dealer,id:'a'});
 act(s,'carBuy',{...dealer,id:'a'});
 act(s,'carRepair',{...garage,kind:'tires'});
 return s;
}
{
 const s=start(false);
 A.match(offer(s,'local').reason,/補齊/);
 act(s,'carCheck',{...garage,id:'a',kind:'mech'});
 A.equal(s.cash,5900);A.equal(offer(s,'civic'),undefined);
 s.lots.high.lease={mode:'direct',careAt:s.t+2*day,careDone:false};
 s.haul={carUntil:s.t+20,contract:{id:'supply',status:'accepted',parts:8000,until:s.t+2*day}};
 A.match(offer(s,'local').reason,/配送/);
 s.haul.carUntil=0;
 const o=offer(s,'local');A.equal(o.leaseRisk[0].hired,true);A.equal(o.jobRisk.canHire,false);
 const stale=JSON.stringify(s);F.fleetOffers(s,h);A.equal(JSON.stringify(s),stale);
 act(s,'carRent',{...dealer,id:'local'});A.equal(s.cash,4300);A.equal(s.earn,0);
 A.equal(tenancyCar(s).ok,false);
 A.match(haulRoute(s,s.haul.contract,'self',h.dutyAllowed).reason,/短租/);
 A(g.action(s,'carQuote',dealer));A(g.action(s,'carSale',dealer));A(g.action(s,'carRent',{...dealer,id:'trade'}));
 A(g.action(s,'carRentReturn',dealer));A(g.action(s,'carRentService',garage));g.advance(s,o.due);
 A.equal(s.earn,0);A.equal(tenancyCar(s).ok,false);
 act(s,'carRentReturn',dealer);A.equal(s.earn,8800);A.equal(s.cash,13100);A.equal(s.fleet.wear,2);
 A.equal(tenancyCar(s).ok,true);A(!s.agenda.some(x=>x.k.startsWith('fleet-')));
 A(g.action(s,'carRentReturn',dealer));A.match(offer(s,'local').reason,/下一個客戶/);
 act(s,'carQuote',dealer);
 A.equal(s.carsTrial.owned.saleQuote,52300);
 act(s,'carRentService',garage);
 A.equal(s.fleet.wear,0);A.equal(s.cash,9200);A.equal(s.fleet.received-s.fleet.spent,3300);
 act(s,'carQuote',dealer);A.equal(s.carsTrial.owned.saleQuote,53500);
}
{
 const s=start(),o=offer(s,'local');
 act(s,'carRent',{...dealer,id:'local'});
 g.advance(s,o.grace-F.FLEET_RETURN+1);
 act(s,'carRentReturn',dealer);
 A.equal(s.fleet.last.received,6800);A.equal(s.fleet.last.fee,2000);A.equal(s.fleet.trust,0);
}
{
 const s=start();g.advance(s,day+300);const o=offer(s,'trade');A.equal(o.gap,6900);
 act(s,'carRent',{...dealer,id:'trade'});A.equal(s.cash,1100);A.equal(s.earn,0);
 g.advance(s,o.due);A.equal(s.due,6900);A.equal(s.earn,0);A.equal(s.cash,0);
 g.advance(s,o.autoAt-1);A.equal(s.fleet.received,0);A.equal(tenancyCar(s).ok,false);
 A(g.action(s,'carRentReturn',dealer));
 const event=s.agenda.find(x=>x.k==='fleet-auto');g.advance(s,o.autoAt);A.equal(s.cash,13800);
 A.equal(s.fleet.last.net,9000);A.equal(s.fleet.last.by,'agent');
 A.equal(A.doesNotThrow(()=>F.fleetEvent(s,event,{})),undefined);A.equal(s.cash,13800);A(tenancyCar(s).ok);
}
{
 const s=start();s.cash=40000;
 for(let i=0;i<2;i++){
  const o=offer(s,'local');act(s,'carRent',{...dealer,id:'local'});
  g.advance(s,o.due);act(s,'carRentReturn',dealer);
  g.advance(s,s.fleet.nextAt);
 }
 A.equal(s.fleet.wear,4);A.equal(s.fleet.trust,2);
 A.match(offer(s,'civic').reason,/保養門檻/);
 A.equal(offer(s,'local').reason,'');
 A.match(offer(s,'trade').reason,/保養門檻/);
 act(s,'carRentService',garage);A.equal(offer(s,'civic').reason,'');
 act(s,'carRent',{...dealer,id:'civic'});A(g.action(s,'carSale',dealer));
}
{
 const s=g.newState();
 act(s,'carCheck',{...garage,id:'b',kind:'body'});
 act(s,'carBuy',{...dealer,id:'b'});
 act(s,'carRepair',{...garage,kind:'body'});
 A.match(offer(s,'local').reason,/結構修復車/);
}
console.log('PASS fleet: early bill gap, evidence, commercial wear, exact handback and grace, agent replay protection, timing conflicts, repeat offers, and true account cash.');
