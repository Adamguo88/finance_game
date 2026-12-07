import {test,expect} from '@playwright/test';
import {open,add,confirm,history,events,finances,selectSource,garage} from './helpers/transport-ui';
test('超額提前還本候選拒絕，不覆寫本局或產生歷史',async({page})=>{
 await open(page);const before=await finances(page).innerText();
 const d=await add(page,'loanPrepay');await d.getByLabel('發生月份',{exact:true}).fill('2');
 await selectSource(d,'指定負債','原車貸');await d.getByLabel('額外還本（元）',{exact:true}).fill('10000000000');
 await d.getByLabel('提前還款模式',{exact:true}).selectOption('recast');
 await d.getByRole('button',{name:'預覽完整交通影響'}).click();await expect(d.getByRole('alert')).toBeVisible();
 await expect(d.getByRole('button',{name:'確認套用交通變更'})).toHaveCount(0);await page.keyboard.press('Escape');
 expect(await finances(page).innerText()).toBe(before);await expect(events(page).locator('ol>li')).toHaveCount(0);await history(page,1);
});
test('部分提前還本當月保留原月付，下月起重算，回溯值不漂移',async({page})=>{
 await open(page,'recast');const d=await add(page,'loanPrepay');
 await d.getByLabel('發生月份',{exact:true}).fill('1');await selectSource(d,'指定負債','貸款');
 await d.getByLabel('額外還本（元）',{exact:true}).fill('3000');await d.getByLabel('提前還款模式',{exact:true}).selectOption('recast');await confirm(d);
 await page.getByLabel('人生時間軸',{exact:true}).fill('1');await expect(finances(page)).toContainText('貸款本息 $4,000.00');
 await page.getByLabel('人生時間軸',{exact:true}).fill('2');await expect(finances(page)).toContainText('貸款本息 $666.67');
 const before=await finances(page).innerText();await page.getByLabel('人生時間軸',{exact:true}).fill('3');await page.getByLabel('人生時間軸',{exact:true}).fill('2');
 expect(await finances(page).innerText()).toBe(before);await history(page,2);
 const panel=await garage(page);await expect(panel).toContainText('排程月付 $666.67');
 await page.keyboard.press('Escape');await page.reload();await expect(page.getByRole('button',{name:'返回目前人生',exact:true})).toHaveCount(0);
});
