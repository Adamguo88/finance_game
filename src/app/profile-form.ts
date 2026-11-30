import type {Profile} from '@/domain/model';
import {ProfileSchema} from '@/domain/model';
import {parseMoney} from './input-money';
import {parsePercentPpm} from './event-form';
export const profileGroups=['incomes','expenses','assets','liabilities'] as const;
export function readProfileForm(draft:Profile,data:FormData):Profile{
 const text=(key:string)=>{const v=data.get(key);if(typeof v!=='string')throw Error('請填寫完整初始資料');return v;};
 const integer=(key:string)=>{const v=text(key);if(!/^\d{1,5}$/.test(v))throw Error('年齡、月份與期數請輸入完整整數');return Number(v);};
 const profile=structuredClone(draft);profile.age=integer('age');profile.cash=parseMoney(text('cash'));
 for(const group of profileGroups)profile[group].forEach((row,i)=>{
  const key=`${group}.${i}.`,kind=text(key+'kind');row.name=text(key+'name');
  if('amount' in row){row.amount=parseMoney(text(key+'amount'));row.endMonth=text(key+'endMonth')===''?null:integer(key+'endMonth');}
  if('openingValue' in row)row.openingValue=parseMoney(text(key+'openingValue'));
  if('openingBalance' in row){row.openingBalance=parseMoney(text(key+'openingBalance'));row.securedAssetId=text(key+'securedAssetId')||null;if(kind==='amortizing'){row.kind='amortizing';row.schedule={annualRatePpm:parsePercentPpm(text(key+'annualRate')),rateMode:text(key+'rateMode') as 'fixed'|'variable',firstPaymentMonth:integer(key+'firstPaymentMonth'),termMonths:integer(key+'termMonths')};}else {row.kind='static';row.schedule=null;}}
  Object.assign(row,{kind});
 });
 return ProfileSchema.parse(profile);
}
