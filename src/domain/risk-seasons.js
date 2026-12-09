const FIRST_WEEK = 8;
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
  ['麵包坊寄單', 'bread', 'market', 'shop', 'office', '烤爐檢修', '交班前多一批要驗收'],
  ['固定班外送試辦', 'bread', 'shop', 'market', 'office', '協力車進廠', '客戶提早取貨'],
  ['點燈節烘焙協作', 'bread', 'park', 'market', 'office', '烤爐檢修', '節慶動線改成分批出貨'],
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
 const season = Math.floor((s.week - FIRST_WEEK) / WEEKS_PER_CYCLE) + 1;
 const act = (s.week - FIRST_WEEK) % WEEKS_PER_CYCLE;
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
 const target = 10 + 8 * level;
 return {season, act, level, name, places:[host,scout,responder,clerk], twist, needsSupply,
  due, overlap, inspectionFee, gain, target, reserve: 20 + level * 4, quality: ['試接','預付','雙到期','高額承諾','壓力上限'][level-1]};
}

export function seasonScene(s) {
 const c = riskSeason(s);
 const texts = [
  ['接下委託', '上一張單已經結清。這一輪是「'+c.name+'」：要留在熟悉的做法，還是把規模做大？有個變數要先記下：'+c.twist+'。'],
  ['確認備援與條款', '你剛接下「'+c.name+'」的'+(s.extension?.size==='full'?'整批':'小批')+'。我查到「'+c.twist+'」確實會影響同一筆單。今天只能優先處理'+(c.needsSupply?'備援運能或設備':'驗收與取貨條款')+'；也可以先留現金。'],
  ['交貨當天', '「'+c.name+'」碰上的就是前面查到的「'+c.twist+'」。'+(s.extension?.protected?'你的準備已生效，現在要決定是否照原量交。':'備援沒備好，想按量交就要臨時付費；也可以談縮量。')],
  ['回來對帳', '這是「'+c.name+'」的最後一張對帳單。'+(s.extension?.shipped==='full'?'貨已照量交付。':'你已談妥縮量交付。')+'先把早上的帳付掉，傍晚驗收才會收尾款。這一輪結清，才能再接下一筆。'],
 ];
 return [c.places[c.act], ...texts[c.act]];
}

export function seasonWindow(s, lab) {
 const c = riskSeason(s), w = s.week;
 const bills = [lab(c.due, '每週固定支出', w), ...s.bills.filter(x=>x.week===w)];
 if(c.act===1 && c.level>=2) bills.push(lab(4+c.level,'排程與場地付款・早上',w));
 if(c.act===2 && c.overlap) bills.push(lab(c.overlap,'同週到期的週轉箱使用費・早上',w));
 if(c.act===2 && s.extension?.size==='full' && c.level>=4) bills.push(lab(c.level+2,'整批額外裝卸費・早上',w));
 const late = [lab(c.gain,'當週基本收入・傍晚',w), ...s.receipts.filter(x=>x.week===w)];
 return { bills, late };
}

export function seasonDecisions(s, o, lab, money) {
 const c = riskSeason(s), w = s.week;
 const large = s.extension?.size==='full';
 const advance = 12+c.level*3;
 const prep = (large?5:2)+c.level;
 const emergency = (large?12:6)+c.level*(c.needsSupply?3:2);
 const fullPay = (large?53:26)+c.level*(large?8:4);
 const partialPay = (large?23:16)+c.level*(large?5:3);
 const hold = c.inspectionFee;
 if(c.act===0) return [
  o('season-small','先做小批次','今天先墊 '+money(4+c.level)+'，尾款少，但較容易換到交貨備援。',4+c.level,{seasonPatch:{size:'small'}}),
  o('season-full','承接整批','今天先墊 '+money(advance)+'；原量交貨最多收 '+money(fullPay)+'。'+(c.level>=2?'明早有場地費。':'')+(c.level>=4?'交貨一早還有額外裝卸費 '+money(c.level+2)+'。':''),advance,
   {seasonPatch:{size:'full'},...(c.level>=2?{future:lab(5+c.level,'整批訂貨尾款・早上',w+1)}:{})}),
 ];
 if(c.act===1) return [
  o('season-protect',c.needsSupply?'留一手備援':'先把改期及驗收寫進合約','今天付 '+money(prep)+'，下週照量交不必另付臨時費。',prep,{seasonPatch:{protected:true}}),
  o('season-cash','先留現金','今天不付。若下週要照原量交，臨時處理需 '+money(emergency)+'。',0,{seasonPatch:{protected:false}}),
 ];
 if(c.act===2) return [
  o('season-ship','照原量交','今天付 '+money(s.extension?.protected?0:emergency)+'，下週傍晚驗收收 '+money(fullPay)+'。'+(hold?'下週一早先付 '+money(hold)+' 驗收服務費。':''),s.extension?.protected?0:emergency,
   {billTrust:1,receive:lab(fullPay,c.name+'・原量尾款',w+1),...(hold?{future:lab(hold,'原量履約驗收服務費・早上',w+1)}:{}),seasonPatch:{shipped:'full'}}),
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
  '後續委託 '+c.season+'・壓力 '+c.level+'/5。這一季從議約、準備到交貨結帳，處理的都是「'+c.name+'」。',
  '已知變數：'+c.twist+'；不會在看過選項後重抽。',
  '每週早上付 '+money(c.due)+'，每週傍晚基本收入 '+money(c.gain)+'。'+(c.level>=2?'第 2 幕早上另付排程與場地費 '+money(4+c.level)+'。':''),
  ...(c.overlap?['第 3 幕早上先付週轉箱使用費 '+money(c.overlap)+'；照原量交時，第 4 幕先扣驗收服務費 '+money(c.inspectionFee)+'，傍晚才收尾款。']:[]),
  ...(c.level>=4?['整批訂單第 3 幕早上還要加付裝卸費 '+money(c.level+2)+'。']:[]),
  '季末挑戰：本季淨增加至少 '+money(c.target)+'，結算後保留至少 '+money(c.reserve)+'。未達標仍可在結清後繼續。'
 ];
}
