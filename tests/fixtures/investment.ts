import {itemizedFixture} from './itemized';
import type {LifeEvent} from '../../src/domain/model';
export function investmentFixture(events:LifeEvent[]=[]){const p=itemizedFixture(),s=p.scenarios[0];s.profile={...s.profile,cash:0,incomes:[],expenses:[],assets:[],liabilities:[]};s.events=structuredClone(events);return p;}
export const investmentAsset={id:'asset',name:'合成投資',kind:'investment' as const,openingValue:1000000,startMonth:0,endMonth:null};
export const returnEvent:Extract<LifeEvent,{type:'investmentReturn'}>={id:'return',type:'investmentReturn',assetId:'asset',month:1,sequence:0,dependsOn:[],monthlyRatePpm:10000,endMonth:4};
export const transferEvent:Extract<LifeEvent,{type:'investmentTransfer'}>={id:'transfer',type:'investmentTransfer',assetId:'asset',direction:'in',amount:500000,fee:10000,month:1,sequence:1,dependsOn:[]};
