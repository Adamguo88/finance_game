import type {LifeEvent} from '../../src/domain/model';
import {itemizedFixture} from './itemized';
export const expenseCycle=():Extract<LifeEvent,{type:'recurringExpense'}>=>({id:'cycle-event',type:'recurringExpense',month:1,sequence:0,dependsOn:[],planId:'travel-plan',flowId:'travel-flow',name:'明確旅遊預算',amount:10000,fee:200,memberId:null,schedule:{firstMonth:2,intervalMonths:3,endMonth:12}});
export function recurringProject(){const p=itemizedFixture();Object.assign(p.scenarios[0].profile,{cash:100000,incomes:[],expenses:[],assets:[],liabilities:[]});p.scenarios[0].events=[expenseCycle()];return p;}
