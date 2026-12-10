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
 fish:{group:'dinner',m:'dinner',name:'虱目魚湯套餐',cost:910,price:1380,hint:'魚湯配白飯與時蔬。'},
 deskRice:{m:'pm',name:'蔥油雞飯小碗',cost:560,price:960,planOnly:true,icon:'rice',hint:'宵夜配菜簿可進貨，熟食不算自吃。'},
 deskSoup:{m:'pm',name:'麻油雞腿湯組',cost:860,price:1420,planOnly:true,icon:'fish',hint:'宵夜招牌，拆成兩道仍是同一份。'},
 seasonRice:{m:'am',name:'香菇栗子飯糰',cost:610,price:1310,special:true,icon:'riceball',hint:'小農限定。僅售公告餐班。'},
 seasonLunch:{m:'noon',name:'山芹鹽麴雞便當',cost:770,price:1490,special:true,icon:'bento',hint:'小農限定。僅售公告餐班。'},
 seasonFish:{m:'dinner',name:'山椒清蒸魚套餐',cost:880,price:1590,special:true,icon:'fish',hint:'小農限定。僅售公告餐班。'},
 seasonSoup:{m:'pm',name:'蘿蔔胡椒湯組',cost:790,price:1460,special:true,icon:'rice',hint:'小農限定。僅售公告餐班。'},
 commuter:{group:'breakfast',m:'am',name:'通勤飯糰',cost:700,price:1050,contract:true,hint:'合作限定。只在 06:30–08:00 賣給通勤客，10:00 報廢。'}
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
