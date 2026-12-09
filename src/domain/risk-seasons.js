import {splitScene, splitDecisions, splitNotes, splitRouteResult} from './risk-split-route.js';
import {dayScene, dayDecisions, dayNotes, dayRouteResult} from './risk-day-route.js';

const FIRST_WEEK = 8;
export const careers={
 big:{title:'大單承攬',steps:['接單','備援','交貨','收款']},
 small:{title:'市集合夥',steps:['選貨','查證','交件','對帳']},
 day:{title:'麵包坊白班',steps:['排班','調度','交班','領薪']}
};
const WEEKS_PER_CYCLE = 4;
const ROLE_THEMES = {
 big: [
  ['商圈早餐配送', 'bread', 'shop', 'market', 'office', '烤爐檢修', '臨時加開取貨點'],
  ['山莊晨間團訂', 'bread', 'market', 'shop', 'office', '備料批次不足', '山莊改用分批驗收'],
  ['夜市預訂取貨', 'market', 'park', 'shop', 'office', '卸貨通道維修', '主辦方調整交貨時間'],
 ],
 small: [
  ['早市聯合預購', 'market', 'bread', 'shop', 'office', '協力車進廠', '攤位改成分時取貨'],
  ['溪畔外帶市集', 'park', 'market', 'shop', 'office', '冷藏週轉箱不足', '主辦方改分批驗收'],
  ['麵包坊聯合配送', 'bread', 'market', 'shop', 'office', '備料批次不足', '客戶提早取貨'],
 ],
 day: [
  ['麵包坊晨間班', 'bread', 'grocery', 'bread', 'office', '臨時有人請假', '早餐客人提早到'],
  ['社區廚房備餐班', 'bread', 'market', 'bread', 'office', '臨時少一位包裝工', '社區改到交班前取餐'],
  ['點燈節麵包班', 'bread', 'park', 'bread', 'office', '節慶人手改派一位', '攤友要提早來領貨'],
 ],
};

// 同一局的種子與簽下的職涯固定變數；每三季走遍該職涯的三個主題。
const mix = (seed, salt) => {
 let h = (seed ^ Math.imul(salt, 0x9e3779b9)) >>> 0;
 h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
 h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
 return (h ^ (h >>> 16)) >>> 0;
};

export function riskSeason(s) {
 const age=s.week-(s.campaign?1:FIRST_WEEK);
 const season = Math.floor(age / WEEKS_PER_CYCLE) + 1;
 const act = age % WEEKS_PER_CYCLE;
 // The older standalone eight-week challenge keeps its existing sandbox decisions.
 const route=s.campaign?(s.contract??'small'):null;
 const level = Math.min(5, season);
 const pool = ROLE_THEMES[s.contract] ?? ROLE_THEMES.small;
 const slot = (mix(s.seed, 7) + season - 1) % pool.length;
 const [name, host, scout, responder, clerk, supply, client] = pool[slot];
 const needsSupply = mix(s.seed, season) % 2 === 0;
 const twist = needsSupply ? supply : client;
 const due = 8 + level;
 const inspectionFee = level >= 3 ? 5 + level + (needsSupply?0:level) : 0;
 const overlap = level >= 3 ? 4 + level : 0;
 const gain = 15 + 2 * level;
 const target = route==='day'?9+5*level:route==='small'?9+7*level:10+8*level;
 const buyerReal=mix(s.seed,season+47)%3!==0;
 return {season, act, level, name, places:[host,scout,responder,clerk], twist, needsSupply, route,buyerReal,
  due, overlap, inspectionFee, gain, target, reserve: 20 + level * 4, quality: ['試接','預付','雙到期','高額承諾','壓力上限'][level-1]};
}

