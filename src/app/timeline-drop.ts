import type {Scenario} from '@/domain/model';
export const NEW_CARD_MIME='application/x-life-studio-new-card';
export function validateNewCardMonth(s:Scenario,month:number){
 const lower=(s.forkMonth??0)+1,horizon=(90-s.profile.age)*12;
 if(!Number.isInteger(month)||month<lower||month>horizon)throw Error(`新卡月份須為 ${lower}–${horizon}，不能放入起點或已鎖定過去`);
 return month;
}
export function newCardDropMonth(s:Scenario,clientX:number,canvasLeft:number,cell:number,label:number){
 if(![clientX,canvasLeft,cell,label].every(Number.isFinite)||cell<=0)throw Error('無效拖放位置');
 return validateNewCardMonth(s,Math.round((clientX-canvasLeft-label)/cell));
}
