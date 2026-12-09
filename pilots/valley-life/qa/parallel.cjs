'use strict';
const a=require('node:assert/strict'), e=require('../src/engine');
const act=(s,k,v)=>{a.equal(e.action(s,k,v),'',k);return s;};
const fill=(s,m,q,n=12)=>act(s,'stock',{m,n,q});
const finishBakery=s=>{for(const loc of ['job','market','shop','job'])act(s,'workTask',loc)};
const selfClose=s=>{for(let i=0;i<20&&s.open;i++)e.shopTick(s);a.equal(s.open,null);};

{
 const s=e.newState();
 act(s,'lease');fill(s,'am','basic',24);fill(s,'am','premium');
 a.equal(e.qty(s,'am','basic'),24);a.equal(e.qty(s,'am','premium'),12);
 const cash=s.cash,t=s.t;
 act(s,'hire','am');
 a.equal(s.cash,cash-2800);a.equal(s.open.fee,2800);a(!e.blocksPlayer(s));
 a.equal(s.t,t);a(e.action(s,'hire','am'));a(e.action(s,'open','am'));a(e.action(s,'release'));
 e.shopTick(s);a.equal(s.t,t);a.equal(s.open.sold,0);
 a(e.canStartWork(s));
 act(s,'work');act(s,'workTask','job');
 a(s.open.sold>0);a(s.open.soldPremium>0);
 for(const loc of ['market','shop','job'])act(s,'workTask',loc);
 a.equal(s.payroll,9000);a(s.open.sold>0);
 const end=s.open.end;
 e.advance(s,end);
 const sale=s.lastSale;
 a.equal(s.open,null);a(sale.staff);a(sale.soldPremium>0&&sale.soldBasic>0);
 a.equal(sale.total,sale.soldBasic*900+sale.soldPremium*1200);
 a.equal(s.cash,cash-2800+9000+sale.total);
 a.equal(s.agenda.some(z=>z.k==='staff-sale'),false);
 const final=s.cash;
 e.advance(s,end+60);a.equal(s.cash,final);
}
{
 const s=e.newState();
 act(s,'lease');fill(s,'am','basic',24);
 act(s,'hire','am');
 const feePaid=s.cash;
 act(s,'stop');
 a.equal(s.cash,feePaid);a.equal(s.lastSale.sold,0);
 a(e.action(s,'hire','am'));a(e.action(s,'open','am'));
 e.advance(s,s.t+240);a.equal(s.cash,feePaid);
}
{
 const s=e.newState(),t=e.WEEK+540;
 act(s,'lease');e.advance(s,t-120);fill(s,'am','basic',24);
 act(s,'hire','am');e.advance(s,t-30);
 const sold=s.open.sold,gross=s.open.total;
 e.advance(s,t);
 a.equal(s.open,null);a.equal(s.shop.damage,24000);
 a.equal(s.lastSale.sold,sold);a.equal(s.lastSale.total,gross);
 a.match(s.lastSale.why,/進攤/);
 a(!s.agenda.some(x=>x.k==='staff-sale'));
}
{
 const s=e.newState();
 act(s,'lease');
 fill(s,'pm','basic',24);fill(s,'am','basic',24);
 e.advance(s,1230);act(s,'open','pm');
 a(e.blocksPlayer(s));selfClose(s);
 e.advance(s,e.DAY+300);
 a.equal(s.restUntil,1920);a(e.restStatus(s).required);
 act(s,'hire','am');
 a(!e.blocksPlayer(s));a(!e.dutyAllowed(s,180));
 act(s,'rest');
 a.equal(s.open,null);a(s.lastSale.staff&&s.lastSale.sold>0);
 a(!e.restStatus(s).required);
}
{
 const s=e.newState();e.advance(s,330);act(s,'work');finishBakery(s);
 act(s,'lot','low');act(s,'build','low');act(s,'build','low');
 for(let i=0;i<6;i++)fill(s,'am','basic');
 const status=e.restStatus(s);
 a.equal(status.used,480);a.equal(status.remaining,360);
 a(status.required);a(!e.dutyAllowed(s,30));
 e.advance(s,s.t+359);a(!e.dutyAllowed(s,30));
 e.advance(s,s.t+1);a(e.dutyAllowed(s,30));a.equal(e.restStatus(s).used,0);
}
{
 // Premium diets share the same crowd; premium is not a second customer stream.
 const basic=e.newState(), mix=e.newState();
 for(const state of [basic,mix]){act(state,'lease');fill(state,'am','basic',36);}
 fill(basic,'am','basic',12);fill(mix,'am','premium',12);
 for(const state of [basic,mix]){act(state,'open','am');selfClose(state);}
 a.equal(basic.lastSale.sold,mix.lastSale.sold);
 a(mix.lastSale.soldPremium>0);
 a.equal(mix.lastSale.total-basic.lastSale.total,300*mix.lastSale.soldPremium);
}
{
 const s=e.newState();act(s,'lease');act(s,'lot','low');
 fill(s,'am','basic',24);act(s,'hire','am');
 act(s,'build','low');a(s.open.sold>0);
 const sold=s.open.sold;act(s,'build','low');a(s.open.sold>sold);
 a.equal(s.lots.low.stage,'build');a.equal(e.restStatus(s).used,150);
}
console.log('PASS: staffing during work/build/rest, one fee/window, flood closure precedence, premium demand shared, real personal rest.');
