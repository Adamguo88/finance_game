import {tales} from '../content/quests/story-side.js';


const mod = (function(){
function newSide(s,random=Math.random,recent=[]){
 const offers=[];
 for(const phase of [0,1]){
  const group=Object.keys(tales).filter(id=>tales[id].phase===phase);
  for(let i=0;i<2;i++){
   const valid=group.filter(id=>!offers.includes(id));
   const fresh=valid.filter(id=>!recent.includes(id));const bag=fresh.length?fresh:valid;
   offers.push(bag[Math.min(bag.length-1,Math.floor(random()*bag.length))]);
  }
 }
 return {...s,side:{offers,progress:{}},flags:{}};
}
function visible(s,phase){
 return (s.side?.offers||[]).filter(id=>s.step!=='finish'&&tales[id].phase<=phase&&stage(s,id)<tales[id].stops.length)
 .map(id=>({id,name:tales[id].name,stage:stage(s,id),...tales[id].stops[stage(s,id)]}));
}
const stage=(s,id)=>s.side?.progress[id]||0;
const done=s=>(s.side?.offers||[]).filter(id=>stage(s,id)===tales[id].stops.length);
function quote(s,id,key,place,phase){
 const t=visible(s,phase).find(x=>x.id===id&&x.spot===place);
 const o=t?.choices.find(x=>x.id===key);if(!o)return null;
 return {...o,cash:s.cash+o.income-o.cost,debt:s.debt,expense:o.cost,can:s.cash+o.income>=o.cost,task:t.task};
}
function apply(s,id,key,place,phase){
 const p=quote(s,id,key,place,phase);if(!p?.can)return null;
 const current=stage(s,id)+1,finished=current===tales[id].stops.length;
 return {...s,cash:p.cash,expense:p.expense,income:p.income,
  side:{...s.side,progress:{...s.side.progress,[id]:current}},
  flags:p.flag?{...s.flags,[p.flag]:true}:s.flags,
  ledger:[...s.ledger,...(p.income?[[tales[id].name+'・報酬',p.income]]:[]),...(p.cost?[[tales[id].name+'・支出',-p.cost]]:[])],
  journal:[...s.journal,(finished?'完成支線：':'接到支線：')+tales[id].name+'。'+(finished?p.label:tales[id].stops[current].task+'。')]};
}
const api={tales,newSide,visible,done,quote,apply};
return api;
})();

export default mod;
