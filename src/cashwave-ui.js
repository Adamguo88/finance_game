'use strict';
const cashWeekH=()=>({DAY,WEEK,modes,estateInfo,dutyAllowed,floors,estateKinds});
const cashWeekNow=()=>cashWeek(s,cashWeekH());
function cashWeekPanel(a){
 const v=cashWeekNow();
 const bill=v.first;
 const main=workShopCard(a,bill?'最早現金缺口 '+money(bill.gap):'七天內固定帳未見缺口',[
  bill?moment(bill.when)+'，'+bill.n+'會先到。新收入或調整需要你自己做。':'以已排帳款推算。不把未成交的房租、銷量或資產估值當現金。',
  '目前可用 '+money(v.available)+'｜現有未付 '+money(s.due)+'。若不新增收入，七天的固定帳期最少先留 '+money(v.need)+'。'
 ]);main.id='cash-week-main';
 const acts=[option(s.cashweekGuard?'停用備款提醒':'啟用備款提醒',
  '大型購地、開工、建工位等會讓七天出現固定帳缺口時先問。仍由你決定；不鎖現金。','cwGuard')];
 if(bill)acts.push(shortcutTask('去麵包坊找早班','job'));
 if(bridgeActive(s)||bridgeOpening(s,bridgeH()))acts.push(shortcutTask(bridgeActive(s)?'去公所查看短借':'去公所比較短借條件','hall'));
 for(const k of ['low','high'])if(cashAdvanceQuote(s,k,cashWeekH()))
  acts.push(shortcutTask('去'+nameOf(k)+'談租金提早',''+k));
 workshopJobActions(main,acts);
 const fixed=workShopCard(a,'已排帳款（不含新交易）',['數字是當時能用的口袋。後來入帳不會自動補掉先前轉成未付的帳單。']);
 fixed.id='cash-fixed';
 for(const row of v.rows){
  const line=E('small',{textContent:moment(row.when)+' '+row.n+'｜'+(row.val<0?'−':'+')+money(Math.abs(row.val))+
    '，預計剩 '+money(row.balance)+(row.newDue?'｜新增未付累計 '+money(row.newDue):'')+'。'});
  line.dataset.cashRow=row.key;fixed.append(line);
 }
 if(!v.rows.length)fixed.append(E('small',{textContent:'目前沒有這七天內的已排帳款。'}));
 if(v.weak.length){
  const w=workShopCard(a,'有條件的款項（不加到上面的金額）',['未來租金、待驗車、交割、臨住或代班費，要看當日條件。']);
  for(const row of v.weak)w.append(E('small',{textContent:moment(row.when)+' '+row.n+(row.val?' '+money(Math.abs(row.val)):'')+'。'}));
 }
 if(s.due>0)workshopJobActions(main,[shortcutTask('去公所補付現有未付','hall')]);
 return [option('返回帳本','不付款、不快轉。','cwBack')];
}
function cashRentOptions(a,k){
 if(s.week)return [];
 const p=s.lots[k],v=p?.lease,q=cashAdvanceQuote(s,k,cashWeekH());
 if(v?.prepaid)workShopCard(a,'本期租金已提前入袋',['已收 '+money(v.prepaid.amount)+'；'+moment(v.prepaid.at)+' 不會再收。若屆時屋況仍不適用，須退還實收。']);
 if(!q)return [];
 return [option('折價提前收租｜'+money(q.credit),'需 25 分鐘，少收 '+money(q.discount)+'。若到期仍不能住，要退回這次實收。','cwAdvance',{k,site:k,when:q.when},dutyAllowed(s,25))];
}
