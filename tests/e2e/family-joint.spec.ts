import {test,expect,type Page} from '@playwright/test';
const entry=process.env.PLAYWRIGHT_ENTRY_PATH??'/';
async function library(page:Page,education:boolean,name:string){await page.getByRole('button',{name:'家庭與教育',exact:true}).click();await page.getByRole('button',{name:education?'規劃扶養與教育計畫':'規劃家庭事件',exact:true}).click();await page.getByRole('button',{name:'設定：'+name,exact:true}).click();}
for(const viewport of [{width:1280,height:800},{width:1440,height:900},{width:1920,height:1080}])test(`一次性家庭教育、分支比較與重整結束 at ${viewport.width}`,async({page})=>{
 test.setTimeout(60000);await page.setViewportSize(viewport);const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await page.goto(entry);await page.getByRole('button',{name:'開始我的人生旅程'}).click();await page.getByRole('button',{name:'填入範例資料',exact:true}).click();await page.getByLabel('人生名稱',{exact:true}).fill('聯合驗收人生');await page.getByLabel('初始年齡',{exact:true}).fill('89');for(let i=0;i<4;i++)await page.getByRole('button',{name:'下一步',exact:true}).click();await page.getByRole('button',{name:'建立這段人生',exact:true}).click();await expect(page.getByRole('img',{name:/^家庭區：/})).toHaveAttribute('data-active-members','0');
 await page.getByRole('button',{name:'家庭與教育',exact:true}).click();await page.getByRole('button',{name:'管理初始成員',exact:true}).click();await page.getByRole('button',{name:'新增初始成員',exact:true}).click();await page.getByLabel('名稱',{exact:true}).fill('明確家人');await page.getByRole('combobox',{name:'關係',exact:true}).selectOption('child');await page.getByRole('button',{name:'預覽完整家庭影響'}).click();await page.getByRole('button',{name:'確認套用家庭變更'}).click();
 await library(page,true,'扶養與教育計畫');const plan=page.getByRole('dialog',{name:'設定家庭計畫',exact:true});await plan.getByLabel('發生月份',{exact:true}).fill('2');await plan.getByLabel('計畫名稱',{exact:true}).fill('明確教育');await plan.getByLabel('指定成員',{exact:true}).selectOption({index:1});await plan.getByLabel('計畫用途',{exact:true}).selectOption('education');for(const [index,start,end,amount]of [[1,'3','6','6000'],[2,'6','8','1000']] as const){await plan.getByRole('button',{name:'新增費用分段',exact:true}).click();const row=plan.getByRole('group',{name:'費用分段 '+index,exact:true});await row.getByLabel('分段名稱',{exact:true}).fill('第'+index+'段');await row.getByLabel('開始月份',{exact:true}).fill(start);await row.getByLabel('結束月份',{exact:false}).fill(end);await row.getByLabel('每月金額（元）',{exact:true}).fill(amount);}await plan.getByRole('button',{name:'新增一次成本',exact:true}).click();const once=plan.getByRole('group',{name:'一次成本 1',exact:true});await once.getByLabel('成本名稱',{exact:true}).fill('註冊費');await once.getByLabel('入帳月份',{exact:true}).fill('3');await once.getByLabel('一次金額（元）',{exact:true}).fill('20000');await plan.getByRole('button',{name:'預覽完整家庭影響'}).click();await plan.getByRole('button',{name:'確認套用家庭變更'}).click();await page.getByRole('button',{name:'編輯',exact:true}).click();
 const timeline=page.getByRole('region',{name:'多軌事件時間軸'});await expect(timeline.getByRole('button',{name:/^計畫分段：第1段/})).toBeAttached();await expect(timeline.getByRole('button',{name:/^計畫一次成本：註冊費/})).toBeAttached();const planCard=timeline.getByRole('button',{name:/^時間軸：扶養與教育計畫/});await planCard.focus();await page.keyboard.press('ArrowRight');await expect(plan).toBeVisible();await expect(plan.getByLabel('發生月份',{exact:true})).toHaveValue('3');await plan.getByRole('button',{name:'預覽完整家庭影響'}).click();await page.keyboard.press('Escape');await planCard.focus();await page.keyboard.press('Enter');await expect(plan.getByLabel('發生月份',{exact:true})).toHaveValue('2');await page.keyboard.press('Escape');
 await library(page,false,'一次收支');const gift=page.getByRole('dialog',{name:'設定家庭事件',exact:true});await gift.getByLabel('發生月份',{exact:true}).fill('3');await gift.getByLabel('名稱',{exact:true}).fill('明確贈與');await gift.getByLabel('收支方向',{exact:true}).selectOption('income');await gift.getByLabel('用途',{exact:true}).selectOption('gift');await gift.getByLabel('指定成員',{exact:true}).selectOption({index:1});await gift.getByLabel('一次金額（元）',{exact:true}).fill('10000');await gift.getByRole('button',{name:'預覽完整家庭影響'}).click();await gift.getByRole('button',{name:'確認套用家庭變更'}).click();await page.getByLabel('人生時間軸',{exact:true}).fill('3');const finance=page.getByRole('region',{name:'本局財務資源'}),details=page.getByRole('complementary',{name:'目前人生財務'});await expect(finance).toContainText('本月收入 $60,000.00');await expect(finance).toContainText('本月支出 $56,000.00');await expect(finance).toContainText('$844,000.00');await expect(page.getByRole('img',{name:/^扶養與教育區：/})).toHaveAttribute('data-month-cost','2600000');await expect(page.getByRole('img',{name:/^家庭區：/})).toHaveAttribute('data-active-members','1');await details.getByText('查看本月資金來源',{exact:true}).click();await expect(details).toContainText('註冊費');await expect(details).toContainText('明確贈與');
 await page.getByRole('button',{name:'體驗',exact:true}).click();await page.getByLabel('人生時間軸',{exact:true}).fill('2');await page.getByRole('button',{name:'播放人生',exact:true}).click();await expect(page.getByLabel('人生時間軸',{exact:true})).toHaveValue('3');const arrival=page.getByRole('dialog',{name:'當月事件回看'});await expect(arrival).toContainText('明確贈與');await arrival.getByRole('button',{name:'查看當月生活與資金'}).click();await expect(arrival.getByRole('table',{name:'當月實際資金來源'})).toContainText('註冊費');await arrival.getByRole('button',{name:'略過當月演出，留在本月'}).click();await page.getByLabel('人生時間軸',{exact:true}).fill('2');await page.getByRole('button',{name:'從第 2 月建立分支',exact:true}).click();await library(page,true,'結束家庭計畫');await plan.getByLabel('發生月份',{exact:true}).fill('4');await plan.getByLabel('指定家庭計畫',{exact:true}).selectOption({index:1});await plan.getByRole('button',{name:'預覽完整家庭影響'}).click();await plan.getByRole('button',{name:'確認套用家庭變更'}).click();await expect(page.getByLabel('目前人生',{exact:true}).locator('option')).toHaveCount(2);await expect(timeline.getByRole('button',{name:/^計畫分段：第1段.*實際至第 4 月前/})).toBeAttached();await expect(timeline.getByRole('button',{name:/^計畫分段：第2段.*已明確取消/})).toBeAttached();await expect(timeline.getByRole('button',{name:/^計畫分段：第1段.*實際至第 4 月前/})).toContainText('第4月起停止');await expect(timeline.getByRole('button',{name:/^計畫分段：第2段.*已明確取消/})).toContainText('已取消');await timeline.getByRole('button',{name:/^計畫分段：第2段.*已明確取消/}).scrollIntoViewIfNeeded();await timeline.screenshot({path:`test-results/family-schedule-${viewport.width}.png`});await page.getByLabel('人生時間軸',{exact:true}).fill('4');await page.getByRole('button',{name:'平行人生',exact:true}).click();const compare=page.getByRole('region',{name:'平行人生比較'});await expect(compare).toContainText('$858,000.00');await expect(compare).toContainText('$864,000.00');expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await compare.screenshot({path:`test-results/family-joint-${viewport.width}.png`});
 await page.getByRole('button',{name:'人生回憶錄',exact:true}).click();await expect(page.getByRole('dialog',{name:'人生回憶錄'})).toContainText('明確教育');await page.keyboard.press('Escape');await page.getByLabel('目前人生',{exact:true}).selectOption({index:0});await page.getByLabel('人生時間軸',{exact:true}).fill('4');await expect(finance).toContainText('$858,000.00');await page.reload();await expect(page.getByRole('button',{name:'返回目前人生',exact:true})).toHaveCount(0);expect(errors).toEqual([]);
});


