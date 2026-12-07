import {GoalSchema,type Goal} from '@/domain/goals';
import {parseMoney} from './input-money';
import {centsInput} from './event-form';
export interface GoalDraft{id:string;name:string;metric:string;target:string;monthlyEssentialExpense:string;targetMonths:string;deadlineMonth:string}
export const emptyGoalDraft=(id:string):GoalDraft=>({id,name:'',metric:'',target:'',monthlyEssentialExpense:'',targetMonths:'',deadlineMonth:''});
export function draftFromGoal(goal:Goal):GoalDraft{return {...emptyGoalDraft(goal.id),name:goal.name,metric:goal.metric,deadlineMonth:String(goal.deadlineMonth),...(goal.metric==='cashRunway'?{monthlyEssentialExpense:centsInput(goal.monthlyEssentialExpense),targetMonths:String(goal.targetMonths)}:{target:centsInput(goal.target)})};}
function integer(value:string){if(!/^\d+$/.test(value)||!Number.isSafeInteger(Number(value)))throw Error('月份與月數須為整數');return Number(value);}
export function readGoalDraft(draft:GoalDraft):Goal{
 const common={id:draft.id,name:draft.name,metric:draft.metric,deadlineMonth:integer(draft.deadlineMonth)};
 return GoalSchema.parse(draft.metric==='cashRunway'?{...common,monthlyEssentialExpense:parseMoney(draft.monthlyEssentialExpense),targetMonths:integer(draft.targetMonths)}:{...common,target:parseMoney(draft.target)});
}
