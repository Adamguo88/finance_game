import {test,expect} from '@playwright/test';
import {open,choose,fill,confirm,history,finances,overview} from './helpers/investment-ui';
test('報酬只計期初持有值，投入不是收入，明確終止不重估且回溯一致',async({page})=>{
 await open(page,true);let d=await choose(page,'investmentReturn');await fill(d,'investmentReturn');await confirm(d);
 d=await choose(page,'investmentTransfer');await fill(d,'investmentTransfer');await confirm(d);
 await page.getByLabel('人生時間軸',{exact:true}).fill('1');
 d=await choose(page,'assumptionEnd');await fill(d,'assumptionEnd');await confirm(d);
 const timeline=page.getByLabel('人生時間軸',{exact:true});await timeline.fill('1');
 await expect(finances(page)).toContainText('可動用現金$4,900.00');
 await expect(finances(page)).toContainText('資產$15,100.00');await expect(finances(page)).toContainText('本月收入 $0.00');
 let panel=await overview(page);await expect(panel).toContainText('本月非現金重估 $100.00');await page.keyboard.press('Escape');
 await timeline.fill('2');await expect(finances(page)).toContainText('資產$15,100.00');
 panel=await overview(page);await expect(panel).toContainText('本月非現金重估 $0.00');await page.keyboard.press('Escape');
 await timeline.fill('1');await expect(finances(page)).toContainText('可動用現金$4,900.00');
 await page.getByRole('button',{name:'人生回憶錄',exact:true}).click();const memoir=page.getByRole('dialog',{name:'人生回憶錄'});
 await expect(memoir).toContainText('投資本金轉換');await expect(memoir).toContainText('環境假設終止');await page.keyboard.press('Escape');
 await history(page,4);await page.reload();await expect(page.getByRole('button',{name:'返回目前人生',exact:true})).toHaveCount(0);
});
