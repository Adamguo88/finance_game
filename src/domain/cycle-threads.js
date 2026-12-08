// Market episodes within the same five-week term share a subject and a compatible pressure pool.
const tracks={
 venue:{topic:'留住夜市的那個位置',steps:['看位','查表','談條件','履約','收攤'],pressures:['margin','rent'],
  beats:['這一季圍繞同一張攤位表，從人潮最旺的時間談起。','先查到時段或設備費是哪一方改的，再談互換。','要留位置、出讓，或換一個不必跟人搶的檔期？','把前面簽的排程守完；不要用別人的人潮當自己一定有的營收。','最後把這一季的攤位成本、失去的量和實收攤開。']},
 delivery:{topic:'把這一批貨交到最後',steps:['接件','排車','改道','點收','結案'],pressures:['truck','overlap'],
  beats:['這一季把同一批貨從詢價一路追到收款。','先看車班與已答應的交件時段會不會撞。','臨時改道或換班，變的是做法，不是你原先答應過的事。','點收之後，才開始確認現金哪天能到。','這一批送完了，現在把搬運費和尾款放在同一張帳上。']},
 partner:{topic:'這張帳要兩邊都點頭',steps:['合計','對帳','重談','分款','簽收'],pressures:['rent','overlap'],
  beats:['這一季要看誰先墊、誰出時間，而不是先猜能分多少。','把各自答應負擔的成本和工時寫清楚。','有人想改分工；你可以接受、重談，也可以按原約做。','先確認到期支出，再看你真的分到的收入。','這次合作的帳先結清，還沒付的約定帶到下一段。']}
};
const path=['venue','delivery','partner'];
export function marketThread(s,{previous=false}={}){
 const round=s.round-(previous?1:0);
 if(round<=5)return {topic:'五張沒有說完的收據',steps:['舊帳','對貨','留裝備','談分潤','收簿'],step:Math.max(1,round),label:'前面的選擇會寫進後一幕的條件。'};
 const term=Math.floor((round-6)/5),index=(round-6)%5;
 const id=term===0?'venue':path[((s.seed>>>8)+term+(s.profile==='coop'?1:0))%path.length];
 const x=tracks[id];
 return {key:term,topic:x.topic,steps:x.steps,step:index+1,label:x.beats[index],pressures:x.pressures};
}