test('家庭事件鍵盤移月須預覽確認，取消及撤銷可回到原月份',async({page})=>{
 await page.goto(entry);
 await page.getByRole('button',{name:'探索範例人生',exact:true}).click();
 await library(page,false,'加入家庭成員');
 const dialog=page.getByRole('dialog',{name:'設定家庭事件',exact:true});
 await dialog.getByLabel('發生月份',{exact:true}).fill('2');
 await dialog.getByLabel('名稱',{exact:true}).fill('指定家人');
 await dialog.getByLabel('家庭關係',{exact:true}).selectOption('partner');
 await dialog.getByRole('button',{name:'預覽完整家庭影響'}).click();
 await dialog.getByRole('button',{name:'確認套用家庭變更'}).click();
 await page.getByRole('button',{name:'編輯',exact:true}).click();
 const card=page.getByRole('button',{name:/^時間軸：加入家庭成員/});
 await card.focus();await page.keyboard.press('ArrowRight');
 await expect(dialog.getByLabel('發生月份',{exact:true})).toHaveValue('3');
 await dialog.getByRole('button',{name:'預覽完整家庭影響'}).click();
 await page.keyboard.press('Escape');
 await card.focus();await page.keyboard.press('Enter');
 await expect(dialog.getByLabel('發生月份',{exact:true})).toHaveValue('2');
 await page.keyboard.press('Escape');
 await card.focus();await page.keyboard.press('ArrowRight');
 await dialog.getByRole('button',{name:'預覽完整家庭影響'}).click();
 await dialog.getByRole('button',{name:'確認套用家庭變更'}).click();
 const family=page.getByRole('img',{name:/^家庭區：/});
 await page.getByLabel('人生時間軸',{exact:true}).fill('2');
 await expect(family).toHaveAttribute('data-active-members','0');
 await page.getByLabel('人生時間軸',{exact:true}).fill('3');
 await expect(family).toHaveAttribute('data-active-members','1');
 await page.getByRole('button',{name:'人生分支',exact:true}).click();
 const manager=page.getByRole('dialog',{name:'人生分支管理'});
 await expect(manager.getByText('查看完整修改紀錄（2 筆）',{exact:true})).toBeVisible();
 await manager.getByRole('button',{name:'預覽撤銷上一個修改'}).click();
 await manager.getByRole('button',{name:'確認撤銷上一個修改'}).click();
 await page.getByLabel('人生時間軸',{exact:true}).fill('2');
 await expect(family).toHaveAttribute('data-active-members','1');
});
