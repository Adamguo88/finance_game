import type {ScenarioV4,LifeEventV4} from '../../src/domain/model-v4';
import {itemizedFixture} from './itemized';
/** Synthetic input only; does not dispatch the staged V4 engine. */
export function familyScenario():ScenarioV4{const s=itemizedFixture().scenarios[0];return {...s,engineVersion:'4.0.0',profile:{...s.profile,members:[{id:'child',name:'成員',relation:'child',startMonth:0,endMonth:null}]},history:[]};}
export function familyPlan():Extract<LifeEventV4,{type:'familyCostPlan'}>{return {id:'plan-event',type:'familyCostPlan',version:1,month:2,sequence:0,dependsOn:[],planId:'plan',name:'教育計畫',memberId:'child',purpose:'education',stages:[{expenseId:'tuition',name:'第一階段',startMonth:3,endMonth:6,amount:600000}],oneOffs:[{flowId:'registration',name:'一次費用',month:3,amount:2000000}]};}
export function memberStart():Extract<LifeEventV4,{type:'memberStart'}>{return {id:'member-event',type:'memberStart',version:1,month:2,sequence:0,dependsOn:[],memberId:'new-member',name:'明確成員',relation:'partner',endMonth:null};}
