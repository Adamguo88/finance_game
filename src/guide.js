'use strict';

// Pure descriptions of the rules, shared by the in-world guide and its Node tests.
const {guideCards,guideStep,guideBrief}=(()=>{
 const e=typeof module!=='undefined'&&module.exports?{...require('./engine.js'),...require('./estate.js')}:
   {cashFmt,moment,qty,fit,dutyAllowed,canStartWork,nextWorkClock,getWorkState,floors,modes,estateDamage,estateInfo};
 const f=typeof module!=='undefined'&&module.exports?require('./fleet.js'):{fleetPrep,fleetBusy};
 const cards=[
   {id:'job',title:'第一次領薪',blurb:'沿著差事路線送完麵包，再回店領 9,000。'},
   {id:'am',title:'第一次賣早餐',blurb:'租攤、備鮮料，趕上早晨人潮。'},
   {id:'pm',title:'第一次賣宵夜',blurb:'把不同的食材備好，看看小鎮的跨夜客流。'},
   {id:'house',title:'第一筆租金',blurb:'挑地蓋屋、找到租客，等租金真的進帳。'},
   {id:'carHire',title:'第一筆車輛短租',blurb:'查車況、比較自用與短租，看到收款和保養成本。'}
 ];
 const make=(title,detail,target,step,total,done=false)=>({title,detail,target,step,total,done});
 const done=(title,detail,total)=>make(title,detail,null,total,total,true);
 const m=e.cashFmt;

 function guide(s,id){
   const selected=cards.find(c=>c.id===id);
   if(!selected)return null;
   const w=e.getWorkState(s);
   if(w)return make(w.label,'差事進行中，請到指定地點互動。回麵包坊結班才領薪。',w.expectedSite,w.step+1,4);
   if(s.open && (!s.open.staff||s.open.m===id)){
     const o=s.open;
     return make(e.modes[o.m].name+'營業中',
       o.m!==id?'另一個時段已在營業。先等收攤，再回到原本的指引。':'這班已售出 '+o.sold+' 份。收攤後才算完成這張指引。',
       'shop',3,3);
   }
   if(id==='job'){
     if(s.lastShift?.status==='paid'||s.log.some(l=>l.s.includes('麵包坊確認送件，當班工資')))return done('領到第一筆麵包坊工資','麵包坊已把完成的差事結入現金。',4);
     if(e.canStartWork(s))return make('去麵包坊接早班','到店互動接班；按接班不會直接領到現金。','job',1,4);
     const t=e.nextWorkClock(s);
     return make('看下次早班',
       '排班是週一、三、五 05:30–07:30。'+(t==null?'今天先做其他事。':'下次可接班：'+e.moment(t)+'。到麵包坊可以只等到班前。'),
       'job',1,4);
   }
   if(id==='am'||id==='pm'){
     const mode=e.modes[id];
     if(s.lastSale?.m===id&&s.lastSale.sold>0)return done('第一班'+mode.name+'做完了','這班售出 '+s.lastSale.sold+' 份，實收 '+m(s.lastSale.total)+'。',3);
     if(!s.shop.leased)return make('先租下河岸攤位','開攤費 12,000，之後每週 3,000。早餐、宵夜共用同一攤。','shop',1,3);
     if(s.shop.damage)return make('攤位得先修復','需要 '+m(s.shop.damage)+' 修理。未修好前不能營業；已排的理賠不等於現金。','shop',2,3);
     if(!e.qty(s,id))return make('買'+mode.name+'食材','到批發市場選「食材」→「'+mode.name+'食材」；最少 12 份 '+m(12*mode.cost)+'，需 30 分鐘。','market',2,3);
     const f=e.fit(s,id);
     if(!f||s.shifts[id]===f.cycle)return make('等到'+mode.name+'備餐',
       '去河岸攤位看營業時段。'+(id==='am'?'早餐 05:30–10:00。':'宵夜 21:00–翌日 02:00。')+'早到可先備餐。','shop',3,3);
     if(!e.dutyAllowed(s,f.end-s.t))return make('先休息，再回來開攤','目前的休息規則會擋住這個班。看時鐘選單，換下一個開攤時段。',null,3,3);
     return make('開'+mode.name+'攤','有對應食材、也在時段內。回攤營業，至少成交一份並完成收攤。','shop',3,3);
   }
   if(id==='carHire'){
     if(s.week)return make('回自由探索看車','這張指引不會改七天營運週的起始條件。',null,1,4);
     if(s.fleet?.completed)return done('第一次短租驗收完成','實收 '+m(s.fleet.last.received)+'。交車和收款分開，還要看里程及保養。',4);
     const r=f.fleetBusy(s);
     if(r)return make(s.t<r.due?'確認還車時段':'到車行驗車領回','可驗收 '+e.moment(r.due)+'。等時間不會提前收；親自驗車 45 分鐘，逾期有費用。','dealer',4,4);
     const o=s.carsTrial?.owned;
     if(!o&&!s.carsTrial?.closed)return make('先比較車況與用途','到中古車行了解價格；不買也可繼續，自備款不要全壓在車上。','dealer',1,4);
     if(s.carsTrial?.closed||o?.saleAt||o?.repaired==='body')return make('這台車不在出租選項','已寄售、交易結案或有結構修復的車不能商用短租；可以換別張指引。',null,2,4);
     const prep=f.fleetPrep(s);
     if(prep)return make('看兩份獨立報告與整備',prep,'garage',2,4);
     return make('到車行比較短租或留用','短租先付交車費且佔用這台車，回款前仍要繳固定帳。先看待辦與點交，再決定要不要簽。','dealer',3,4);
   }
   const phases={empty:0,land:1,prep:2,build:3,ready:4};
   const plots=['low','high'];
   const lots=plots.filter(k=>s.lots[k].kind!=='development'&&s.lots[k].stage!=='transferred');
   if(s.log.some(l=>plots.some(k=>l.s.startsWith('收到 '+e.floors[k].name+'租金 '))))return done('第一筆租金入帳','你已經收到租客第一筆實付租金。',4);
   if(!lots.length&&plots.every(k=>s.lots[k].stage==='transferred'))return make('兩處物件已交割','兩棟由買方繼續持有，試玩不能回購。可以換一個指南或繼續經營。',null,1,4);
   if(!lots.length)return make('建商案不能出租','先掛牌出售其中一棟，再用空地蓋可出租的房子。',plots.find(k=>s.lots[k].stage!=='transferred')??null,1,4);
   const k=lots.sort((a,b)=>{
     const score=x=>(phases[s.lots[x].stage]||0)+(s.lots[x].tenant?1:0);
     return score(b)-score(a);
   })[0], p=s.lots[k], name=e.floors[k].name;
   if(p.stage==='empty')return make('挑一塊空地','河岸 22,000，比較便宜但怕淹水。坡地 30,000，試玩裡不會被河岸淹水打到。',k,1,4);
   if(p.stage==='land'||p.stage==='prep')return make('到 '+name+'付施工'+(p.stage==='land'?'首期':'第二期'),'每期 9,000、占用一小時。兩期都投入才會排完工。',k,2,4);
   if(p.stage==='build'){
     const b=s.agenda.find(a=>a.k==='build'&&a.target===k);
     return make('等待完工',b?'預計 '+e.moment(b.at)+'，只等到完工；這一步還不會收租。':'工地尚未完工，去原地看進度。',k,2,4);
   }
   if(p.upgrade)return make('等升級完工','預計 '+e.moment(p.upgrade.at)+'；背景施工會繼續。',k,3,4);
   if(p.damage)return make('修好出租屋','須先修復 '+m(p.damage)+'；損壞不會假裝有租金。',k,p.tenant?4:3,4);
   if(!p.tenant)return make('選擇出租方式',s.week?'房屋已完工，掛招牌一週後才收租。':'房屋已完工。委託房仲省時間；自主管理租金較高，要先做入住點交。',k,3,4);
   if(p.lease?.mode==='direct'&&!p.lease.careDone)return make('完成入住點交','須於 '+e.moment(p.lease.careAt)+' 前完成。沒買車也可請師傅帶料。',k,4,4);
   const r=s.agenda.find(a=>a.k==='tenant'&&a.target===k);
   return make('查看租金何時入帳',r?'下次計租：'+e.moment(r.at)+'。房屋需保持可用；已排入不等於入帳。':'租客已入住，先看帳本安排周轉。',k,4,4);
 }

 function brief(s){
   const byTime=(a,b)=>a.at-b.at;
   const bills=s.agenda.filter(a=>a.at>=s.t&&(a.k==='living'||(a.k==='lease'&&s.shop.leased)||(a.k==='loan'&&s.loan?.left>0)||(a.k==='estateHold'&&e.estateInfo(s,a.target)?.hold>0))).sort(byTime);
   const rules={living:['生活費',8000],lease:['週攤租',3000],loan:['貸款週款',3500]};
   let bill=null;
   if(bills.length){
     const at=bills[0].at;
     const items=bills.filter(b=>b.at===at).map(b=>b.k==='estateHold'?{label:'房產持有費',amount:e.estateInfo(s,b.target).hold}:({label:rules[b.k][0],amount:rules[b.k][1]}));
     bill={at,total:items.reduce((n,x)=>n+x.amount,0),items};
   }
   const pending=s.claims.filter(c=>c.at>=s.t).sort(byTime).map(c=>({at:c.at,amount:c.amount,label:'已排理賠'}));
   const cast={items:pending,total:pending.reduce((n,a)=>n+a.amount,0),
     byBill:bill?pending.filter(c=>c.at<=bill.at).reduce((n,c)=>n+c.amount,0):0};
   const nextStorm=s.agenda.filter(a=>a.k==='storm'&&a.at>=s.t).sort(byTime)[0];
   const storm=nextStorm?{at:nextStorm.at,active:s.weather>s.t}:s.weather>s.t?{at:null,active:true}:null;
   const exposure=[];
   const assess=(target,label,o,amount)=>{
     // A site already damaged doesn't book another loss until repaired.
     if(o.damage||!nextStorm)return;
     const f=o.policy,at=nextStorm.at;
     const valid=!!f&&f.from<=at&&at<f.until;
     exposure.push({target,label,amount,covered:valid?Math.min(20000,Math.max(0,amount-6000)):0,
       policyState:valid?'有效':!f?'未投保':f.from>at?'未生效':'將到期'});
   };
   if(s.shop.leased)assess('shop','河岸攤位',s.shop,s.shop.raised?12000:24000);
   if(['ready','house'].includes(s.lots.low.stage)){const amount=e.estateDamage(s,'low');if(amount>0)assess('low','河岸房產',s.lots.low,amount);}
   const loss={total:exposure.reduce((n,a)=>n+a.amount,0),items:exposure};
   const payout={queued:cast.total,unfiled:s.damage.filter(d=>!d.claimed).reduce((n,d)=>n+d.cover,0),
     projected:exposure.reduce((n,a)=>n+a.covered,0)};
   const alreadyDue=s.due,billNeed=(bill?.total||0)+alreadyDue;
   return {bill,cast,storm,loss,payout,gap:{now:Math.max(0,billNeed-s.cash),
     atBill:Math.max(0,billNeed-s.cash-cast.byBill),alreadyDue}};
 }
 return {guideCards:cards,guideStep:guide,guideBrief:brief};
})();
if(typeof module!=='undefined'&&module.exports)module.exports={guideCards,guideStep,guideBrief};
