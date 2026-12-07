import {type Page} from '@playwright/test';
import {open as blank} from './insurance-ui';
import {profileEditor,applyProfile} from './transport-ui';
export {history,events,finances} from './transport-ui';
export {cashflow,fork} from './timeline-ui';
export async function open(page:Page,age=89){
 await blank(page);const d=await profileEditor(page);
 await d.getByLabel('初始現金（元）',{exact:true}).fill('100');await d.getByLabel('初始年齡',{exact:true}).fill(String(age));
 await d.getByRole('button',{name:'新增支出項目',exact:true}).click();const expense=d.getByRole('group',{name:'支出項目 1',exact:true});
 await expense.getByLabel('名稱',{exact:true}).fill('生活');await expense.getByRole('combobox',{name:'種類',exact:true}).selectOption('living');
 await expense.getByLabel('每月金額（元）',{exact:true}).fill('30');
 await d.getByRole('button',{name:'新增持有資產',exact:true}).click();const asset=d.getByRole('group',{name:'持有資產 1',exact:true});
 await asset.getByLabel('名稱',{exact:true}).fill('可出售資產');await asset.getByLabel('期初價值（元）',{exact:true}).fill('300');
 await applyProfile(d);await page.getByRole('button',{name:'體驗',exact:true}).click();
}
export async function plan(page:Page){
 await page.getByRole('button',{name:'檢視缺口選擇'}).click();await page.getByRole('button',{name:'設定可執行危機方案'}).click();
 return page.getByRole('dialog',{name:'可執行危機方案'});
}
export async function adjust(page:Page,amount:string){
 await page.getByRole('button',{name:'設定支出調整',exact:true}).click();const d=page.getByRole('dialog',{name:'設定分項事件'});
 await d.getByLabel('支出項目',{exact:true}).selectOption({index:1});await d.getByLabel('此支出的新月額（元）',{exact:true}).fill(amount);
 await d.getByRole('button',{name:'預覽完整期間影響'}).click();await d.getByRole('button',{name:'確認套用事件變更'}).click();
}
