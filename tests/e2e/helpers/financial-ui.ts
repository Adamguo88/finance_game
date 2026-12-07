import {type Page} from '@playwright/test';
import {open as blank} from './insurance-ui';
import {profileEditor,applyProfile} from './transport-ui';
export {history,events,finances} from './transport-ui';
export async function open(page:Page,endedIncome=false){
 await blank(page);const d=await profileEditor(page);await d.getByLabel('初始現金（元）',{exact:true}).fill('100000');
 for(const [index,name,kind,amount] of [[1,'薪資','salary','50000'],[2,'兼職','side','10000']] as const){
  await d.getByRole('button',{name:'新增收入來源',exact:true}).click();const row=d.getByRole('group',{name:`收入來源 ${index}`,exact:true});
  await row.getByLabel('名稱',{exact:true}).fill(name);await row.getByRole('combobox',{name:'種類',exact:true}).selectOption(kind);
  await row.getByLabel('每月金額（元）',{exact:true}).fill(amount);
  if(endedIncome&&index===1)await row.getByLabel('結束月份（此月起不入帳；空白為持續）',{exact:true}).fill('2');
 }
 for(const [index,name,kind,amount] of [[1,'生活費','living','20000'],[2,'租金','rent','10000']] as const){
  await d.getByRole('button',{name:'新增支出項目',exact:true}).click();const row=d.getByRole('group',{name:`支出項目 ${index}`,exact:true});
  await row.getByLabel('名稱',{exact:true}).fill(name);await row.getByRole('combobox',{name:'種類',exact:true}).selectOption(kind);
  await row.getByLabel('每月金額（元）',{exact:true}).fill(amount);
 }
 for(const [index,name,balance,first] of [[1,'貸款甲','1200','1'],[2,'貸款乙','2400','2']] as const){
  await d.getByRole('button',{name:'新增負債',exact:true}).click();const row=d.getByRole('group',{name:`負債 ${index}`,exact:true});
  await row.getByLabel('名稱',{exact:true}).fill(name);await row.getByRole('combobox',{name:'種類',exact:true}).selectOption('amortizing');
  await row.getByLabel('期初本金（元）',{exact:true}).fill(balance);await row.getByLabel('年利率（%）',{exact:true}).fill('0');
  await row.getByLabel('第一付款月',{exact:true}).fill(first);await row.getByLabel('付款期數',{exact:true}).fill('12');
 }
 await applyProfile(d);
}
export async function add(page:Page,name:string){await page.getByRole('button',{name,exact:true}).click();return page.getByRole('dialog',{name:'設定分項事件',exact:true});}
export async function apply(d:ReturnType<Page['getByRole']>){await d.getByRole('button',{name:'預覽完整期間影響'}).click();await d.getByRole('button',{name:'確認套用事件變更'}).click();}
