/** Bounded scheduling primitive for the single core. No financial posting or event expansion. */
export interface CycleSchedule {firstMonth:number;intervalMonths:number;endMonth:number|null}
export interface ResolvedCycle {readonly firstMonth:number;readonly intervalMonths:number;readonly rawEnd:number;readonly effectiveEnd:number;readonly horizon:number;readonly count:number;readonly lastMonth:number|null}
export function resolveCycleSchedule(input:CycleSchedule,horizon:number,stopMonth:number|null=null):ResolvedCycle{
 const {firstMonth,intervalMonths,endMonth}=input;
 if(!Number.isInteger(horizon)||horizon<1||horizon>864)throw Error('週期期間必須為1–864個月');
 if(!Number.isInteger(firstMonth)||firstMonth<1||firstMonth>horizon)throw Error('週期首次月份超出期間');
 if(!Number.isInteger(intervalMonths)||intervalMonths<1||intervalMonths>120)throw Error('週期間隔必須為1–120整月');
 const rawEnd=endMonth??horizon+1;
 if(!Number.isInteger(rawEnd)||rawEnd<=firstMonth||rawEnd>horizon+1)throw Error('週期終點必須晚於首次且不超過期間');
 if(stopMonth!==null&&(!Number.isInteger(stopMonth)||stopMonth<1||stopMonth>horizon))throw Error('週期終止月份無效');
 if(stopMonth!==null&&stopMonth>=rawEnd)throw Error('週期終止必須早於原定終點');
 const effectiveEnd=Math.min(rawEnd,stopMonth??horizon+1),count=firstMonth>=effectiveEnd?0:Math.floor((effectiveEnd-1-firstMonth)/intervalMonths)+1;
 return Object.freeze({firstMonth,intervalMonths,rawEnd,effectiveEnd,horizon,count,lastMonth:count?firstMonth+(count-1)*intervalMonths:null});
}
export function cycleOccurrenceIndex(cycle:ResolvedCycle,month:number):number|null{
 if(!Number.isInteger(month)||month<0||month>cycle.horizon)throw Error('週期查詢月份超出期間');
 return month>=cycle.firstMonth&&month<cycle.effectiveEnd&&(month-cycle.firstMonth)%cycle.intervalMonths===0?(month-cycle.firstMonth)/cycle.intervalMonths:null;
}
export function cycleOccurrences(cycle:ResolvedCycle){return Array.from({length:cycle.count},(_,index)=>({index,month:cycle.firstMonth+index*cycle.intervalMonths}));}
