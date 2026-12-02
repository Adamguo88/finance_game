import type {Scenario,LifeEvent} from '../../src/domain/model';
import {itemizedFixture} from './itemized';
/** Synthetic family inputs, no inferred costs. */
export function familyScenario():Scenario{const s=itemizedFixture().scenarios[0];return {...s,profile:{...s.profile,members:[{id:'child',name:'成員',relation:'child',startMonth:0,endMonth:null}]},history:[]};}
export function familyPlan():Extract<LifeEvent,{type:'familyCostPlan'}>{return {id:'plan-event',type:'familyCostPlan',month:2,sequence:0,dependsOn:[],planId:'plan',name:'教育計畫',memberId:'child',purpose:'education',stages:[{expenseId:'tuition',name:'第一階段',startMonth:3,endMonth:6,amount:600000}],oneOffs:[{flowId:'registration',name:'一次費用',month:3,amount:2000000}]};}
export function memberStart():Extract<LifeEvent,{type:'memberStart'}>{return {id:'member-event',type:'memberStart',month:2,sequence:0,dependsOn:[],memberId:'new-member',name:'明確成員',relation:'partner',endMonth:null};}
