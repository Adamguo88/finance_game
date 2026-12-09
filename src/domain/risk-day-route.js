// Fixed day-shift branch: no stock purchase, delivery receivable, or refinancing.
const chapter = s => s.extension ?? {};
const placeNames = {
 bread:'麵包店', grocery:'檐下雜貨舖', market:'溪谷早市', office:'地政站',
 shop:'修車行', park:'河畔公園', home:'家門口'
};
const names = {
 train:'先把這個時段留給訓練', overtime:'接排班前的加班', regular:'照固定時數下班',
 trained:'用訓練資格補班', peer:'和同事各接一半', favor:'請之前的同事還一次人情', normal:'照原排班，不接臨時缺',
 certified:'做完兩人覆核，送出交接紀錄', standard:'走標準交接，不加班覆核', urgent:'接受最後一個臨時班',
 end:'完成結算，保住原班', help:'留時間幫接班人熟悉流程', closeExtra:'接一個收班短班'
};
const role = c => c.name.includes('廚') ? '備餐與分餐' : /節|假|市集/.test(c.name) ? '出爐與取貨' : '備料與烤台';
const coached = e => e.dayCoverage === 'trained' || e.dayCoverage === 'peer' || e.dayCoverage === 'favor';
const plural = e => e.dayCoverage === 'peer' || e.dayCoverage === 'trained';
const bill = c => 2 + c.level;
const overtime = c => 4 + c.level;
const coverPay = c => 7 + 2 * c.level;
const peerPay = c => 4 + c.level + (c.needsSupply ? 1 : 0);
const handoffCost = c => 1 + c.level;
const certifiedPay = c => 8 + 2 * c.level;
const plainPay = c => 3 + c.level;
const helpCost = c => 2 + Math.floor(c.level / 2);

export function dayScene(s, c) {
 const e = chapter(s), places = c.places ?? ['bread','market','bread','office'];
 const actions = c.needsSupply ? '換用可用工作台，按新流程重排班' : '配合取件時段，把交班時間往前移';
 const messages = [
  ['排班表上只剩一格', '這一輪是「'+c.name+'」。你照原班領薪；多出來的一格可以練'+role(c)+'、拿加班費，或保留彈性。這週已知道「'+c.twist+'」，下一幕會影響補班。'],
  ['有一個班缺了人', '「'+c.twist+'」來了，店裡要'+actions+'。'+(e.dayPlan === 'train'?'你練過新的流程，能獨自補這一班。':e.dayPlan === 'overtime'?'上次的額外加班已結算，這次的臨時安排和你已排的時段撞了。':'你還留著機動時段，可以和熟手搭班。')],
  ['最後一班怎麼交接', coached(e)?'臨時班補上了。下個人得接著你排好的流程工作；完整覆核會花時間，也有明確的延後津貼。':'前一幕保住了原班，臨時缺留給值班主管。今天可以照表交接或再接一個付費的臨時班。'],
  ['把做過的班結清', '「'+c.name+'」這輪結束。'+(e.dayHandoff === 'certified'?'覆核紀錄已完成，津貼這次才結算。':e.dayHandoff === 'urgent'?'前一幕的臨時班領過報酬了，不會重複入帳。':'我們照這輪的交接紀錄結算。')+'接班的人快來了；留下幫忙、再多做一班、或準時回家，都有成本。'],
 ];
 return [places[c.act] ?? 'bread', ...messages[c.act]];
}

