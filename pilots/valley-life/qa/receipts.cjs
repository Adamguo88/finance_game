'use strict';
const A=require('node:assert/strict');
const e=require('../src/engine');
const {modes,action,newState,DAY,shopTick,advance}=e;
const window={am:330,noon:690,dinner:1050,pm:1260};
const id={am:'riceball',noon:'bento',dinner:'rice'};
for(const [k,start] of Object.entries(window)){
 for(const staff of [false,true]){
  const s=newState();
  A.equal(action(s,'lease'),'');
  A.equal(action(s,k==='pm'?'stock':'buyMeal',k==='pm'?{m:k,n:12}:{id:id[k],n:6}),'');
  advance(s,start-e.shiftPrep(s,k));A.equal(action(s,staff?'hire':'open',k),'');
  const from=s.cash;
  if(staff)advance(s,modes[k].end);
  else while(s.open)shopTick(s);
  A.equal(s.receipts.length,1);A.equal(s.receipts[0].read,false);
  A.equal(s.receipts[0].data.m,k);A.equal(s.receipts[0].data.total,s.cash-from);
  A.equal(s.receipts[0].data.staff,staff);
  A.notEqual(action(s,'stop'),'');
  A.equal(s.receipts.length,1);
 }
}
{
 const s=newState();action(s,'lease');action(s,'stock',{m:'am',n:12});action(s,'open','am');
 action(s,'stop');A.equal(s.receipts[0].data.total,0);A.match(s.receipts[0].data.why,/提早/);
}
{
 const s=newState();action(s,'lease');
 advance(s,7*DAY+300);action(s,'stock',{m:'am',n:24});action(s,'hire','am');
 advance(s,7*DAY+540);A.equal(s.open,null);A.equal(s.receipts.length,1);A.match(s.receipts[0].data.why,/雨水進攤/);
}
console.log('PASS all four windows × self/staff, early closing, storm closure, exact-once receipt.');
