import {test,expect} from '@playwright/test';
import {open,fill,confirm,finance,history} from './helpers/career-ui';
const detailsName='目前人生財務';
test('退休保留兼職，來源、回溯與回憶錄使用相同快照',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await open(page);await confirm(await fill(page));
 await page.getByLabel('人生時間軸',{exact:true}).fill('3');await confirm(await fill(page,'reemployment'));
 await page.getByLabel('人生時間軸',{exact:true}).fill('2');await expect(finance(page)).toContainText('$115,000.00');await expect(finance(page)).toContainText('本月收入 $30,000.00');await expect(finance(page)).toContainText('本月支出 $35,000.00');
 const details=page.getByRole('complementary',{name:detailsName});await details.getByText('查看本月資金來源',{exact:true}).click();await expect(details).toContainText('退休收入');await expect(details).toContainText('兼職');
 await page.getByRole('button',{name:'工作區：退休生活',exact:true}).click();await expect(page.getByRole('dialog',{name:'我的工作'})).toContainText('退休生活');await page.keyboard.press('Escape');
 await page.getByLabel('人生時間軸',{exact:true}).fill('4');await expect(finance(page)).toContainText('$140,000.00');await expect(page.getByRole('button',{name:'工作區：再就業',exact:true})).toBeVisible();
 await page.getByLabel('人生時間軸',{exact:true}).fill('1');await expect(finance(page)).toContainText('$120,000.00');await page.getByLabel('人生時間軸',{exact:true}).fill('2');await expect(finance(page)).toContainText('$115,000.00');
 await page.getByRole('button',{name:'人生回憶錄',exact:true}).click();const memoir=page.getByRole('dialog',{name:'人生回憶錄'});await expect(memoir).toContainText('我的退休');await expect(memoir).toContainText('再就業薪資');await page.keyboard.press('Escape');await history(page,2);
 await page.reload();await expect(page.getByRole('button',{name:'返回目前人生',exact:true})).toHaveCount(0);expect(errors).toEqual([]);
});
test('未來再就業只改分支，保留父退休與已走事件鎖定',async({page})=>{
 await open(page);await confirm(await fill(page));await page.getByLabel('人生時間軸',{exact:true}).fill('2');await page.getByRole('button',{name:'從第 2 月建立分支',exact:true}).click();
 await page.getByLabel('人生時間軸',{exact:true}).fill('3');await confirm(await fill(page,'reemployment'));await history(page,1);
 await page.getByLabel('人生時間軸',{exact:true}).fill('4');await page.getByRole('button',{name:'平行人生',exact:true}).click();const comparison=page.getByRole('region',{name:'平行人生比較'});
 await expect(comparison).toContainText('$105,000.00');await expect(comparison).toContainText('$140,000.00');
 await page.getByRole('button',{name:'編輯',exact:true}).click();await expect(page.getByRole('region',{name:'人生事件',exact:true}).getByRole('button',{name:'編輯此事件'}).first()).toBeDisabled();
 await page.getByLabel('目前人生',{exact:true}).selectOption({index:0});await page.getByLabel('人生時間軸',{exact:true}).fill('4');await expect(finance(page)).toContainText('$105,000.00');await history(page,1);
});