export function dayDecisions(s, c, o, lab, money) {
 const e = chapter(s), w = s.week;
 if (c.act === 0) return [
  o('day-train',names.train,'這一格不能再拿加班費，傍晚付 '+money(bill(c))+' 訓練材料費。下一幕有資格獨立補班。',bill(c),{seasonPatch:{dayPlan:'train'}}),
  o('day-overtime',names.overtime,'本週傍晚多領 '+money(overtime(c))+'。下一幕固定排程已滿，不能再和同事分接臨時班。',0,{earn:overtime(c),seasonPatch:{dayPlan:'overtime'}}),
  o('day-regular',names.regular,'不新增支出或入帳；保留下一幕和熟手搭班的時間。',0,{seasonPatch:{dayPlan:'regular'}}),
 ];
 if (c.act === 1) return [
  o('day-cover-trained',names.trained,'這一幕完成代班，下週傍晚領 '+money(coverPay(c))+'；信任 +1，後續可做完整覆核。',0,{
   requires:e.dayPlan !== 'train'?'需先完成前一幕的訓練。':null,billTrust:1,
   receive:lab(coverPay(c),c.name+'・合格補班津貼',w+1),seasonPatch:{dayCoverage:'trained'}
  }),
  o('day-cover-peer',names.peer,'和原班同事接力，不是獨自補班。下週傍晚領 '+money(peerPay(c))+'，後續可請同事一起覆核。',0,{
   requires:e.dayPlan === 'overtime'?'前一幕承諾的加班已占用這個時段。':null,
   receive:lab(peerPay(c),c.name+'・協作補班津貼',w+1),seasonPatch:{dayCoverage:'peer'}
  }),
  o('day-spend-favor',names.favor,'使用 1 次人情請同事接前段，你收後段。下週傍晚領 '+money(peerPay(c)+1)+'，後續可一起覆核；不會在這一幕把人情補回來。',0,{
   requires:(s.jobFavor ?? 0)<1?'你還沒有能請對方回幫的班次人情。':null,jobFavorDelta:-1,
   receive:lab(peerPay(c)+1,c.name+'・協調代班津貼',w+1),seasonPatch:{dayCoverage:'favor'}
  }),
  o('day-refuse-extra',names.normal,'沒有代班津貼，也不占更多時間。主管另找人補缺，你仍可完成自己的班。',0,{seasonPatch:{dayCoverage:'normal'}}),
 ];
 if (c.act === 2) return [
  o('day-certified-handoff',names.certified,'傍晚扣 '+money(handoffCost(c))+' 的覆核交通與文件費，下週傍晚領 '+money(certifiedPay(c))+'，並增加 1 點信任。',handoffCost(c),{
   requires:!coached(e)?'需先補過臨時班，才有完整紀錄可以覆核。':null,billTrust:1,
   receive:lab(certifiedPay(c),c.name+'・覆核津貼',w+1),seasonPatch:{dayHandoff:'certified'}
  }),
  o('day-standard-handoff',names.standard,coached(e)?'照交接表確認時數，下週傍晚領 '+money(plainPay(c))+'，沒有額外費用。':'僅完成原班的交接，沒有額外津貼。',0,{
   ...(coached(e)?{receive:lab(plainPay(c),c.name+'・標準交接津貼',w+1)}:{}),seasonPatch:{dayHandoff:'standard'}
  }),
  o('day-urgent-work',names.urgent,'本週傍晚領 '+money(overtime(c)+2)+'；沒空安排覆核，下週不能再接額外收班。',0,{earn:overtime(c)+2,seasonPatch:{dayHandoff:'urgent'}}),
 ];
 return [
  o('day-close',names.end,'不追加成本或工時，領取已排定的薪資和津貼。',0,{seasonPatch:{dayEnd:'steady'}}),
  o('day-repay-help',names.help,'本週傍晚少留 '+money(helpCost(c))+'，用在教接班及備品；信任 +1，留下 1 次班次人情供下一章明確使用。',helpCost(c),{
   requires:!plural(e)||e.dayHandoff==='urgent'?'需有自行補班或與同事協作的交接，且未另接最後臨時班。':(s.jobFavor??0)>0?'你已保有 1 次人情，這一季不能再累積。':null,
   billTrust:1,jobFavorDelta:1,seasonPatch:{dayEnd:'help'}
  }),
  o('day-close-overtime',names.closeExtra,'本週傍晚多領 '+money(3+c.level)+'，但不留下人情或新增下週承諾。',0,{
   requires:e.dayHandoff==='urgent'?'前一幕已排臨時班，無法再接這一班。':null,
   earn:3+c.level,seasonPatch:{dayEnd:'extra'}
  }),
 ];
}

export function dayNotes(s, c, money) {
 const e = chapter(s);
 const favor = (s.jobFavor ?? 0) > 0 ? '手上有 1 次班次人情，可跨章；只有明確選擇請人代班才會用掉。' : '沒有可用的班次人情；曾訓練補班或直接分接臨時班的人，收班時可透過協助交接留下 1 次。';
 const prep = e.dayPlan==='train'?'訓練已完成，可獨立補班。':e.dayPlan==='overtime'?'先前加班的結算已安排；臨時分接班會撞時段。':'尚未承諾額外排程，原班會照時數結算。';
 return [
  '本章工作：'+role(c)+'。基本薪資在每週傍晚入帳；補班與交接津貼以對應週的結算表為準。',
  '接下來會因「'+c.twist+'」調班。第 '+(s.week-c.act+2)+' 週可到'+(placeNames[c.places?.[1]] ?? '指定工作點')+'處理臨時班；訓練和額外加班占用同一時段。',
  ...((c.act > 0)?[prep]:[]),
  favor,
  ...(c.act===2&&coached(e)?['完整覆核會讓本週少留 '+money(handoffCost(c))+'，但津貼 '+money(certifiedPay(c))+' 到下一週傍晚才發。']:[]),
 ];
}

export function dayRouteResult(s) {
 const e = chapter(s);
 if (e.dayEnd==='help') return '把交班經驗留給同事，保留一次班次人情。';
 if (e.dayEnd==='extra') return '完成固定班並多接一個收班短班，沒有新增承諾。';
 if (e.dayHandoff==='certified') return '完成正式覆核，領足延後的交接津貼。';
 if (e.dayCoverage==='favor') return '用一份舊人情排好代班，照原班結算。';
 if (coached(e)) return '完成這輪代班與交接，保住原來的輪班。';
 return '沒有接額外的班，照固定時數結清。';
}
