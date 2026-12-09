// Spoken text is presentation only. It must never reveal unverified offer outcomes.
const replies={
 'career-bulk':'我去找宜君，試著接大單。',
 'career-split':'我想和小岑合作，分批交貨。',
 'career-day':'我想先去麵包坊排白班。',
 'season-small':'這張單我先做小批，留點現金。',
 'season-full':'我接整批，先把備援安排好。',
 'season-protect':'我想先把備援和驗收條件談清楚。',
 'season-cash':'這筆錢我先留著。',
 'season-ship':'照原本的數量交貨吧。',
 'bulk-staged':'可以先付一部分，剩下的下週結嗎？',
 'season-scale':'這批我想縮量交，先守住現金。',
 'season-close':'都對好了，這張單結清吧。',
 'season-support':'我留一筆錢，幫大家維護設備。',
 'split-local':'先照原約做，我準備兩批貨。',
 'split-buyer':'原本那單照做，我也想聽聽加單條件。',
 'split-verify':'我去核對收貨人，把簽收單帶回來。',
 'split-work':'我先搬貨領工錢，原單晚點一起結。',
 'split-deliver':'原本第二批我照約送，不接加單。',
 'split-extra':'我願意先付費，把加單一起送。',
 'split-reduce':'我這次少送一些，可以嗎？',
 'split-close':'把兩批收到的錢對一次吧。',
 'split-share-record':'簽收紀錄我整理一份給你。',
 'day-train':'我想先學會補班的流程。',
 'day-overtime':'這個時段我想加班，多領一點。',
 'day-regular':'我先照原班下班，後面留點時間。',
 'day-cover-trained':'流程我練過，這班我可以補。',
 'day-cover-peer':'你接前半段，我來顧後半段。',
 'day-spend-favor':'這回可以請你先幫我代半班嗎？',
 'day-refuse-extra':'我今天只做原排班，臨時班先不接。',
 'day-certified-handoff':'我們覆核一次再交給下一班。',
 'day-standard-handoff':'照交接表簽收，我就不加班覆核了。',
 'day-urgent-work':'最後這個臨時班我來。',
 'day-close':'把薪水和津貼結清，我先回家。',
 'day-repay-help':'我留下來，帶接班的人走一遍。',
 'day-close-overtime':'我還有時間，可以多做一個短班。',
};
const responses={
 'career-bulk':'那我把宜君的便條給你。先算手上要墊多少，別把沒到帳的尾款算進去。',
 'career-split':'去找小岑吧。兩批都記得拿簽收，才知道哪筆錢收到了。',
 'career-day':'那就去問宜君排班。先靠固定薪水站穩，津貼照班表結。',
 'season-protect':'可以。我們先把條件寫清楚，到了交貨日才不必臨時用高價補救。',
 'season-cash':'可以先留著。之後若想照量交，臨時費可沒有先談的便宜。',
 'season-ship':'那就照量送。今天交貨，不代表今天就收得到這筆錢。',
 'bulk-staged':'可以分兩次，但總共會少收一點。先把兩筆的日期看清楚。',
 'season-scale':'我去談縮量。這次少收一些，至少不用再把更多錢壓進去。',
 'split-buyer':'原單留著。加單先別算收入，等你查到收貨人再說。',
 'split-verify':'拿著簽收單，再看第一筆什麼時候到帳。',
 'split-extra':'先看清這筆費用。對方如果不來，付出去的錢不能當成應收款。',
 'day-train':'好，把這個時段留給訓練。今晚就不會有這格的加班費。',
 'day-overtime':'今天能多領一點。記得，這個時段答應了就不能再分給別人。',
 'day-repay-help':'謝謝。之後碰到調班，你也可以來找我幫一次。',
};
export const playerReply=x=>replies[x.id]??('我想先試試「'+x.name+'」。');
export const openingSpeech='阿岑，三份工作我都問過了。你想接大單、分批交貨，還是先排白班？';
export function npcResponse(x,money){
 if(x.order)return '好，這個規模本週要先墊 '+money(x.order.cost)+'。照量交的款，要等第 '+(x.order.payWeek+1)+' 週傍晚才收。';
 return responses[x.id]??'好，我們先把這個做法算一遍。你確認後，我再照這個方案記帳。';
}