export function seasonScene(s) {
 const c = riskSeason(s);
 if(c.route==='small')return splitScene(s,c);
 if(c.route==='day')return dayScene(s,c);
 const intro=c.route==='big'&&c.season===1?'既然你願意做接單的人，宜君帶你見第一位客戶。':'上一張單已經結清。';
 const texts = [
  [c.route==='big'?'這張單，要接多少？':'接下委託', c.route==='big'
   ?intro+'「'+c.name+'」可以先試一小批，也可以整批接。兩種都還是你在承攬；差在墊多少錢、等多久才能收回。客戶另有一個變數：'+c.twist+'。'
   :intro+'這一輪是「'+c.name+'」：要留在熟悉的做法，還是把規模做大？有個變數要先記下：'+c.twist+'。'],
  ['確認備援與條款', '你剛接下「'+c.name+'」的'+(s.extension?.size==='full'?'整批':'小批')+'。我查到「'+c.twist+'」確實會影響同一筆單。今天只能優先處理'+(c.needsSupply?'備援運能或設備':'驗收與取貨條款')+'；也可以先留現金。'],
  ['交貨當天', '「'+c.name+'」碰上的就是前面查到的「'+c.twist+'」。'+(s.extension?.protected?'你的準備已生效，現在要決定是否照原量交。':'備援沒備好，想按量交就要臨時付費；也可以談縮量。')],
  ['回來對帳', '這是「'+c.name+'」的最後一張對帳單。'+(s.extension?.shipped==='full'?'貨已照量交付。':s.extension?.shipped==='staged'?'你已收第一段貨款，這是剩下的尾款。':'你已談妥縮量交付。')+'先把早上的帳付掉，傍晚驗收才會收尾款。這一輪結清，才能再接下一筆。'],
 ];
 return [c.places[c.act], ...texts[c.act]];
}

export function seasonWindow(s, lab) {
 const c = riskSeason(s), w = s.week;
 const bills = [lab(c.due, '每週固定支出', w), ...s.bills.filter(x=>x.week===w)];
 if(c.act===1 && c.level>=2) bills.push(lab(4+c.level,c.route==='day'?'通勤月票續費・早上':c.route==='small'?'共同集貨場租・早上':'排程與場地付款・早上',w));
 if(c.act===2 && c.overlap) bills.push(lab(c.overlap,c.route==='day'?'本週家庭帳單加期款・早上':c.route==='small'?'共同包材帳款・早上':'同週到期的週轉箱使用費・早上',w));
 if(c.act===2){
  const handling=bulkTerms(c,s.extension?.size).handling;
  if(handling)bills.push(lab(handling,'整批額外裝卸費・早上',w));
 }
 const late = [lab(c.gain,'當週基本收入・傍晚',w), ...s.receipts.filter(x=>x.week===w)];
 return { bills, late };
}

