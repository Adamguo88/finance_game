import {z} from 'zod';
import {MAX_MONEY,EventSchema,type LifeEvent,type Scenario} from './model';
import {createEventEditSession} from './event-preview';
import {validateCustomPlayCapacity,replaceSimulationProject,type SessionGame} from './session-game';
import type {ScenarioBasis} from './scenarios';
const id=z.string().min(1).max(80),name=z.string().trim().min(1).max(80),money=z.number().int().positive().max(MAX_MONEY);
const effectBase={id,label:name,amount:money,offsetMonths:z.number().int().min(0).max(863)};
export const CustomEffectSchema=z.discriminatedUnion('kind',[
 z.object({...effectBase,kind:z.literal('cashIn')}).strict(),
 z.object({...effectBase,kind:z.literal('cashOut')}).strict(),
 z.object({...effectBase,kind:z.literal('incomeStream'),durationMonths:z.number().int().min(1).max(864)}).strict(),
 z.object({...effectBase,kind:z.literal('expenseStream'),durationMonths:z.number().int().min(1).max(864)}).strict()
]);
export type CustomEffect=z.infer<typeof CustomEffectSchema>;
export const CustomCardInputSchema=z.object({id,name,description:z.string().trim().min(1).max(500),effects:z.array(CustomEffectSchema).min(1).max(8)}).strict().superRefine((card,ctx)=>{if(new Set(card.effects.map(e=>e.id)).size!==card.effects.length)ctx.addIssue({code:'custom',message:'效果識別重複',path:['effects']});});
export type CustomCardInput=z.infer<typeof CustomCardInputSchema>;
export type CustomCard=CustomCardInput&{version:number};
export interface CustomCardHistory{revision:number;cards:CustomCard[]}
export interface CustomPlay{id:string;definition:CustomCard;appliedEffects:CustomEffect[];events:LifeEvent[]}
export const customEffectNames={cashIn:'一次收入',cashOut:'一次支出',incomeStream:'固定月收入',expenseStream:'固定月支出'};
function parseCard(input:CustomCard){const {version,...definition}=input;if(!Number.isSafeInteger(version)||version<1)throw Error('卡牌版本無效');return {...CustomCardInputSchema.parse(definition),version};}
export function changeCustomCards(game:SessionGame,basis:{sessionId:string;revision:number},input:unknown):SessionGame{
 if(basis.sessionId!==game.id||basis.revision!==game.customCardRevision)throw Error('卡牌預覽已過期，請重新設定');
 const definitions=z.array(CustomCardInputSchema).max(20).parse(input);if(new Set(definitions.map(c=>c.id)).size!==definitions.length)throw Error('卡牌識別重複');
 const old=new Map(game.customCards.map(c=>[c.id,c]));
 const cards=definitions.map(d=>{const before=old.get(d.id);if(!before){if(game.customCardHistory.some(h=>h.cards.some(c=>c.id===d.id)))throw Error('此卡牌識別已使用，請建立新的卡牌');return {...d,version:1};}const {version,...previous}=before;return {...d,version:JSON.stringify(previous)===JSON.stringify(d)?version:version+1};});
 if(JSON.stringify(cards)===JSON.stringify(game.customCards))return game;
 if(game.customCardHistory.length>=1000)throw Error('自訂卡牌修改紀錄已達上限');
 const history=[...game.customCardHistory,{revision:game.customCardRevision,cards:structuredClone(game.customCards)}];
 if(new TextEncoder().encode(JSON.stringify({cards,history})).length>2000000)throw Error('自訂卡牌與完整紀錄超過2 MB');
 return {...game,customCards:cards,customCardRevision:game.customCardRevision+1,customCardHistory:history};
}
export function materializeCustomCard(card:CustomCard,scenario:Scenario,month:number,makeId:()=>string,parameters?:CustomEffect[]):CustomPlay{
 const definition=parseCard(card),effects=z.array(CustomEffectSchema).parse(parameters??definition.effects),horizon=(90-scenario.profile.age)*12;
 if(!Number.isInteger(month)||month<1||month<=(scenario.forkMonth??0)||month>horizon)throw Error('自訂卡牌生效月份無效或位於分支鎖定期間');
 if(effects.length!==definition.effects.length||effects.some((e,i)=>e.id!==definition.effects[i].id||e.kind!==definition.effects[i].kind||e.label!==definition.effects[i].label))throw Error('本次參數不能更換效果識別、種類或名稱');
 if(scenario.events.length+effects.length>100)throw Error('生成效果會超過100個事件上限');
 const nextSequence=new Map<number,number>();for(const event of scenario.events)nextSequence.set(event.month,Math.max(nextSequence.get(event.month)??0,event.sequence+1));
 const events=effects.map(effect=>{const at=month+effect.offsetMonths;if(at>horizon||('durationMonths'in effect&&at+effect.durationMonths>horizon+1))throw Error('自訂效果超出人生終點，請調整時間或期間');
  const sequence=nextSequence.get(at)??0;nextSequence.set(at,sequence+1);const base={id:makeId(),month:at,sequence,dependsOn:[]},label=definition.name.slice(0,36)+' · '+effect.label.slice(0,41),entityId=makeId();
  if(effect.kind==='cashIn'||effect.kind==='cashOut')return EventSchema.parse({...base,type:'oneOffCashflow',flowId:entityId,name:label,direction:effect.kind==='cashIn'?'income':'expense',purpose:'other',amount:effect.amount,memberId:null});
  const stream={id:entityId,name:label,kind:'other',amount:effect.amount,endMonth:at+effect.durationMonths};
  return EventSchema.parse({...base,type:effect.kind==='incomeStream'?'incomeStart':'expenseStart',...(effect.kind==='incomeStream'?{income:stream}:{expense:stream}),memberId:null});
 });
 return {id:makeId(),definition:structuredClone(definition),appliedEffects:structuredClone(effects),events};
}
export function createCustomPlaySession(game:SessionGame,basis:ScenarioBasis,cardId:string,month:number,makeId:()=>string,parameters?:CustomEffect[]){
 const scenario=game.project.scenarios.find(s=>s.id===basis.scenarioId),card=game.customCards.find(c=>c.id===cardId);if(!scenario||!card)throw Error('找不到目前人生或卡牌模板');
 const play=materializeCustomCard(card,scenario,month,makeId,parameters),signature=JSON.stringify(game),prior=Object.hasOwn(game.customPlays,scenario.id)?game.customPlays[scenario.id]:[],customPlays={...game.customPlays,[scenario.id]:[...prior,play]};
 validateCustomPlayCapacity(customPlays);
 const session=createEventEditSession(game.project,basis,[...scenario.events,...play.events]);
 return {getPreview:()=>session.getPreview(),getPlay:()=>structuredClone(play),cancel:()=>session.cancel(),confirm:(current:SessionGame)=>{if(JSON.stringify(current)!==signature)throw Error('出牌預覽已過期，請重新設定');const next=replaceSimulationProject(current,session.confirm(current.project));return {...next,customPlays:structuredClone(customPlays)};}};
}
/** Retains source snapshots still present in current input or history, including after an undo. */
export function customPlayStatus(play:CustomPlay,scenario:Scenario){const byId=new Map(scenario.events.map(e=>[e.id,e])),present=play.events.filter(e=>byId.has(e.id));return {present:present.length,total:play.events.length,changed:present.length!==play.events.length||present.some(e=>JSON.stringify(e)!==JSON.stringify(byId.get(e.id)))};}
