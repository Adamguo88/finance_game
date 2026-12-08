// MKT-C08: the stall-hours dispute only continues if the player checks the roster.
export const slots={
  jointCost:1800,jointReceipt:3600,
  concedeCash:3100,concedeLoss:900
};
export function slotSurveyAvailable(s){
 return s.round>=6&&s.profile!=='steady'&&!s.business&&s.slotPending<s.round&&s.slotCoverUntil<s.round&&s.slotConcedeUntil<s.round&&
  (s.round===6||s.plan.pressures.some(p=>p.id==='margin'));
}
export function slotDealAvailable(s){
 return s.profile!=='steady'&&!s.business&&s.slotPending===s.round;
}
export const slotCovered=s=>s.slotCoverUntil>=s.round;
export const slotConceded=s=>s.slotConcedeFrom<=s.round&&s.slotConcedeUntil>=s.round;
