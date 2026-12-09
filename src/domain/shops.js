import {formatMoney} from './money.js';

// Map actor IDs to inventory IDs. 阿秀 sells the legacy market inventory.
export const vendorAt = Object.freeze({grocery:'market',dealer:'dealer',office:'office'});
const mod = (function(){
 const plot={x:13,y:19,w:4,h:2};
 const bay={x:21,y:8};
 const events={
  lamp:['露營掛燈',2400,'market','備用照明，能在點燈節故障時直接替換。','bulbs'],
  trolley:['折疊推車',4500,'market','走路也能搬貨，橋道改運時不用另請車。','cart'],
  title:['河畔宅地',8000,'office','買地後取得河西的地塊，可選一種屋型施工。',null],
  timber:['溪邊木屋',11000,'office','在已買的地上蓋一間木屋。完工後可走到自家門口。',null],
  tile:['磚瓦小宅',14500,'office','在已買的地上蓋一間磚瓦小宅，屋型會顯示在地圖。',null],
  prefab:['河畔成屋',20500,'office','一次買下地和成屋，房子隨即出現在地圖。',null],
  pickup:['二手小貨車',19000,'dealer','買下後停在店外，上車後可沿街道和橋面行駛。',null]
 };
 const newAssets=s=>({...s,estate:{plot:false,house:null,car:false,items:[]}});
 function reserve(s){return s.step==='homeward'||s.step==='finish'||s.step==='light'?s.debt:Math.max(8000,s.debt+1000);}
 function why(s,id){
  const e=events[id];if(!e)return '此商品不存在。';
  const a=s.estate;
  if(s.step==='finish')return '本局已結算。';
  if(id==='title'&&a.plot)return '這塊地已經買過了。';
  if((id==='timber'||id==='tile')&&!a.plot)return '要先買宅地才能蓋房。';
  if((id==='timber'||id==='tile')&&a.house)return '地上已經有一間房子。';
  if(id==='prefab'&&a.plot)return '已買這塊地，可以直接選屋型施工。';
  if(id==='pickup'&&a.car)return '已經有一輛小貨車。';
  if(e[4]&&s.flags[e[4]])return '已經有對應的道具或備品。';
  if(s.cash-e[1]<reserve(s))return '現金不夠。這局至少保留 '+formatMoney(reserve(s))+' 支付已知開銷。';
  return '';
 }
 function goods(s,shop){
  return Object.keys(events).filter(id=>events[id][2]===shop).map(id=>{
   const [name,cost,,desc]=events[id];return {id,name,cost,desc,reason:why(s,id)};
  });
 }
 function quote(s,id,shop){
  const item=goods(s,shop).find(x=>x.id===id);if(!item)return null;
  return {...item,cash:s.cash-item.cost,expense:item.cost,income:0,debt:s.debt,can:!item.reason};
 }
 function buy(s,id,shop){
  const p=quote(s,id,shop);if(!p?.can)return null;
  const a={...s.estate,items:[...s.estate.items]};
  let flags={...s.flags};
  if(id==='title')a.plot=true;
  if(id==='timber'||id==='tile')a.house=id;
  if(id==='prefab'){a.plot=true;a.house='tile';}
  if(id==='pickup'){a.car=true;flags.cart=true;}
  if(events[id][4]){a.items.push(id);flags[events[id][4]]=true;}
  return {...s,estate:a,flags,cash:p.cash,expense:p.expense,income:0,
   ledger:[...s.ledger,[p.name+'・付款',-p.cost]],journal:[...s.journal,'商店交易：'+p.name+'，'+formatMoney(p.cost)+'。']};
 }
 const names=s=>[
 ...(s.estate.plot?['河畔宅地']:[]),...(s.estate.house?[s.estate.house==='tile'?'磚瓦小宅':'溪邊木屋']:[]),
 ...(s.estate.car?['二手小貨車']:[]),...s.estate.items.map(id=>events[id][0])
 ];
 const api={plot,bay,newAssets,goods,quote,buy,names,reserve};
 return api;
})();

export default mod;
