
const mod = (function(){
const make=(id,name,phase,stops)=>[id,{name,phase,stops}];
const step=(spot,task,line,choices)=>({spot,task,line,choices});
const opt=(id,label,cost=0,income=0,flag=null)=>({id,label,cost,income,flag});
const tales=Object.fromEntries([
 make('toolbox','果園的舊工具箱',0,[
  step('orchard','讀工寮留下的字條','字條上寫著：「阿哲，這箱是你爸爸留下的扳手，雨水快淹到門檻了。」箱蓋沒有上鎖，旁邊還留了一袋備用燈泡。',[opt('carry','先把工具箱拿去修車行，再問他。')]),
  step('shop','把刻著姓氏的工具箱帶給阿哲','阿哲用拇指擦掉箱蓋上的泥。「還以為搬家時早丟了。你倘若要拿修車折抵，這次我可以少收；你已修好的話，我就直接退給你。」',[opt('tip','收下 NT$3,000 折抵款。',0,3000),opt('bulbs','錢先不用，借我留著那袋燈泡。',0,0,'bulbs')])]),
 make('basket','兩籃不能淋雨的橘子',0,[
  step('orchard','讀果農留下的託付','「這兩籃要給小岑，別弄濕。只要交到他手上，果園會付一次運費。」你想起早市沒有長雨棚。',[opt('carry','把果籃交給早市的小岑。')]),
  step('market','到早市交橘子','「你是替果園送來的？新攤位少一輛推車，但我可以先借你公用的。或者這次照約定拿現金。」',[opt('tip','收下這次運費 NT$3,200。',0,3200),opt('cart','借推車，點燈節也許用得到。',0,0,'cart')])]),
 make('rentnote','沒貼郵票的信',0,[
  step('home','找林姨問寄不出去的信','「這是屋況通知，阿哲上個月借過抽水機，但我這幾天走不到他那裡。你能幫我帶過去嗎？」',[opt('carry','先帶信過去，順便問抽水機。')]),
  step('shop','向阿哲確認抽水機的位置','「抽水機在後門，我自己送過去。你先把時間寫在紙上，讓林姨知道我不會又忘記。」',[opt('receipt','把修車行的回信帶回去。')]),
  step('home','把確定的時間回報給林姨','林姨看完紙條，把先前為搬運預留的信封翻過來。「原來不是東西丟了，只是我們彼此都等著問。你要收跑腿費，還是把備用品留下？」',[opt('fee','收下跑腿費 NT$2,500。',0,2500),opt('spare','留下當晚沒用到的備用燈泡。',0,0,'bulbs')])]),
 make('orderbook','先寫名字，再買麵包',0,[
  step('bread','問宜君窗邊那本簽名冊','「雨一大，會路過的顧客變少。但早市的人願意先登記。你能替我問到底要留幾份嗎？」',[opt('carry','到早市問小岑，有多少人真的要訂。')]),
  step('market','向小岑收齊預訂名單','「鄰居確定要十二份。要我按工錢付給你，還是把這批登記留給你在點燈節用？」',[opt('fee','收聯絡費 NT$2,800。',0,2800),opt('pledge','留下已確認的預訂名單。',0,0,'pledge')])]),
 make('bridgewatch','量水位的人沒回來',1,[
  step('park','問孟叔手上的巡橋簿','「下游的木橋還能走，但要先找上次的安全記號。我腿不好，你願意去看一下橋頭的刻度嗎？」',[opt('carry','去下游木橋，看哪邊還能過。')]),
  step('bridge','檢查橋頭的水位記號','你找到一條高於水線的舊巡查路。橋頭志工託你把記號告訴孟叔。',[opt('mark','把巡查路標抄下來，回河畔公園。')]),
  step('park','回報巡查結果','孟叔把路標貼回公用地圖。「這樣就不用只靠猜了。你可以自己留一份，或領今天巡橋的工錢。」',[opt('route','保留便道資訊。',0,0,'route'),opt('fee','領巡橋工錢 NT$3,500。',0,3500)])]),
 make('lanterncase','燈罩不是一次性的',1,[
  step('park','跟孟叔核對燈罩名單','「公園剩下的燈罩少兩個。林姨以前做過紙燈，家裡應該還有沒破的。能幫我去問嗎？」',[opt('carry','去林姨家，看看能不能借舊燈罩。')]),
  step('home','和林姨一起找可用的舊燈罩','「好的罩子留在樓梯下面。你可以先借走全組，或用活動補貼跑一趟雜貨店。」',[opt('bulb','借走整組工具和燈泡，不另外添置。',0,0,'bulbs'),opt('supply','跑一趟採買，扣掉材料最後領 NT$3,600。',0,3600)])]),
 make('rainroute','從河堤看不見的人',1,[
  step('lookout','讀河堤觀景台上的疏散告示','有人用粉筆寫了兩條路，一條到麵包店、一條到早市。轉角原本有推車，可能被帶回去避雨了。',[opt('carry','到早市問小岑，能不能借推車。')]),
  step('market','在早市找到搬貨工具','「你找到那條便道啦。推車可以先借，或者你幫我把兩桶油搬回屋裡，我照工時付。」',[opt('cart','借推車給點燈節用。',0,0,'cart'),opt('fee','做搬貨短工，領 NT$4,200。',0,4200)])]),
 make('bakerygift','留給沒來得及報名的人',1,[
  step('bread','找宜君問櫃檯旁的空紙袋','「有幾位住戶不會網路報名，今晚想來買。你能去告示板把取貨時段貼上，不要讓大家撲空嗎？」',[opt('carry','去觀景台張貼取貨時間。')]),
  step('lookout','把取貨通知貼上河堤告示板','看夕陽的人陸續來問，已經有人寫下份數。宜君的紙袋裡另外放了工錢。',[opt('pledge','把確定會來的名單留存，點燈節用得到。',0,0,'pledge'),opt('fee','按約定取 NT$3,400 工錢。',0,3400)])])
]);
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
