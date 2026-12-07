import {test,expect,type Page} from '@playwright/test';
import {open,history,finances,events} from './helpers/financial-ui';
import {fill,add} from './helpers/family-plan-ui';
async function prepare(page:Page){
 await open(page);await page.getByRole('button',{name:'家庭與教育',exact:true}).click();await page.getByRole('button',{name:'管理初始成員',exact:true}).click();
 await page.getByRole('button',{name:'新增初始成員',exact:true}).click();await page.getByLabel('名稱',{exact:true}).fill('成員');await page.getByRole('combobox',{name:'關係',exact:true}).selectOption('child');
 await page.getByRole('button',{name:'預覽完整家庭影響'}).click();await page.getByRole('button',{name:'確認套用家庭變更'}).click();
 const d=await fill(page);await d.getByLabel('計畫名稱',{exact:true}).fill('教育計畫');await d.getByRole('button',{name:'預覽完整家庭影響'}).click();await d.getByRole('button',{name:'確認套用家庭變更'}).click();
}
test('教育費用與獨立貸款重播精確，來源、回憶錄與編輯內容一致',async({page})=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await prepare(page);
 await page.getByLabel('人生時間軸',{exact:true}).fill('3');await expect(finances(page)).toContainText('本月支出 $56,000.00');await expect(finances(page)).toContainText('貸款本息 $300.00');
 const details=page.getByRole('complementary',{name:'目前人生財務'});await details.getByText('查看本月資金來源',{exact:true}).click();
 await expect(details.getByRole('table').last()).toContainText('明確註冊費');await expect(details.getByRole('table').last()).toContainText('第一段');
 await page.getByRole('button',{name:'人生回憶錄',exact:true}).click();const memoir=page.getByRole('dialog',{name:'人生回憶錄'});await expect(memoir).toContainText('家庭費用計畫');await expect(memoir).toContainText('教育計畫');await page.keyboard.press('Escape');
 await page.getByLabel('人生時間軸',{exact:true}).fill('0');await events(page).getByRole('button',{name:'編輯此事件'}).click();const d=page.getByRole('dialog',{name:'設定家庭計畫',exact:true});await expect(d.getByLabel('計畫名稱',{exact:true})).toHaveValue('教育計畫');await page.keyboard.press('Escape');await history(page,3);
 await page.getByLabel('人生時間軸',{exact:true}).fill('3');await expect(finances(page)).toContainText('本月支出 $56,000.00');await page.reload();await expect(page.getByRole('button',{name:'返回目前人生',exact:true})).toHaveCount(0);expect(errors).toEqual([]);
});
test('複製教育計畫在未來分支明確終止，不退款也不改原人生',async({page})=>{
 await prepare(page);await page.getByLabel('人生時間軸',{exact:true}).fill('2');await page.getByRole('button',{name:'從第 2 月建立分支',exact:true}).click();
 const d=await add(page,true);await d.getByLabel('指定家庭計畫',{exact:true}).selectOption({index:1});await d.getByLabel('發生月份',{exact:true}).fill('3');
 await d.getByRole('button',{name:'預覽完整家庭影響'}).click();await d.getByRole('button',{name:'確認套用家庭變更'}).click();await history(page,1);
 await page.getByLabel('人生時間軸',{exact:true}).fill('3');await expect(finances(page)).toContainText('本月支出 $30,000.00');
 await page.getByRole('button',{name:'平行人生',exact:true}).click();const comparison=page.getByRole('region',{name:'平行人生比較'});await expect(comparison).toContainText('本月支出 $56,000.00');await expect(comparison).toContainText('本月支出 $30,000.00');
 await page.getByLabel('目前人生',{exact:true}).selectOption({index:0});await page.getByLabel('人生時間軸',{exact:true}).fill('3');await expect(finances(page)).toContainText('本月支出 $56,000.00');await history(page,3);
});
