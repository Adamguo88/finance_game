import {bakeryArc, bakeryHost} from './cycle-bakery.js';
import {slotCovered, slotConceded} from './cycle-slots.js';

const earlyHosts=['grocery','bread','shop','park','office'];
const beat=(id,npc)=>({id,npc});

// Pick a scene and its host using confirmed game state, never by interpreting dialogue text.
export function cycleBeat(s){
 const arc=bakeryArc(s);
 if(arc)return {...beat('bakery',bakeryHost(arc,s.nextCheckpoint)),arc};
 if(s.nextCheckpoint)return beat('checkpoint','office');
 if(s.round<=5)return beat('week-'+s.round,earlyHosts[s.round-1]);
 if(s.slotPending===s.round)return beat('slotOffer','park');
 if(slotConceded(s))return beat('slotLoss','grocery');
 if(slotCovered(s)&&s.slotCoverUntil===s.round)return beat('slotDelivery','bread');
 if(s.round===6&&!s.pivoted)return beat('slotSurvey','grocery');
 if(s.plan.agenda.includes('delay'))return beat('delay','park');
 if(s.plan.pressures.some(x=>x.id==='truck'))return beat('truck','shop');
 if(s.plan.pressures.some(x=>x.id==='overlap'))return beat('overlap','bread');
 if(s.plan.pressures.some(x=>x.id==='rent'))return beat('rent','office');
 if(s.plan.agenda.includes('partner')&&s.profile==='coop')return beat('partner','park');
 return s.round%2===0?beat('even','grocery'):beat('odd','market');
}
