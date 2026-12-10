'use strict';
const A=require('node:assert/strict');
const {newState,newWeek,action,advance,DAY,WEEK}=require('../src/engine');
const {STREET_OFFERS,streetPhase,streetEligible,streetLock}=require('../src/street');
const {cashWeek}=require('../src/cashwave');
function begin(way,m='noon',k='high'){
 const s=newState();A(!streetEligible(s,{DAY}));s.t=27*DAY+300;s.agenda=[];
 if(way==='space')Object.assign(s.lots[k],{kind:'house',stage:'ready'});
 else ok(s,'lease');
 ok(s,'stRead',{site:'hall'});
 if(way)ok(s,'stSign',{site:'hall',way,meal:m,target:k});return s;
}
function ok(s,k,v){A.equal(action(s,k,v),'',k);}
function noon(s,n){
 ok(s,'buyMeal',{id:'bento',n});
 const d=Math.floor(s.t/DAY)*DAY;
 advance(s,d+675);ok(s,'hire','noon');advance(s,d+840);
}
{
 const s=begin('shared');
 A.equal(s.cash,44800);A.equal(s.earn,0);A.equal(streetPhase(s),'intro');
 advance(s,s.street.start);noon(s,6);A.deepEqual(s.street.stats[0],{turns:1,units:6,gross:6300,fee:1260,net:5040,cogs:4140});
 A.equal(s.earn,5040);
 advance(s,s.street.start+DAY);noon(s,6);
 advance(s,s.street.mid);A(s.street.firstOK);A.equal(s.earn,10080);
 ok(s,'stBacker',{site:'hall'});A.notEqual(action(s,'stBacker',{site:'hall'}),'');
 noon(s,6);advance(s,s.street.end);
 A.equal(s.street.stats[1].units,6);
 A.equal(s.earn,15120);A.equal(s.street.paid,0);
 A(cashWeek(s,{DAY,WEEK}).rows.some(x=>x.val===17000));
 advance(s,s.street.end+2*DAY);A.equal(s.earn,32120);A.equal(s.street.paid,17000);
 advance(s,s.t+1);A.equal(s.earn,32120);
}
{
 const s=begin('own');advance(s,s.street.start);noon(s,6);advance(s,s.street.start+DAY);noon(s,6);
 advance(s,s.street.mid);A(!s.street.firstOK);
 A.notEqual(action(s,'stBacker',{site:'hall'}),'');A.equal(s.street.stats[0].net,12600);
 noon(s,6);A.equal(s.street.stats[1].units,0);advance(s,s.street.end+2*DAY);A.equal(s.street.paid,0);
}
{
 const s=begin('space','noon','low');A(streetLock(s,'low'));
 A.notEqual(action(s,'rent','low'),'');A.notEqual(action(s,'sell','low'),'');A.notEqual(action(s,'upgrade','low'),'');
 advance(s,s.street.start);ok(s,'stCheck',{site:'low'});
 advance(s,s.street.mid);A(streetLock(s,'low'));A(s.street.firstOK);
 ok(s,'stCheck',{site:'low'});s.lots.low.damage=18000;
 advance(s,s.street.end+2*DAY);
 A.equal(s.earn,9200);A(!streetLock(s,'low'));A(!s.street.ar.second);
}
{
 const s=begin('space');advance(s,s.street.start);ok(s,'stCheck',{site:'high'});
 advance(s,s.street.mid);ok(s,'stExit',{site:'hall'});
 A(!streetLock(s,'high'));
 advance(s,s.street.end+2*DAY);A.equal(s.earn,9200);
}
{
 const s=begin(null);const cash=s.cash;
 ok(s,'stDecline',{site:'hall'});A.equal(s.cash,cash);
 A.notEqual(action(s,'stSign',{site:'hall',way:'shared',meal:'noon'}),'');
 A.notEqual(action(newWeek('weekday'),'stRead',{site:'hall'}),'');
}
{
 const s=begin('shared');Object.assign(s.lots.high,{kind:'house',stage:'ready'});
 advance(s,s.street.start);noon(s,6);advance(s,s.street.start+DAY);noon(s,6);
 advance(s,s.street.mid);A(s.street.firstOK);
 ok(s,'stSwitch',{site:'hall',target:'high'});A(streetLock(s,'high'));A.notEqual(action(s,'stBacker',{site:'hall'}),'');
 ok(s,'stCheck',{site:'high'});noon(s,6);A.equal(s.street.stats[1].units,0);
 advance(s,s.street.end+2*DAY);A.equal(s.street.paid,15600);A(!streetLock(s,'high'));
}
console.log('PASS 戲院街兩週：同份數不同門檻，真抽成、延後撥款，場地鎖定與雨損解鎖。');
