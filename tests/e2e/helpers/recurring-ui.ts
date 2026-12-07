import {type Page,type Locator} from '@playwright/test';
import {open as blank} from './insurance-ui';
import {profileEditor,applyProfile} from './transport-ui';
export {history,events,finances} from './transport-ui';
export async function open(page:Page,{cash='1000',investment=false,cycle=false,age=89}={}){
 await blank(page);
 if(cash!=='0'||investment||age!==89){
  const d=await profileEditor(page);await d.getByLabel('初始現金（元）',{exact:true}).fill(cash);await d.getByLabel('初始年齡',{exact:true}).fill(String(age));
  if(investment){
   await d.getByRole('button',{name:'新增持有資產',exact:true}).click();
   const asset=d.getByRole('group',{name:'持有資產 1',exact:true});
   await asset.getByLabel('名稱',{exact:true}).fill('明確投資');
   await asset.getByRole('combobox',{name:'種類',exact:true}).selectOption('investment');
   await asset.getByLabel('期初價值（元）',{exact:true}).fill('100');
  }
  await applyProfile(d);
 }
 if(cycle){const d=await expenseForm(page);await fill(d,{name:'明確旅遊預算'});await apply(d);}
}
export async function overview(page:Page){
 await page.locator('header').getByRole('button',{name:'週期計畫',exact:true}).click();
 return page.getByRole('dialog',{name:'週期計畫總覽',exact:true});
}
export async function expenseForm(page:Page){const o=await overview(page);await o.getByRole('button',{name:'新增週期支出',exact:true}).click();return page.getByRole('dialog',{name:'設定週期計畫',exact:true});}
export async function fill(d:Locator,{name='明確週期',amount='100',fee='2',first='2',interval='3',end='12'}={}){
 await d.getByLabel('週期名稱',{exact:true}).fill(name);
 if(await d.getByLabel('綁定成員',{exact:true}).count())await d.getByLabel('綁定成員',{exact:true}).selectOption('none');
 await d.getByLabel(/每次(支出金額|投入本金)（元）/).fill(amount);
 await d.getByLabel('每次費用（元）',{exact:true}).fill(fee);
 await d.getByLabel('首次發生月份',{exact:true}).fill(first);
 await d.getByLabel('間隔月數',{exact:true}).fill(interval);
 await d.getByLabel('週期終點',{exact:true}).selectOption('month');
 await d.getByLabel('排除終點月份',{exact:true}).fill(end);
}
export async function apply(d:Locator){await d.getByRole('button',{name:'預覽完整週期影響',exact:true}).click();await d.getByRole('button',{name:'確認套用週期變更',exact:true}).click();}
