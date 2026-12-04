import {initialProject,ProfileSchema,type Profile} from '@/domain/model';
import {defaultAvatar,type AvatarPresentation} from '@/domain/avatar-metadata';
import {parseMoney} from './input-money';
import {centsInput,percentInput,parsePercentPpm} from './event-form';
export const setupGroups=['incomes','expenses','assets','liabilities'] as const;
export type SetupGroup=typeof setupGroups[number];
export interface SetupRow {id:string;name:string;kind:string;amount:string;rate:string;firstPaymentMonth:string;termMonths:string;securedAssetId:string}
export interface SetupDraft {name:string;age:string;cash:string;step:number;source:'blank'|'example';keepBaseline?:boolean;baselineName?:string;appearance:AvatarPresentation;groups:Record<SetupGroup,SetupRow[]>;expanded:Record<SetupGroup,boolean>}
export function blankSetupDraft():SetupDraft{return {name:'我的人生',age:'',cash:'',step:0,source:'blank',appearance:{...defaultAvatar},groups:{incomes:[],expenses:[],assets:[],liabilities:[]},expanded:{incomes:false,expenses:false,assets:false,liabilities:false}};}
export function hasSetupDraft(d:SetupDraft){return !!d.keepBaseline||!!d.baselineName||d.source==='example'||d.name!=='我的人生'||d.age!==''||d.cash!==''||setupGroups.some(g=>d.groups[g].length>0)||JSON.stringify(d.appearance)!==JSON.stringify(defaultAvatar);}
export function exampleSetupDraft():SetupDraft{const d=blankSetupDraft(),p=initialProject.scenarios[0].profile;d.source='example';d.name='範例資料的另一人生';d.age=String(p.age);d.cash=centsInput(p.cash);for(const g of setupGroups)d.groups[g]=p[g].map(row=>({id:row.id,name:row.name,kind:row.kind,amount:centsInput('amount'in row?row.amount:'openingValue'in row?row.openingValue:row.openingBalance),rate:percentInput('schedule'in row?row.schedule?.annualRatePpm??0:0),firstPaymentMonth:String('schedule'in row?row.schedule?.firstPaymentMonth??1:1),termMonths:String('schedule'in row?row.schedule?.termMonths??12:12),securedAssetId:'securedAssetId'in row?row.securedAssetId??'':''}));return d;}
function integer(raw:string){if(!/^\d{1,4}$/.test(raw))throw Error('年齡、月份與期數請輸入完整整數');return Number(raw);}
export function readSetupProfile(d:SetupDraft,throughStep=4):Profile{
 const age=integer(d.age),base={id:'setup-profile',version:1,age,cash:throughStep<3?0:parseMoney(d.cash)},common=(r:SetupRow)=>({id:r.id,name:r.name,startMonth:0,endMonth:null}),rows=(g:SetupGroup,step:number)=>throughStep>=step?d.groups[g]:[];
 return ProfileSchema.parse({...base,incomes:rows('incomes',1).map(r=>({...common(r),kind:r.kind,amount:parseMoney(r.amount)})),expenses:rows('expenses',2).map(r=>({...common(r),kind:r.kind,amount:parseMoney(r.amount)})),assets:rows('assets',3).map(r=>({...common(r),kind:r.kind,openingValue:parseMoney(r.amount)})),liabilities:rows('liabilities',4).map(r=>({...common(r),kind:r.kind,openingBalance:parseMoney(r.amount),securedAssetId:r.securedAssetId||null,schedule:r.kind==='amortizing'?{annualRatePpm:parsePercentPpm(r.rate),rateMode:'fixed',firstPaymentMonth:integer(r.firstPaymentMonth),termMonths:integer(r.termMonths)}:null}))});
}
