import {CustomCardInputSchema,CustomEffectSchema,type CustomCard,type CustomCardInput,type CustomEffect} from '@/domain/custom-cards';
import {parseMoney} from './input-money';
import {centsInput} from './event-form';
export interface CustomEffectDraft{id:string;label:string;kind:string;amount:string;offsetMonths:string;durationMonths:string}
export interface CustomCardDraft{id:string;name:string;description:string;effects:CustomEffectDraft[]}
export function emptyCustomCard(id:string):CustomCardDraft{return {id,name:'',description:'',effects:[]};}
export function effectDraft(effect:CustomEffect):CustomEffectDraft{return {id:effect.id,label:effect.label,kind:effect.kind,amount:centsInput(effect.amount),offsetMonths:String(effect.offsetMonths),durationMonths:'durationMonths'in effect?String(effect.durationMonths):''};}
export function cardDraft(card:CustomCard):CustomCardDraft{return {id:card.id,name:card.name,description:card.description,effects:card.effects.map(effectDraft)};}
function integer(raw:string){if(!/^\d+$/.test(raw)||!Number.isSafeInteger(Number(raw)))throw Error('延後月份與期間請輸入完整整數');return Number(raw);}
export function readCustomEffects(rows:CustomEffectDraft[]):CustomEffect[]{return rows.map(row=>CustomEffectSchema.parse({id:row.id,label:row.label,kind:row.kind,amount:parseMoney(row.amount),offsetMonths:integer(row.offsetMonths),...(['incomeStream','expenseStream'].includes(row.kind)?{durationMonths:integer(row.durationMonths)}:{})}));}
export function readCustomCard(draft:CustomCardDraft):CustomCardInput{return CustomCardInputSchema.parse({id:draft.id,name:draft.name,description:draft.description,effects:readCustomEffects(draft.effects)});}