// Order labels and settlement use the same terms; at offer time calculate each size separately.
function bulkTerms(c,size){
 const large=size==='full',level=c.level;
 return {
  cost:large?12+level*3:4+level,
  prep:(large?5:2)+level,
  emergency:(large?12:6)+level*(c.needsSupply?3:2),
  fullPay:(large?53:26)+level*(large?8:4),
  partialPay:(large?23:16)+level*(large?5:3),
  nextWeek:large&&level>=2?5+level:0,
  handling:large&&level>=4?level+2:0,
 };
}
export function seasonDecisions(s, o, lab, money) {
 const c = riskSeason(s), w = s.week;
 if(c.route==='small')return splitDecisions(s,c,o,lab,money);
 if(c.route==='day')return dayDecisions(s,c,o,lab,money);
 const {prep,emergency,fullPay,partialPay}=bulkTerms(c,s.extension?.size);
 const hold = c.inspectionFee;
 if(c.act===0) return [
  ['small','先試做小批','先留多一點現金，後續備援成本也較低。'],
  ['full','接下整批','要墊更多，按量交貨後才有較大收入。'],
 ].map(([size,name,tag])=>{
  const t=bulkTerms(c,size), payWeek=w+3;
  const extra=(t.nextWeek?'第 '+(w+2)+' 週早上另付訂貨尾款 '+money(t.nextWeek)+'。':'')+(t.handling?'第 '+(w+3)+' 週早上另付裝卸費 '+money(t.handling)+'。':'');
  const order={size,cost:t.cost,fullPay:t.fullPay,payWeek,note:tag,extra};
  return o('season-'+size,name,'本週墊 '+money(t.cost)+'；照原量驗收，第 '+(payWeek+1)+' 週傍晚收 '+money(t.fullPay)+'。'+extra,t.cost,
   {order,seasonPatch:{size},...(t.nextWeek?{future:lab(t.nextWeek,'整批訂貨尾款・早上',w+1)}:{})});
 });
 if(c.act===1) return [
  o('season-protect',c.route==='big'?(c.needsSupply?'留備援，請宜君把驗收寫下來':'請宜君把改期及驗收寫下來'):c.needsSupply?'留一手備援':'先把改期及驗收寫進合約','今天付 '+money(prep)+'，下週照量交不必另付臨時費。'+(c.route==='big'?'有書面條款才能談提早收一部分。':''),prep,{seasonPatch:{protected:true}}),
  o('season-cash','先留現金','今天不付。若下週要照原量交，臨時處理需 '+money(emergency)+'。',0,{seasonPatch:{protected:false}}),
 ];
 if(c.act===2) return [
  o('season-ship','照原量交','今天付 '+money(s.extension?.protected?0:emergency)+'，下週傍晚驗收收 '+money(fullPay)+'。'+(hold?'下週一早先付 '+money(hold)+' 驗收服務費。':''),s.extension?.protected?0:emergency,
   {billTrust:1,receive:lab(fullPay,c.name+'・原量尾款',w+1),...(hold?{future:lab(hold,'原量履約驗收服務費・早上',w+1)}:{}),seasonPatch:{shipped:'full'}}),
  ...(c.route==='big'?[o('bulk-staged','用書面條款換早一筆現金',
   '按原量交貨，本週傍晚先收 '+money(12+2*c.level)+'，下週傍晚再收 '+money(fullPay-20-3*c.level)+'。總回款少 '+money(8+c.level)+'，不用另付驗收服務費。',0,
   {requires:!s.extension?.protected?'你沒有確認備援或取得條款，不能要求先付款。':'',earn:12+2*c.level,
    receive:lab(fullPay-20-3*c.level,c.name+'・分次尾款',w+1),billTrust:1,seasonPatch:{shipped:'staged'}})]:[]),
  o('season-scale','談妥縮量交件','今天不再墊錢，下一週傍晚收 '+money(partialPay)+'，不另付驗收服務費。',0,{receive:lab(partialPay,c.name+'・縮量尾款',w+1),seasonPatch:{shipped:'partial'}}),
 ];
 return [
  o('season-close','結清這筆單','不再墊錢，收妥尾款看這一季的結果。'),
  o('season-support','願意出一筆共同維護費','傍晚結算後拿 '+money(2+c.level)+' 支援共用設備，信任 +1。',2+c.level,{billTrust:1}),
 ];
}

export function seasonOutline(s, money) {
 const c = riskSeason(s);
 return [
  (c.route?careers[c.route].title:'後續委託')+' '+c.season+'・壓力 '+c.level+'/5。這一章處理的是「'+c.name+'」。',
  '已知變數：'+c.twist+'；不會在看過選項後重抽。',
  '每週早上付 '+money(c.due)+'，每週傍晚基本收入 '+money(c.gain)+'。'+(c.level>=2?'第 2 幕早上另付'+(c.route==='day'?'月票':c.route==='small'?'集貨場租':'場地費')+' '+money(4+c.level)+'。':''),
  ...(c.overlap?['第 3 幕早上另付'+(c.route==='day'?'一筆家庭帳單':c.route==='small'?'共同包材款':'週轉箱費')+' '+money(c.overlap)+'。'+(!c.route||c.route==='big'?'照原量、一次結款時，第 4 幕先扣驗收服務費 '+money(c.inspectionFee)+'，傍晚才收尾款。':'')]:[]),
  ...(c.level>=4&&(!c.route||c.route==='big')?['整批訂單第 3 幕早上還要加付裝卸費 '+money(c.level+2)+'。']:[]),
  ...(c.route==='small'?splitNotes(s,c,money):c.route==='day'?dayNotes(s,c,money):[]),
  '季末挑戰：本季淨增加至少 '+money(c.target)+'，結算後保留至少 '+money(c.reserve)+'。未達標仍可在結清後繼續。'
 ];
}

export function seasonResult(s,c){
 if(c.route==='small')return splitRouteResult(s);
 if(c.route==='day')return dayRouteResult(s);
 return s.extension?.shipped==='full'?'原量交付':s.extension?.shipped==='staged'?'原量交貨，分兩次收款':'縮量交付';
}
