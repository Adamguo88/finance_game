// Lower bound: allow all decisions at ample cash and vary chapter conditions independently.
const R=require('../src/domain/risk.js').default;
for(const route of ['bulk','split','day']){
 let initial=R.commit(R.startCampaign('clear','steady',0),'career-'+route);
 let cashByFavor=new Map([[0,initial.cash]]);
 const floors=[];
 for(let level=1;level<=7;level++){
  const w=1+(level-1)*4;
  const min={cushion:Infinity, net:Infinity,end:Infinity};
  const nextCashByFavor=new Map();
  const variants=new Map();
  for(let seed=0;seed<256;seed++){
   const c=R.riskSeason({...initial,seed,week:w});
   variants.set([c.name,c.needsSupply,c.buyerReal].join('|'),seed);
  }
  for(const [favor,cash] of cashByFavor)for(const seed of variants.values()){
   const entry={...initial,seed,week:w,jobFavor:favor,cash:1000,extension:{openCash:1000}};
   const walk=(s,p=[])=>{
    if(p.length===4){
     min.net=Math.min(min.net,s.cash-1000);
     const bounded=s.cash-1000+cash;
     min.end=Math.min(min.end,bounded);
     const f=s.jobFavor;
     if(bounded<(nextCashByFavor.get(f)??Infinity))nextCashByFavor.set(f,bounded);
     return;
    }
    const pay=R.windowOf(s);
    if(s.cash-1000+cash-pay.need<min.cushion){min.cushion=s.cash-1000+cash-pay.need;min.trail=p;min.seed=seed;}
    const inc=R.decisions(s).map(x=>[R.commit(s,x.id),x.id]).filter(([n])=>!!n);
    for(const [n,id] of inc)walk(n,[...p,id]);
   };
   walk(entry);
  }
  floors.push({...min,variants:variants.size});
  cashByFavor=nextCashByFavor;
 }
 console.log(route, floors);
}
