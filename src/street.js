'use strict';

// One optional neighborhood disruption per game. Local shop actions and a
// specific property are the proof of performance; the bulletin creates no
// merchandise, meal, tenant, or income by itself.
const STREET_START_DAY=28,STREET_CHECK=45;
const STREET_OFFERS={
 own:{name:'用原攤接引流',fee:8200,boost:2,share:0,required:18,grant:22000},
 shared:{name:'與何秀蓮聯營',fee:3200,boost:3,share:20,required:12,grant:17000},
 space:{name:'提供空間作臨時據點',fee:4800,initial:9200,grant:13800}
};
const STREET_CONFIRM_FEE=2400,STREET_SWITCH_FEE=3200,STREET_SWITCH_PAY=15600;
const streetMoney=n=>n.toLocaleString('zh-TW');
function streetSpace(s,k){
 const p=s.lots[k];
 return !!(p&&!(k==='high'&&(['building','ready'].includes(s.relay?.state)||['building','ready'].includes(s.store?.state)))&&['high','low'].includes(k)&&p.stage==='ready'&&!p.damage&&!p.listing&&!p.upgrade&&!p.tenant&&!p.lease&&!p.corp&&!(s.depot?.where===k&&['building','open'].includes(s.depot.state))&&(!p.district||p.district.phase==='closed')&&['house','office'].includes(p.kind??'house'));
}
function streetEligible(s,h){
 return !s.week&&s.t>=(STREET_START_DAY-1)*h.DAY&&(s.shop.leased||['low','high'].some(k=>streetSpace(s,k)));
}
function streetPhase(s){
 const x=s.street;
 return !x?null:['declined','quit','unmet'].includes(x.exit)?'out':s.t<x.start?'intro':s.t<x.mid?'first':s.t<x.end?'second':'closed';
}
const streetLeaseSite=s=>s.street?.way==='space'?s.street.site:s.street?.switchSite??null;
const streetLock=(s,k)=>typeof k==='string'&&streetLeaseSite(s)===k&&['intro','first','second'].includes(streetPhase(s));
function streetNotice(s,h,title,detail,target='hall'){
 const x=s.street;const v={title,detail,at:s.t,target};
 x.last=v;h.say(s,detail,title.includes('未')?'bad':'news');
 s.receipts.unshift({id:'street-note:'+ ++x.notice,kind:'street',read:false,data:v});
 s.receipts=s.receipts.slice(0,24);
}
function streetQueue(s,h,kind,at,extra={}){
 h.event(s,'street:'+kind+':'+at,at,'street-'+kind,extra);
}
function streetDue(s,h,phase,amount){
 const at=s.t+2*h.DAY;
 s.street.ar[phase]={at,amount};
 streetQueue(s,h,'pay',at,{key:phase,amount});
}
function streetAction(s,k,v,h){
 if(!['stRead','stSign','stDecline','stExit','stCheck','stBacker','stSwitch'].includes(k))return null;
 if(s.week||!v||k!=='stCheck'&&v.site!=='hall')return '到小鎮公所看這一次的街區案。';
 if(k==='stRead'){
  if(s.street||!streetEligible(s,h))return '需要滿第 28 天，已租攤或持有可用的空間；這一局不重啟事件。';
  const start=(Math.floor(s.t/h.DAY)+2)*h.DAY+360;
  s.street={start,mid:start+h.WEEK,end:start+2*h.WEEK,way:null,site:null,meal:null,exit:null,firstOK:false,second:false,switchSite:null,check:[false,false],stats:[{turns:0,units:0,gross:0,fee:0,net:0,cogs:0},{turns:0,units:0,gross:0,fee:0,net:0,cogs:0}],paid:0,spent:0,ar:{},notice:0,last:null};
  streetQueue(s,h,'start',start);streetQueue(s,h,'mid',s.street.mid);streetQueue(s,h,'end',s.street.end);
  streetNotice(s,h,'戲院街預告','林家豪把施工圖留在公所。這兩週是可選的合作，不簽不影響既有生意。');
  return '';
 }
 const x=s.street,p=streetPhase(s);
 if(!x||p==='out'||p==='closed')return '這一輪已結束或沒有開啟。';
 if(k==='stDecline'){
  if(x.way||p!=='intro')return '只有簽約前可直接不參加。';
  x.exit='declined';streetNotice(s,h,'維持原營運','本輪不參加。沒有扣錢，原攤、工坊和租約照常。');return '';
 }
 if(k==='stSign'){
  const w=STREET_OFFERS[v.way];
  if(!w||p!=='intro'||x.way||s.open)return '要在開工前且沒有進行中的攤位簽這一輪。';
  if(v.way==='space'? !streetSpace(s,v.target) : (!s.shop.leased||s.shop.damage||!['noon','dinner'].includes(v.meal)))return '條件已變，需要有可用攤位或空置且可用的空間。';
  if(!h.spend(s,w.fee))return '現金不夠票面訂金。';
  x.way=v.way;x.site=v.way==='space'?v.target:'shop';x.meal=v.way==='space'?null:v.meal;x.spent=w.fee;
  streetNotice(s,h,'街區合作已簽','已付 '+streetMoney(w.fee)+'，施工開始才納入，不保證後續收入。');
  return '';
 }
 if(k==='stExit'){
  if(!x.way||s.open?.street)return '要先結束進行中的合作營業班。';
  x.exit='quit';streetNotice(s,h,'街區合作已退出','已付成本不退、沒有新收入。先前核定的款仍照日入帳；空間解除保留。');
  return '';
 }
 if(k==='stCheck'){
  const i=p==='first'?0:p==='second'?1:-1, t=streetLeaseSite(s);
  const due=i===0?x.mid:x.end;
  if(i<0||!t||v.site!==t||x.check[i]||i===1&&!x.firstOK)return '沒有該輪的現場交付待辦。';
  if(!streetSpace(s,t)||s.t+STREET_CHECK>=due||!h.dutyAllowed(s,STREET_CHECK))return '需要場地完好、準備好，並在截止之前完成 45 分鐘現勘。';
  const at=s.t;h.advance(s,at+STREET_CHECK);h.duty(s,at,s.t);
  if(!streetSpace(s,t))return '現勘途中屋況有變。未通過；修復後在截止前可再來。';
  x.check[i]=true;
  streetNotice(s,h,i?'已交回場地':'已交付臨時場地','謝謝讓出空間。到了結算日若仍可使用，才核定款項。',t);
  return '';
 }
 if(k==='stSwitch'){
  if(p!=='second'||!x.firstOK||!['own','shared'].includes(x.way)||x.second||!streetSpace(s,v.target))return '要先達成首週，且第二週須有空置、完好場地。只能選一種第二週安排。';
  if(!h.spend(s,STREET_SWITCH_FEE))return '要有整理場地的現付資金。';
  x.second='space';x.switchSite=v.target;x.spent+=STREET_SWITCH_FEE;
  streetNotice(s,h,'第二週改作臨時空間','已付 '+streetMoney(STREET_SWITCH_FEE)+'。不用再賣指定餐期，請本人到場，並保持屋況到期末。',v.target);
  return '';
 }
 if(p!=='second'||!x.firstOK||!['own','shared'].includes(x.way)||x.second||!s.shop.leased||s.shop.damage)return '要先達成首週，並在第二週有可用的攤；只能確認一次。';
 if(!h.spend(s,STREET_CONFIRM_FEE))return '看板與工作安排的現付資金不夠。';
 x.second=true;x.spent+=STREET_CONFIRM_FEE;
 streetNotice(s,h,'已確認第二週','已付 '+streetMoney(STREET_CONFIRM_FEE)+'，本週要再開至少一班並售出至少 6 份。還未有款可花。');
 return '';
}
function streetTag(s,m){
 const x=s.street,p=streetPhase(s);
 if(!x||!['own','shared'].includes(x.way)||x.meal!==m||p!=='first'&&!(p==='second'&&x.second===true))return null;
 const w=STREET_OFFERS[x.way];return {index:Number(p==='second'),boost:w.boost,rate:w.share,gross:0,fee:0};
}
function streetVisitCount(s,open){
 const v=open.street;if(!v)return 0;
 return s.t<(v.index?s.street.end:s.street.mid)&&!s.street.exit?v.boost:0;
}
function streetIncome(s,open,n,price){
 const v=open.street;if(!v)return n*price;
 const gross=n*price,fee=Math.floor(price*v.rate/100)*n;v.gross+=gross;v.fee+=fee;
 return gross-fee;
}
function streetClose(s,open,h){
 const v=open.street,x=s.street;
 if(!v||!x)return;
 const q=x.stats[v.index];
 q.gross+=v.gross;q.fee+=v.fee;q.net+=open.total;q.cogs+=open.cogs;q.units+=open.sold;
 if(open.sold>=4)q.turns++;
}
function streetEvent(s,e,h){
 const x=s.street;
 if(!x)return;
 if(e.k==='street-pay'){
  const q=x.ar[e.key];if(!q||q.at!==e.at||q.amount!==e.amount)return;
  delete x.ar[e.key];x.paid+=q.amount;h.income(s,q.amount);
  streetNotice(s,h,'街區款已入帳','實收 '+streetMoney(q.amount)+'，這一筆現在才能使用。');return;
 }
 if(x.exit)return;
 if(e.k==='street-start'){
  if(!x.way){x.exit='declined';streetNotice(s,h,'這輪按原址營運','未簽，沒有費用，原營運繼續。');return;}
  streetNotice(s,h,'戲院街第一週開始',x.way==='space'?'遊客與攤商需要暫用後間。先到房屋交付，不能邊出租給別人。':'沿施工圖的指示牌，引進你選的餐期。開店、進貨、工資還是照舊。');
 }
 if(e.k==='street-mid'){
  if(!x.way)return;
  const offer=STREET_OFFERS[x.way],q=x.stats[0];
  x.firstOK=x.way==='space'?x.check[0]&&streetSpace(s,x.site):q.turns>=2&&q.units>=offer.required;
  if(!x.firstOK){
   if(x.way==='space')x.exit='unmet';
   streetNotice(s,h,'首週未達成',x.way==='space'?'場地未交付或結算時有損傷。第一筆未核定，不再保留場地。':'實際營業或份數沒達標，不能做第二週。已付費用不退，已售款仍屬你。');return;
  }
  if(x.way==='space'){
   streetDue(s,h,'first',offer.initial);streetNotice(s,h,'第一次場地核定','第一筆核定 '+streetMoney(offer.initial)+'，兩天後才入帳。第二週要回來點交。',x.site);
  }else streetNotice(s,h,'首週達標｜是否繼續','何秀蓮願把路標保留一週。可再出 2,400，或保留現金，不必續。');
 }
 if(e.k==='street-end'){
  if(!x.way)return;
  const q=x.stats[1],offer=STREET_OFFERS[x.way];
  const site=streetLeaseSite(s),amount=x.switchSite?STREET_SWITCH_PAY:offer.grant;
  const ok=site?x.firstOK&&x.check[1]&&streetSpace(s,site):x.second===true&&q.turns>=1&&q.units>=6;
  if(ok){streetDue(s,h,'second',amount);streetNotice(s,h,'街坊回來了','最後一筆已核定 '+streetMoney(amount)+'，兩天後才入帳；舊規則與場地回復。');}
  else streetNotice(s,h,'第二週未核定','沒有可領的第二筆。費用不退、已核定款和原營業帳照舊，回到一般營運。');
 }
}
if(typeof module!=='undefined')module.exports={STREET_START_DAY,STREET_CHECK,STREET_OFFERS,STREET_CONFIRM_FEE,STREET_SWITCH_FEE,STREET_SWITCH_PAY,streetLeaseSite,streetEligible,streetSpace,streetPhase,streetLock,streetAction,streetTag,streetVisitCount,streetIncome,streetClose,streetEvent};
