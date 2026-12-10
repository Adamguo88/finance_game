'use strict';
const A=require('node:assert/strict'),e=require('../src/engine'),a=require('../src/auction'),c=require('../src/cashwave');
const H={DAY:e.DAY,WEEK:e.WEEK,dutyAllowed:e.dutyAllowed};
function base(){
 const s=e.newState();s.t=49*e.DAY+300;s.agenda=[];s.cash=165000;
 return s;
}
function pass(s,k,v={}){A.equal(e.action(s,k,{site:'hall',id:s.auction?.id,...v}),'',k);}
function read(s,lot){pass(s,'aucRead');pass(s,'aucLook',{site:lot,lot});}
function bid(s,lot,amount){read(s,lot);pass(s,'aucBid',{lot,amount});e.advance(s,s.auction.result);}
{
 const s=base();pass(s,'aucRead');
 A(!a.aucBidOK(s,'low',48000));A(e.action(s,'aucLook',{site:'hall',lot:'low',id:1}));
 pass(s,'aucSkip');A.equal(s.cash,165000);
 e.advance(s,s.auction.next);
 bid(s,'low',40000);A.equal(s.auction.state,'outbid');
 A.equal(s.cash,157000);A.equal(s.earn,0);
 A(c.cashWeek(s,H).rows.some(r=>r.val===8000));
 e.advance(s,s.auction.refundAt);
 A.equal(s.cash,165000);A.equal(s.earn,0);A.equal(s.paid,0);
}
{
 const s=base();bid(s,'high',90000);
 A(!a.aucBidOK(s,'low',52000));A(e.action(s,'lot','high'));
 A(c.cashWeek(s,H).weak.some(r=>r.val===-72000));
 s.cash=70000;A(e.action(s,'aucPay',{site:'hall',lot:'high',id:1}));
 e.advance(s,s.auction.due);
 A.equal(s.auction.state,'missed');A.equal(s.cash,70000);A.equal(s.paid,18000);A.equal(s.due,0);A.equal(s.lots.high.stage,'empty');
 A.equal(e.action(s,'lot','high'),'');
}
{
 const s=base();bid(s,'low',48000);
 pass(s,'aucPay',{lot:'low'});A.equal(s.cash,117000);A.equal(s.lots.low.stage,'empty');
 A(e.action(s,'aucKeys',{site:'low',lot:'low',id:1}));
 e.advance(s,s.auction.keyAt);pass(s,'aucKeys',{site:'low',lot:'low'});
 A.equal(s.auction.state,'vacant');
 pass(s,'aucFit',{site:'low',lot:'low',plan:'standard'});
 A.equal(s.cash,91000);A.equal(s.lots.low.stage,'empty');
 e.advance(s,s.auction.complete);A.equal(s.auction.state,'owned');A.equal(s.lots.low.stage,'ready');
 A(e.action(s,'sell','low'));e.advance(s,s.t+H.WEEK);A.equal(s.cash,88900);
 e.advance(s,s.t+H.WEEK);A.equal(e.action(s,'sell','low'),'');
}
{
 const s=base();bid(s,'high',90000);pass(s,'aucPay',{lot:'high'});e.advance(s,s.auction.keyAt);pass(s,'aucKeys',{site:'high',lot:'high'});
 A.equal(s.cash,75000);A.equal(s.lots.high.stage,'ready');A.equal(s.lots.high.kind,'office');A.equal(s.earn,0);
 A(e.action(s,'aucPay',{site:'hall',lot:'high',id:1}));A.equal(s.agenda.filter(e=>e.k==='estateHold').length,1);
 const n=e.newWeek('weekday');A(e.action(n,'aucRead',{site:'hall'}));A(!n.auction);
}
console.log('PASS 標售棄權、延時退款不算所得、尾款不足解約、先點交再使用、維護與禁轉期。');
