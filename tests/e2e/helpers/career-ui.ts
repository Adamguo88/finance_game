import {expect,type Page} from '@playwright/test';
const entry=process.env.PLAYWRIGHT_ENTRY_PATH??'/';
export const finance=(page:Page)=>page.getByRole('region',{name:'本局財務資源'});
export const events=(page:Page)=>page.getByRole('region',{name:'人生事件',exact:true});
export async function history(page:Page,count:number){
 await page.getByRole('button',{name:'人生分支',exact:true}).click();
 await expect(page.getByRole('dialog',{name:'人生分支管理'}).getByText(`查看完整修改紀錄（${count} 筆）`,{exact:true})).toBeVisible();
 await page.keyboard.press('Escape');
}
export async function open(page:Page){
 await page.goto(entry);
 await page.getByRole('button',{name:'開始我的人生旅程',exact:true}).click();
 await page.getByRole('button',{name:'填入範例資料',exact:true}).click();
 await page.getByLabel('初始年齡',{exact:true}).fill('89');
 await page.getByRole('button',{name:'下一步',exact:true}).click();
 await page.getByRole('button',{name:'新增收入',exact:true}).click();
 const side=page.getByRole('group',{name:'收入 2',exact:true});
 await side.getByLabel('名稱',{exact:true}).fill('兼職');
 await side.getByRole('combobox').selectOption('side');
 await side.getByLabel('收入金額（元）',{exact:true}).fill('10000');
 await page.getByRole('button',{name:'下一步',exact:true}).click();
 await page.getByText('展開支出明細',{exact:true}).click();
 await page.getByRole('group',{name:'支出 2',exact:true}).getByLabel('支出金額（元）',{exact:true}).fill('10000');
 await page.getByRole('button',{name:'下一步',exact:true}).click();
 await page.getByLabel('可動用現金（元）',{exact:true}).fill('100000');
 await page.getByRole('button',{name:'下一步',exact:true}).click();
 await page.getByRole('button',{name:'建立這段人生',exact:true}).click();
 await page.getByRole('button',{name:'編輯',exact:true}).click();
}
export async function start(page:Page,type:'retirement'|'reemployment'='retirement'){await page.getByRole('button',{name:'退休與再就業',exact:true}).click();await page.getByRole('button',{name:type==='retirement'?'規劃退休':'規劃再就業',exact:true}).click();return page.getByRole('dialog',{name:'設定退休與再就業',exact:true});}
export async function fill(page:Page,type:'retirement'|'reemployment'='retirement'){const d=await start(page,type);await d.getByLabel('計畫名稱',{exact:true}).fill(type==='retirement'?'我的退休':'再次工作');await d.getByLabel('生效月份',{exact:true}).fill(type==='retirement'?'2':'4');if(type==='retirement')await d.getByRole('checkbox',{name:'薪資 · 第0月起',exact:true}).check();await d.getByRole('button',{name:'新增一筆收入'}).click();await d.getByLabel('收入名稱',{exact:true}).fill(type==='retirement'?'退休收入':'再就業薪資');await d.getByLabel('收入分類',{exact:true}).selectOption(type==='retirement'?'pension':'salary');await d.getByLabel('每月金額（元）',{exact:true}).fill(type==='retirement'?'20000':'40000');await d.getByRole('button',{name:'新增一筆預算'}).click();await d.getByLabel('指定支出',{exact:true}).selectOption({label:'生活費 · 第0月起'});await d.getByLabel('新月額（元）',{exact:true}).fill(type==='retirement'?'25000':'30000');return d;}
export async function confirm(d:ReturnType<Page['getByRole']>){await d.getByRole('button',{name:'預覽完整退休影響'}).click();await d.getByRole('button',{name:'確認套用退休變更'}).click();}
