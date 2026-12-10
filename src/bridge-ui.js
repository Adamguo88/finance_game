'use strict';
const bridgeH=()=>({DAY,WEEK,dutyAllowed,estateInfo});
const brOpt=(label,hint,key,v={},ok=true,style='')=>option(label,hint,key,{site:'hall',...v},ok,style);
function bridgeForecastText(p){
 return p.first?'不做新收入時，'+moment(p.first.when)+' 的「'+p.first.n+'」會差 '+money(p.first.gap)+'。':'只看已排款項，暫未看到這段時間有缺口；不是保證能償還。';
}
function bridgeDueText(v){
 const due=v.rows.find(r=>r.n==='短期借據應還');
 if(!due)return '';
 return '照已排的款項，到還款前口袋約 '+money(due.before)+'；這期要付 '+money(-due.val)+'。';
}
function bridgePanel(a){
 if(s.week)return [];
 const b=s.bridge,q=bridgeOpening(s,bridgeH()),active=bridgeActive(s),opts=[];
 if(!q&&!b)return [];
 const card=workShopCard(a,'短期週轉借據',[]);card.id='bridge-card';
 if(q||active)a.prepend(card);
 const say=t=>card.append(E('small',{textContent:t}));
 if(q){
  say('七天內第一個缺口 '+money(q.gap.gap)+'｜'+moment(q.gap.when)+' 的'+q.gap.n+'。');
  say('現在拿 '+money(q.funds)+'，'+moment(q.at)+' 應還 '+money(q.amount)+'。手續費 '+money(q.fee)+'，不把借來的錢算成營業收入。');
  const view=bridgePreview(s,bridgeH(),q);say(bridgeDueText(view));say(bridgeForecastText(view));
  say('固定費若一直比收入高，下一期仍要補。也可先找早班、談收款或縮小營運。');
  opts.push(brOpt('短借 '+money(q.funds)+'｜應還 '+money(q.amount),'先核對還款時間與可用收入。','brTake',{at:q.at},true,'primary'));
 }else if(active){
  say('口袋 '+money(s.cash)+'｜應還 '+money(active.amount)+'，'+moment(active.at)+' 到期。');
  say('借入到手合計 '+money(active.lent)+'、累積費用 '+money(active.fees)+'｜換約 '+active.roll+'／2 次。');
  const view=bridgePreview(s,bridgeH(),{funds:0,at:active.at,amount:active.amount});say(bridgeDueText(view));say(bridgeForecastText(view));
  opts.push(brOpt('現在清償｜'+money(active.amount),'只用已在口袋裡的錢。提早仍照借據總額，沒有第二次扣款。','brPay',{},s.cash>=active.amount));
  const x=bridgeRenewQuote(s,bridgeH());
  if(x){
   const note=workShopCard(a,'借新還舊：多拿 '+money(x.funds)+'，新總額 '+money(x.amount),[
    '前一筆 '+money(x.old)+' 由新借據結清。實際只多 '+money(x.funds)+'，費用另增 '+money(x.fee)+'；到期 '+moment(x.at)+'。',
    bridgeDueText(bridgePreview(s,bridgeH(),x)),
    '借新還舊不會取消其他已經拖欠的帳單。'
   ]);note.id='bridge-renew';
   workshopJobActions(note,[brOpt('以新借據結清舊款','這不是增加收入；舊欠和新費用要算進去。','brRenew',{at:x.at,amount:x.amount},true,'destructive')]);
  }else say('已用完兩次換約。到期依遊戲規則扣現金；欠的列未付，不能再靠此借據買時間。');
  opts.push(option('等到短借到期','途中原生活費等帳照舊；到期款會自動扣，可能成為未付。','wait',active.at));
 }else{
  say(b.last?.detail??'上一筆已結束。');
  if(s.due)say('帳本仍有未付 '+money(s.due)+'，可先工作再補。短借不會替你把舊欠清除。');
  if(b.again>s.t)say(moment(b.again)+' 之前不能開新借據。');
 }
 workshopJobActions(card,opts);
 return [];
}
function bridgeLedger(a){
 const b=s.bridge;if(!b)return;
 const current=bridgeActive(s);
 workShopCard(a,'短期週轉',['本系列拿到 '+money(b.lent)+'｜合計費用 '+money(b.fees)+'。'+(current?'尚要還 '+money(current.amount)+'，'+moment(current.at)+'。':'已結束；曾轉未付 '+money(b.short??0)+'。')]);
}
