import type {ProfileV3} from '@/domain/model-v3';
import {ProfileV3Schema} from '@/domain/model-v3';
import {parseMigrationMoney} from './itemized-migration';
import {parsePercentPpm} from './itemized-event-form';
export const profileGroupsV3=['incomes','expenses','assets','liabilities'] as const;
export function readProfileFormV3(draft:ProfileV3,data:FormData):ProfileV3{
 const text=(key:string)=>{const v=data.get(key);if(typeof v!=='string')throw Error('請填寫完整初始資料');return v;};
 const integer=(key:string)=>{const v=text(key);if(!/^\d{1,5}$/.test(v))throw Error('年齡、月份與期數請輸入完整整數');return Number(v);};
 const profile=structuredClone(draft);profile.age=integer('age');profile.cash=parseMigrationMoney(text('cash'));
 for(const group of profileGroupsV3)profile[group].forEach((row,i)=>{
  const key=`${group}.${i}.`,kind=text(key+'kind');row.name=text(key+'name');
  if('amount' in row){row.amount=parseMigrationMoney(text(key+'amount'));row.endMonth=text(key+'endMonth')===''?null:integer(key+'endMonth');}
  if('openingValue' in row)row.openingValue=parseMigrationMoney(text(key+'openingValue'));
  if('openingBalance' in row){row.openingBalance=parseMigrationMoney(text(key+'openingBalance'));row.securedAssetId=text(key+'securedAssetId')||null;if(kind==='amortizing'){row.kind='amortizing';row.schedule={annualRatePpm:parsePercentPpm(text(key+'annualRate')),rateMode:text(key+'rateMode') as 'fixed'|'variable',firstPaymentMonth:integer(key+'firstPaymentMonth'),termMonths:integer(key+'termMonths')};}else {row.kind='static';row.schedule=null;}}
  Object.assign(row,{kind});
 });
 return ProfileV3Schema.parse(profile);
}
