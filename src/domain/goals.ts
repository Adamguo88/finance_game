import {z} from 'zod';
import {MAX_MONEY} from './model';
import type {Snapshot} from './engine';
import type {SessionGame} from './session-game';
const common={id:z.string().min(1).max(80),name:z.string().trim().min(1).max(80),deadlineMonth:z.number().int().min(0).max(864)};
const money=z.number().int().min(0).max(MAX_MONEY);
export const GoalSchema=z.union([
 z.object({...common,metric:z.enum(['cash','netWorth','debt','cashFlow']),target:money}).strict(),
 z.object({...common,metric:z.literal('cashRunway'),monthlyEssentialExpense:money.positive(),targetMonths:z.number().int().min(1).max(120)}).strict()
]);
export type Goal=z.infer<typeof GoalSchema>;
export interface GoalHistory{revision:number;goals:Goal[]}
export function parseGoals(input:unknown){const goals=z.array(GoalSchema).max(20).parse(input);if(new Set(goals.map(g=>g.id)).size!==goals.length)throw Error('目標識別重複');return goals;}
export function changeGoals(game:SessionGame,basis:{sessionId:string;revision:number},input:unknown):SessionGame{
 if(basis.sessionId!==game.id||basis.revision!==game.goalRevision)throw Error('目標預覽已過期，請重新設定');
 const goals=parseGoals(input);if(JSON.stringify(goals)===JSON.stringify(game.goals))return game;
 if(game.goalHistory.length>=1000)throw Error('目標修改紀錄已達上限');
 const history=[...game.goalHistory,{revision:game.goalRevision,goals:structuredClone(game.goals)}];
 if(new TextEncoder().encode(JSON.stringify({goals,history})).length>2000000)throw Error('目標與完整紀錄超過2 MB');
 return {...game,goals,goalRevision:game.goalRevision+1,goalHistory:history};
}
function value(goal:Goal,row:Snapshot){return goal.metric==='cashRunway'?BigInt(Math.max(0,row.cash)):BigInt(row[goal.metric]);}
function threshold(goal:Goal){return goal.metric==='cashRunway'?BigInt(goal.monthlyEssentialExpense)*BigInt(goal.targetMonths):BigInt(goal.target);}
function reached(goal:Goal,row:Snapshot){return goal.metric==='debt'?value(goal,row)<=threshold(goal):value(goal,row)>=threshold(goal);}
export function evaluateGoal(input:Goal,rows:readonly Snapshot[],month:number){
 const goal=GoalSchema.parse(input);if(!Number.isInteger(month)||month<0||!rows[month]||rows[month].month!==month)throw Error('目標檢視月份無效');
 const row=rows[month],amount=value(goal,row),target=threshold(goal),currentReached=reached(goal,row),first=rows.slice(0,month+1).find(row=>reached(goal,row))?.month??null,projected=rows.find(row=>reached(goal,row))?.month??null;
 const rawProgress=target===0n?(currentReached?10000n:0n):(amount<0n?0n:amount*10000n/target);
 const progressBps=goal.metric==='debt'?null:Number(rawProgress>10000n?10000n:rawProgress);
 const cashRunwayHundredths=goal.metric==='cashRunway'?(amount*200n+BigInt(goal.monthlyEssentialExpense))/(BigInt(goal.monthlyEssentialExpense)*2n):null;
 return {currentReached,firstReachedMonth:first,projectedFirstReachedMonth:projected,deadlineReached:rows[goal.deadlineMonth]?reached(goal,rows[goal.deadlineMonth]):null,deadlineProjected:month<goal.deadlineMonth,progressBps,cashRunwayHundredths,value:goal.metric==='cashRunway'?null:row[goal.metric]};
}
