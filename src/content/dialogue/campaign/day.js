import {dayWorkFocus, hasDayCoverage} from '../../../domain/risk-day-route.js';

const chapter = s => s.extension ?? {};
export function dayScene(s, c) {
 const e = chapter(s), places = c.places ?? ['bread','market','bread','office'];
 const actions = c.needsSupply ? '換用可用工作台，按新流程重排班' : '配合取件時段，把交班時間往前移';
 const messages = [
  ['排班表上只剩一格', '這一輪是「'+c.name+'」。你照原班領薪；多出來的一格可以練'+dayWorkFocus(c)+'、拿加班費，或保留彈性。這週已知道「'+c.twist+'」，下一幕會影響補班。'],
  ['有一個班缺了人', '「'+c.twist+'」來了，店裡要'+actions+'。'+(e.dayPlan === 'train'?'你練過新的流程，能獨自補這一班。':e.dayPlan === 'overtime'?'上次的額外加班已結算，這次的臨時安排和你已排的時段撞了。':'你還留著機動時段，可以和熟手搭班。')],
  ['最後一班怎麼交接', hasDayCoverage(e)?'臨時班補上了。下個人得接著你排好的流程工作；完整覆核會花時間，也有明確的延後津貼。':'前一幕保住了原班，臨時缺留給值班主管。今天可以照表交接或再接一個付費的臨時班。'],
  ['把做過的班結清', '「'+c.name+'」這輪結束。'+(e.dayHandoff === 'certified'?'覆核紀錄已完成，津貼這次才結算。':e.dayHandoff === 'urgent'?'前一幕的臨時班領過報酬了，不會重複入帳。':'我們照這輪的交接紀錄結算。')+'接班的人快來了；留下幫忙、再多做一班、或準時回家，都有成本。'],
 ];
 return [places[c.act] ?? 'bread', ...messages[c.act]];
}

export const exchanges = {
 'day-train': ['我想先學會補班的流程。', '好，把這個時段留給訓練。今晚就不會有這格的加班費。'],
 'day-overtime': ['這個時段我想加班，多領一點。', '今天能多領一點。記得，這個時段答應了就不能再分給別人。'],
 'day-regular': ['我先照原班下班，後面留點時間。'],
 'day-cover-trained': ['流程我練過，這班我可以補。'],
 'day-cover-peer': ['你接前半段，我來顧後半段。'],
 'day-spend-favor': ['這回可以請你先幫我代半班嗎？'],
 'day-refuse-extra': ['我今天只做原排班，臨時班先不接。'],
 'day-certified-handoff': ['我們覆核一次再交給下一班。'],
 'day-standard-handoff': ['照交接表簽收，我就不加班覆核了。'],
 'day-urgent-work': ['最後這個臨時班我來。'],
 'day-close': ['把薪水和津貼結清，我先回家。'],
 'day-repay-help': ['我留下來，帶接班的人走一遍。', '謝謝。之後碰到調班，你也可以來找我幫一次。'],
 'day-close-overtime': ['我還有時間，可以多做一個短班。'],
};
