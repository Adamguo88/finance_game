/** Presentation-only conversion; financial events continue to store elapsed months. */
function integer(raw:string){if(!/^\d{1,4}$/.test(raw))throw Error('歲與月份請輸入完整非負整數');return Number(raw);}
export function monthToAge(startAge:number,month:number){if(!Number.isInteger(startAge)||startAge<18||startAge>89||!Number.isInteger(month)||month<0||month>(90-startAge)*12)throw Error('月份超出人生期間');return {years:startAge+Math.floor(month/12),months:month%12};}
export function ageToMonth(startAge:number,years:string,months:string){const y=integer(years),m=integer(months);if(m>11)throw Error('年齡內月份須為0–11，不自動進位');const elapsed=(y-startAge)*12+m;monthToAge(startAge,elapsed);return elapsed;}
export function readElapsedMonth(raw:string,startAge:number,minimum:number,maximum:number){const month=integer(raw);monthToAge(startAge,month);if(month<minimum||month>maximum)throw Error(`請選第 ${minimum}–${maximum} 月；分支鎖定及共同期間不變`);return month;}
