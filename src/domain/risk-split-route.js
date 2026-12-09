// The joint stall earns staged receipts, but a second buyer is not cash until checked.
export const seenBuyer = s => s.extension?.buyerChecked === true;
export const metBuyer = s => s.extension?.lane === 'buyer';

export function splitDecisions(s,c,o,lab,money){
 const w=s.week,l=c.level,checked=seenBuyer(s),buyer=metBuyer(s),first=10+2*l;
 const cost=checked?2+l:4+l+(c.needsSupply?l:0);
 const tail=19+4*l+(s.extension?.firstNote?0:first);
 const extraCost=10+2*l;
 if(c.act===0)return [
  o('split-local','照約接鄰店的兩次取貨','現在付備料 '+money(3+l)+'，兩批的驗收和收款分開，可先拿第一期。',3+l,{seasonPatch:{lane:'local'}}),
  o('split-buyer','保留原單，留名額給新買家','今天備料 '+money(3+l)+'。若加單是真的，會有較高尾款；未查證的承諾還不是收入。',3+l,{seasonPatch:{lane:'buyer'}}),
 ];
 if(c.act===1)return [
  o('split-verify',buyer?'核對買家，再收第一批':'去拿第一批的簽收單',
   '放棄搬貨班，付 '+money(2+l)+' 跑一趟，原單第一期 '+money(first)+' 這週傍晚入帳；第二批不必重做驗收。'+(buyer?'同時確認加單買家身分。':''),2+l,
   {earn:first,seasonPatch:{firstNote:true,buyerChecked:buyer,documented:true}}),
  o('split-work','先去搬貨，原單一併結','今天傍晚領 '+money(5+l)+'。第一期與尾款一起延到最後；如果接洽加單，這時仍不知道對方真偽。',0,{earn:5+l,seasonPatch:{documented:false}}),
 ];
 if(c.act===2)return [
  o('split-deliver','照原約送第二批','付 '+money(cost)+' 運送及驗收費。第 '+(w+2)+' 週傍晚收 '+money(tail)+'，不接未確認的加單。',cost,
   {billTrust:1,receive:{...lab(tail,c.name+'・已驗收原單結款',w+1),factorable:true},seasonPatch:{result:'original'}}),
  ...(buyer?[o('split-extra','先付費用，連同加單一起送','含原單運送，本週共付 '+money(cost+extraCost)+'（加單費 '+money(extraCost)+'）；下週傍晚收 '+money(tail)+' 原單款'+
     (checked&&c.buyerReal?'，再收已確認的 '+money(23+4*l)+' 加單款。':'。若加單是假的，會損失這筆加單費。'),cost+extraCost,
     {requires:checked&&!c.buyerReal?'已確認簽收人對不上；這筆加單不成立。':'',
      receive:lab(tail+(c.buyerReal?23+4*l:0),c.name+'・實際交件款',w+1),
      billTrust:c.buyerReal?1:0,seasonPatch:{result:c.buyerReal?'extra':'scam'}})]:[]),
  o('split-reduce','談妥少送一些','這次不用再墊，最後傍晚收 '+money(12+2*l+(s.extension?.firstNote?0:first))+'。',0,
   {receive:lab(12+2*l+(s.extension?.firstNote?0:first),c.name+'・縮量結款',w+1),seasonPatch:{result:'reduced'}}),
 ];
 return [
  o('split-close','核對這次收到的錢','結清這一批，不再加新費用。'),
  o('split-share-record','把收貨人和驗收紀錄留給小岑','整理這筆交貨紀錄，成本 '+money(2+l)+'，信任 +1。',2+l,{billTrust:1}),
 ];
}

export function splitNotes(s,c,money){
 return [
  '第一批可在第 2 幕核對簽收，當週傍晚收 '+money(10+2*c.level)+'；跳過則併入最後結帳，不能重複拿。',
  '加單的訊息不是已驗收應收款。沒有查證也能冒險接單，但對方未到會損失先付的費用。'
 ];
}
export function splitRouteResult(s){
 return {scam:'原單交完，加單費打了水漂',extra:'兩段驗收完成，額外加單也結清',original:'分批交件，原單結清',reduced:'與鄰店談妥縮量止損'}[s.extension?.result]??'分批委託結清';
}
