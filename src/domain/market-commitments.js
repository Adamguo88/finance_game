// MKT-S04: the bakery remembers one named promise, not a global approval score.
// MKT-S05: inspect shared stock to qualify for a cooperative stall.
const action=(id,label,desc)=>({id,label,desc,disabled:false});
const consequence='若沒照約、也沒提前換班，宜君會取消第 4 週的固定工作邀約。';
export const bakeryEligible=s=>s.route==='shift'&&['honored','completed'].includes(s.shiftPlan);
export const coopEligible=s=>s.route==='staged'&&s.inspected;

export function promiseActions(s,at){
 if(s.week===1&&at==='bread'&&!s.shiftPlan)return [
  action('bookShift','答應下週幫宜君盤點','占用第 2 週的下午，做完現領 NT$4,000。第 2 週也可先談換班。'+consequence)
 ];
 if(s.week===2&&s.offered&&at==='bread'&&s.shiftPlan==='booked')return [
  ...(!s.afternoon?[action('honorShift','照約去盤點，現領工錢','使用第 2 週下午，現在領 NT$4,000。今天不能再查邀約、驗貨或談預付款。')]:[]),
  action('moveShift','先談換班，改第 4 週盤點','本週不領工錢；第 4 週回麵包店完成，現領 NT$3,000。保留本週尚未使用的時段。')
 ];
 if(s.week===2&&s.offered&&at==='market'&&!s.afternoon&&s.route==='staged')return [
  action('inspect','跟小岑一起驗分批貨','使用本週下午，不領工錢；留下抽驗紀錄，才能參與第 4 週的聯合攤位。')
 ];
 if(s.week===4&&at==='bread'&&s.shiftPlan==='rescheduled')return [
  action('completeShift','完成改期的盤點','履行第 1 週答應的盤點，現在領 NT$3,000，恢復固定班的邀約資格。')
 ];
 return [];
}
export function promiseApply(s,id,write,note){
 if(id==='bookShift')return note({...s,shiftPlan:'booked'},'你答應宜君第 2 週下午盤點。照約可現領 NT$4,000。');
 if(id==='honorShift')return note(write({...s,shiftPlan:'honored',afternoon:'honorShift'},'宜君・如約盤點',4000),'你照約到班。宜君說下一檔缺固定人手，想先問你。');
 if(id==='moveShift')return note({...s,shiftPlan:'rescheduled'},'宜君同意改到第 4 週盤點，工錢延後成 NT$3,000。');
 if(id==='completeShift')return note(write({...s,shiftPlan:'completed'},'宜君・完成改期盤點',3000),'你如約完成改期。需要長工時，宜君願意再談。');
 if(id==='inspect')return note({...s,inspected:true,afternoon:'inspect'},'你留了共同驗貨紀錄。阿秀願意讓你加入有棚車隊的聯合攤位。');
 return null;
}
export function closePromise(s,note){
 if(s.week===2&&s.shiftPlan==='booked')return note({...s,shiftPlan:'missed'},'你沒有到班，也沒先換班。宜君把第 4 週固定班留給了別人。');
 if(s.week===4&&s.shiftPlan==='rescheduled')return note({...s,shiftPlan:'missed'},'改期的盤點也沒有完成，固定班沒有留給你。');
 return s;
}
export function promiseLabel(s){
 return ({booked:'第 2 週下午｜宜君盤點・已答應',honored:'第 2 週下午｜宜君盤點・已履約',rescheduled:'第 4 週｜宜君盤點・已改期',completed:'第 4 週｜宜君盤點・已履約',missed:'宜君盤點・未履約，固定班未保留'})[s.shiftPlan]||'還沒有跨週約定。';
}
