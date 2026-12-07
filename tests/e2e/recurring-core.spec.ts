import {test,expect} from '@playwright/test';
import {open,overview,fill,apply,history,finances} from './helpers/recurring-ui';
test('週期只在到期過帳，費用分列，回溯、來源與回憶錄一致',async({page})=>{
 await open(page,{cycle:true});const timeline=page.getByLabel('人生時間軸',{exact:true});
 await timeline.fill('1');await expect(finances(page)).toContainText('本月支出 $0.00');
 await timeline.fill('2');await expect(finances(page)).toContainText('$898.00');await expect(finances(page)).toContainText('本月支出 $102.00');
 const details=page.getByRole('complementary',{name:'目前人生財務'});await details.getByText('查看本月資金來源',{exact:true}).click();
 await expect(details).toContainText('明確旅遊預算');await expect(details).toContainText('-$100.00');await expect(details).toContainText('-$2.00');
 await timeline.fill('5');await expect(finances(page)).toContainText('$796.00');await timeline.fill('2');await expect(finances(page)).toContainText('$898.00');
 await page.getByRole('button',{name:'人生回憶錄',exact:true}).click();await expect(page.getByRole('dialog',{name:'人生回憶錄'})).toContainText('明確旅遊預算');
 await page.keyboard.press('Escape');await history(page,2);await page.reload();await expect(page.getByRole('button',{name:'返回目前人生',exact:true})).toHaveCount(0);
});
test('分支終止月份不扣款，保留原人生未來排程與歷史',async({page})=>{
 await open(page,{cycle:true});await page.getByLabel('人生時間軸',{exact:true}).fill('2');
 await page.getByRole('button',{name:'從第 2 月建立分支',exact:true}).click();const panel=await overview(page);
 await panel.getByRole('button',{name:'規劃終止：明確旅遊預算',exact:true}).click();const d=page.getByRole('dialog',{name:'設定週期計畫'});
 await d.getByLabel('發生月份',{exact:true}).fill('5');await apply(d);await history(page,1);
 await page.getByLabel('人生時間軸',{exact:true}).fill('5');const comparison=page.getByRole('region',{name:'平行人生比較'});
 await expect(comparison).toContainText('$796.00');await expect(comparison).toContainText('$898.00');
 await page.getByLabel('目前人生',{exact:true}).selectOption({index:0});await page.getByLabel('人生時間軸',{exact:true}).fill('5');
 await expect(finances(page)).toContainText('$796.00');await history(page,2);
});
test('定期投入本金不當收入，每次費用獨立，非到期月不扣款',async({page})=>{
 await open(page,{investment:true});await page.locator('header').getByRole('button',{name:'投資與環境',exact:true}).click();
 await page.getByRole('dialog',{name:'投資與環境總覽'}).getByRole('button',{name:'規劃定期投入',exact:true}).click();
 const d=page.getByRole('dialog',{name:'設定週期計畫'});await fill(d,{name:'定期投入',fee:'1',first:'1',interval:'2',end:'7'});await apply(d);
 await page.getByLabel('人生時間軸',{exact:true}).fill('1');await expect(finances(page)).toContainText('$899.00');
 await expect(finances(page)).toContainText('本月收入 $0.00');await expect(finances(page)).toContainText('本月支出 $1.00');
 await page.getByLabel('人生時間軸',{exact:true}).fill('2');await expect(finances(page)).toContainText('$899.00');await expect(finances(page)).toContainText('本月支出 $0.00');
 await page.getByLabel('人生時間軸',{exact:true}).fill('5');await expect(finances(page)).toContainText('$697.00');await expect(finances(page)).toContainText('資產$400.00');await history(page,2);
});
