import {test,expect,type Page} from '@playwright/test';
import {open as start,fork,history,finances} from './helpers/timeline-ui';
import {open as withMember,fill as education} from './helpers/family-plan-ui';
async function panel(page:Page){await page.getByRole('button',{name:'家庭與教育',exact:true}).click();return page.getByRole('dialog',{name:'家庭與教育',exact:true});}
async function plan(page:Page){await withMember(page);const d=await education(page);await d.getByRole('button',{name:'預覽完整家庭影響'}).click();await d.getByRole('button',{name:'確認套用家庭變更'}).click();}
test('初始家庭只明確設定成員，不推測費用，預覽取消及確認保留歷史',async({page})=>{
 await start(page);const before=await finances(page).innerText();let d=await panel(page);
 async function draft(){await d.getByRole('button',{name:'管理初始成員',exact:true}).click();await d.getByRole('button',{name:'新增初始成員',exact:true}).click();await d.getByLabel('名稱',{exact:true}).fill('我的家人');await d.getByRole('combobox',{name:'關係',exact:true}).selectOption('partner');await d.getByRole('button',{name:'預覽完整家庭影響'}).click();}
 await expect(d).toContainText('沒有設定代表未指定');await draft();await expect(d.getByRole('region',{name:'家庭影響預覽'})).toContainText('13 個月家庭狀態不同，0 個月金額不同');
 await page.keyboard.press('Escape');await expect(page.getByRole('button',{name:'家庭與教育',exact:true})).toBeFocused();expect(await finances(page).innerText()).toBe(before);await expect(page.getByRole('button',{name:'撤銷修改',exact:true})).toBeDisabled();
 d=await panel(page);await draft();for(const v of [{width:1280,height:800},{width:1440,height:900},{width:1920,height:1080}]){await page.setViewportSize(v);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(await d.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);}
 await d.getByRole('button',{name:'確認套用家庭變更'}).click();expect(await finances(page).innerText()).toBe(before);await history(page,1);
 d=await panel(page);await d.getByRole('button',{name:'管理初始成員',exact:true}).click();await expect(d.getByLabel('名稱',{exact:true})).toHaveValue('我的家人');await expect(d.getByRole('combobox',{name:'關係',exact:true})).toHaveValue('partner');await page.keyboard.press('Escape');
 await page.reload();await expect(page.getByRole('button',{name:'返回目前人生',exact:true})).toHaveCount(0);
});
test('計畫引用須明確重指定，金額與歷史同次保留',async({page})=>{
 await plan(page);let d=await panel(page);await d.getByRole('button',{name:'管理初始成員',exact:true}).click();
 await d.getByRole('button',{name:'移除成員 1',exact:true}).click();await d.getByRole('button',{name:'新增初始成員',exact:true}).click();await d.getByLabel('名稱',{exact:true}).fill('成員');await d.getByRole('combobox',{name:'關係',exact:true}).selectOption('dependent');
 await d.getByRole('button',{name:'預覽完整家庭影響'}).click();await expect(d.getByRole('alert')).toBeVisible();const binding=d.getByRole('group',{name:'已移除成員的引用'}).getByRole('combobox');await expect(binding).toHaveCount(1);await binding.selectOption({index:1});
 await d.getByRole('button',{name:'預覽完整家庭影響'}).click();await d.getByRole('combobox',{name:'比較家庭月份'}).selectOption('3');await expect(d.getByRole('region',{name:'候選家庭狀態'})).toContainText('$26,000.00');await expect(d.getByRole('region',{name:'家庭影響預覽'})).toContainText('0 個月金額不同');
 await d.getByRole('button',{name:'確認套用家庭變更'}).click();await history(page,3);
 await page.getByLabel('人生時間軸',{exact:true}).fill('3');d=await panel(page);await expect(d.getByRole('region',{name:'目前家庭計畫'})).toContainText('本月費用 $26,000.00');await d.getByRole('button',{name:'查看計畫來源'}).click();await expect(d).toHaveCount(0);await expect(page.getByLabel('人生時間軸',{exact:true})).toHaveValue('2');
 await page.getByLabel('人生時間軸',{exact:true}).fill('0');await page.getByRole('region',{name:'人生事件',exact:true}).getByRole('button',{name:'編輯此事件'}).click();const edit=page.getByRole('dialog',{name:'設定家庭計畫'});await expect(edit.getByLabel('指定成員',{exact:true}).locator('option:checked')).toContainText('成員');await expect(edit.getByRole('group',{name:'費用分段 1',exact:true}).getByLabel('每月金額（元）',{exact:true})).toHaveValue('6000.00');
});
test('修改清除預覽、非法有效期間拒絕，分支初始家庭保持鎖定',async({page})=>{
 await plan(page);const child=await fork(page,2,'獨立家庭');await page.getByLabel('目前人生',{exact:true}).selectOption({index:0});let d=await panel(page);
 await d.getByRole('button',{name:'管理初始成員',exact:true}).click();await d.getByRole('button',{name:'預覽完整家庭影響'}).click();await expect(d.getByRole('button',{name:'確認套用家庭變更'})).toBeVisible();
 await d.getByLabel('結束月份',{exact:false}).fill('4');await expect(d.getByRole('button',{name:'確認套用家庭變更'})).toHaveCount(0);await d.getByRole('button',{name:'預覽完整家庭影響'}).click();await expect(d.getByRole('alert')).toBeVisible();await page.keyboard.press('Escape');await history(page,2);
 await page.getByLabel('目前人生',{exact:true}).selectOption(child);d=await panel(page);await expect(d.getByRole('button',{name:'管理初始成員',exact:true})).toBeDisabled();await expect(d).toContainText('這個分支自己的家庭狀態');await page.keyboard.press('Escape');await expect(page.getByRole('button',{name:'撤銷修改',exact:true})).toBeDisabled();
});
