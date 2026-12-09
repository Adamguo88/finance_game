import {formatMoney as nt} from './money.js';
// MKT-CB: a seeded five-scene bakery assignment. Only the disruption changes; the contract persists.
const defaultTerms={track:null,prepared:false,resolved:false,bonus:0};
const scenes=['接班','備料','變局','交件','結薪'];
const kindNames={oven:'老烤爐不穩',rush:'早餐單改班車'};
const offer=(id,title,desc,reason='')=>({id,title,desc,reason});
const mix=(seed,index)=>{
 let h=(seed^Math.imul(index+1,2654435761))>>>0;
 h=Math.imul(h^(h>>>16),2246822507)>>>0;
 return (h^(h>>>13))>>>0;
};
export function bakeryArc(s){
 if(s.profile!=='steady'||!s.bakeryStart||s.round<s.bakeryStart)return null;
 const offset=s.round-s.bakeryStart,index=Math.floor(offset/5),step=offset%5+1;
 const key=s.bakeryStart+index*5,kind=mix(s.seed,index)%2?'oven':'rush';
 const state=s.bakeryTerm?.key===key?s.bakeryTerm:defaultTerms;
 return {key,index,step,kind,steps:scenes,topic:'天亮前的第一爐',turn:kindNames[kind],
  cost:kind==='oven'?1700:1300,
  ...state};
}
// Routing is independent of the line the character delivers.
export function bakeryHost(arc, checkpoint){
 if(checkpoint)return 'bread';
 if(arc.step===2)return 'grocery';
 if(arc.step===3)return arc.kind==='oven'?'shop':'market';
 return 'bread';
}

export function bakeryActions(s,at){
 const a=bakeryArc(s);
 if(!a||s.nextCheckpoint||s.ended||s.business||at!==bakeryHost(a,s.nextCheckpoint))return [];
 if(a.step===1&&!a.track)return [
  offer('takeLead','接下這一批帶班','使用本週一個工作時段，不立即領錢；按交接進度才可領帶班獎金。'),
  offer('stayStaff','留在固定班，不接帶班','不墊備援費、不拿帶班獎金，也保留本週的短班選項。')
 ];
 if(a.step===2&&a.track==='lead')return [
  offer('prepBakery','預留 '+(a.kind==='oven'?'備用烤爐':'提早交接的人手'),'現在付 800，對應交接單上的風險，使用本週工作時段。',s.cash<800?'現金不足。':'')
 ];
 if(a.step===3&&a.track==='lead'&&!a.prepared)return [
  offer('fixBakery','臨時補救，保住整批出貨','現在付 '+nt(a.cost)+'；不補救也可縮量，不會提前判輸。',s.cash<a.cost?'現金不足。':'')
 ];
 if(a.step===4&&a.track==='lead'&&!a.bonus){
  const bonus=a.prepared||a.resolved?4500:2000;
  return [offer('handBakery',bonus===4500?'確認整批交件':'確認縮量交件','下週傍晚收 '+nt(bonus)+' 帶班獎金。確認才列入收款承諾。')];
 }
 return [];
}
export function bakeryApply(s,id,write,note,pushInvoice){
 const a=bakeryArc(s);if(!a)return null;
 const patch=(fields,business=id)=>({...s,business,bakeryTerm:{key:a.key,track:a.track,prepared:a.prepared,resolved:a.resolved,bonus:a.bonus,...fields}});
 if(id==='takeLead')return note(patch({track:'lead'}),'宜君把早餐團訂這一班的交接單交給你。');
 if(id==='stayStaff')return note(patch({track:'staff'},s.business),'你保留固定班，沒有接下本期帶班。');
 if(id==='prepBakery')return note(write(patch({prepared:true}),'麵包坊備援預留',-800),'你依同一張交接單留了備援。');
 if(id==='fixBakery')return note(write(patch({resolved:true}),'帶班臨時補救',-a.cost),'你付了臨時補救費，保留原出貨量。');
 if(id==='handBakery'){
  const bonus=a.prepared||a.resolved?4500:2000;
  return note(pushInvoice(patch({bonus}),{label:'帶班獎金',due:s.round+1,amount:bonus,kind:'bakery',arcKey:a.key}),'你把確認的交件量寫進班表，獎金列在下週傍晚。');
 }
 return null;
}
