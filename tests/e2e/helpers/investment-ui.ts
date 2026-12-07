import {expect,type Page,type Locator} from '@playwright/test';
import {eventNames} from '../../../src/app/event-form';
import {investmentEventTypes} from '../../../src/app/investment-form';
import {open as blank,profileEditor,applyProfile,history} from './transport-ui';
export {history,events,finances} from './transport-ui';
export async function open(page:Page,core=false){
 await blank(page,'none');const d=await profileEditor(page);
 await d.getByLabel('初始現金（元）',{exact:true}).fill(core?'10000':'100000');
 for(let i=1;i<=(core?1:2);i++){
  await d.getByRole('button',{name:'新增持有資產',exact:true}).click();
  const asset=d.getByRole('group',{name:`持有資產 ${i}`,exact:true});
  await asset.getByLabel('名稱',{exact:true}).fill(i===1?'合成投資':'其他資產');
  await asset.getByRole('combobox',{name:'種類',exact:true}).selectOption(i===1?'investment':'other');
  await asset.getByLabel('期初價值（元）',{exact:true}).fill('10000');
 }
 if(!core){
  await d.getByRole('button',{name:'新增支出項目',exact:true}).click();
  const expense=d.getByRole('group',{name:'支出項目 1',exact:true});
  await expense.getByLabel('名稱',{exact:true}).fill('生活費');
  await expense.getByRole('combobox',{name:'種類',exact:true}).selectOption('living');
  await expense.getByLabel('每月金額（元）',{exact:true}).fill('1000');
  await d.getByRole('button',{name:'新增負債',exact:true}).click();
  const loan=d.getByRole('group',{name:'負債 1',exact:true});
  await loan.getByLabel('名稱',{exact:true}).fill('可變貸款');
  await loan.getByRole('combobox',{name:'種類',exact:true}).selectOption('amortizing');
  await loan.getByLabel('期初本金（元）',{exact:true}).fill('1000');
  await loan.getByLabel('年利率（%）',{exact:true}).fill('0');
  await loan.getByRole('combobox',{name:'利率假設',exact:true}).selectOption('variable');
  await loan.getByLabel('第一付款月',{exact:true}).fill('1');
  await loan.getByLabel('付款期數',{exact:true}).fill('12');
 }
 await applyProfile(d);await history(page,1);
}
export async function choose(page:Page,type:typeof investmentEventTypes[number]){
 await page.getByRole('button',{name:'編輯',exact:true}).click();
 await page.getByRole('button',{name:'開啟人生事件庫',exact:true}).click();
 await page.getByRole('dialog',{name:'人生事件庫'}).getByRole('button',{name:'設定：'+eventNames[type],exact:true}).click();
 return page.getByRole('dialog',{name:'設定投資與環境',exact:true});
}
export async function fill(d:Locator,type:typeof investmentEventTypes[number]){
 if(type==='investmentStart')await d.getByLabel('投資來源名稱',{exact:true}).fill('新的投資');
 if(['investmentReturn','investmentTransfer','assetRevalue','assetGrowth'].includes(type))
  await d.getByLabel('指定資產',{exact:true}).selectOption({label:(type.startsWith('asset')?'其他資產':'合成投資')+' · 第0月起'});
 if(type==='investmentTransfer'){
  await d.getByLabel('本金方向',{exact:true}).selectOption('in');
  await d.getByLabel('本金金額（元）',{exact:true}).fill('5000');await d.getByLabel('本次費用（元）',{exact:true}).fill('100');
 }
 if(['investmentReturn','expenseInflation','assetGrowth'].includes(type)){
  await d.getByLabel('每月比例（%）',{exact:true}).fill('1');
  await d.getByLabel('假設結束月份（留空至人生終點）',{exact:true}).fill('4');
 }
 if(type==='expenseInflation')await d.getByRole('checkbox',{name:'生活費 · 第0月起',exact:true}).check();
 if(type==='loanRateChange'){
  await d.getByLabel('指定可變貸款',{exact:true}).selectOption({label:'可變貸款 · 第0月起'});
  await d.getByLabel('名目年利率（%）',{exact:true}).fill('12');
 }
 if(type==='assetRevalue')await d.getByLabel('明確資產新價（元）',{exact:true}).fill('8000');
 if(type==='assumptionEnd')await d.getByLabel('指定原假設',{exact:true}).selectOption({index:1});
}
export async function confirm(d:Locator){
 await d.getByRole('button',{name:'預覽完整投資環境影響'}).click();
 await expect(d.getByRole('region',{name:'投資與環境影響預覽'})).toContainText('完整期間第0–12月');
 await d.getByRole('button',{name:'確認套用投資環境變更'}).click();
}
export async function overview(page:Page){
 await page.locator('header').getByRole('button',{name:'投資與環境',exact:true}).click();
 return page.getByRole('dialog',{name:'投資與環境總覽'});
}
