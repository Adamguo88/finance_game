'use strict';
const SHOP_CATEGORIES=[
 {id:'breakfast',label:'早餐',hint:'飯糰、蛋餅'},
 {id:'lunch',label:'午餐',hint:'雞腿便當、乾麵'},
 {id:'dinner',label:'晚餐',hint:'滷肉飯、魚湯套餐'},
 {id:'ingredients',label:'食材',hint:'早餐與宵夜攤的營業原料'}
];
// Prepared dishes are stock, not consumables. Prices are fictional game values.
const MEALS={
 riceball:{group:'breakfast',m:'am',name:'紫米飯糰',cost:520,price:820,hint:'紫米、菜脯與滷蛋。'},
 omelet:{group:'breakfast',m:'am',name:'起司蛋餅',cost:610,price:970,hint:'外皮煎得酥脆，夾一片起司。'},
 bento:{group:'lunch',m:'noon',name:'滷雞腿便當',cost:690,price:1050,hint:'雞腿、白飯和三樣家常菜。'},
 noodles:{group:'lunch',m:'noon',name:'麻醬乾麵',cost:490,price:780,hint:'一碗暖麵，淋上芝麻醬。'},
 rice:{group:'dinner',m:'dinner',name:'滷肉飯套餐',cost:680,price:1060,hint:'滷肉飯搭一碗青菜湯。'},
 fish:{group:'dinner',m:'dinner',name:'虱目魚湯套餐',cost:910,price:1380,hint:'魚湯配白飯與時蔬。'}
};
const PREPARED_BUY_MINUTES=15, PREPARED_BATCHES=[6,12];
function stockGroups(s,pick,key){
 const types=new Map();
 for(const b of s.stock.filter(x=>x.n>0&&x.exp>s.t&&pick(x)).sort((x,y)=>x.exp-y.exp)){
   const id=key(b);
   if(!types.has(id))types.set(id,{m:b.m,q:b.q||'basic',id:b.id,n:0,exp:b.exp});
   types.get(id).n+=b.n;
 }
 return [...types.values()];
}
const mealGroups=s=>stockGroups(s,b=>b.q==='ready',b=>b.id);
const ingredientGroups=s=>stockGroups(s,b=>b.q!=='ready',b=>b.m+':'+(b.q||'basic'));
function workItem(s){
 const step=s.shift?.step;
 return step===1?'麵包托盤':step===2?'已分裝的麵包':step===3?'差事交貨回執':null;
}
if(typeof module!=='undefined')module.exports={SHOP_CATEGORIES,MEALS,PREPARED_BUY_MINUTES,PREPARED_BATCHES,mealGroups,ingredientGroups,workItem};
