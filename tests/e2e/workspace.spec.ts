import {test,expect} from '@playwright/test';
import {open,add,apply,history,events,finances} from './helpers/financial-ui';
import {open as gapOpen} from './helpers/gap-ui';
const entry=process.env.PLAYWRIGHT_ENTRY_PATH??'/';
test('五步建局直接建立分項及貸款，取消新草稿保留本局',async({page})=>{
 await page.goto(entry);await page.getByRole('button',{name:'開始我的人生旅程'}).click();await page.getByRole('button',{name:'填入範例資料',exact:true}).click();await page.getByLabel('人生名稱',{exact:true}).fill('新的劇本');await page.getByLabel('初始年齡',{exact:true}).fill('89');await page.getByRole('button',{name:'下一步',exact:true}).click();
 await page.getByRole('button',{name:'新增收入',exact:true}).click();const income=page.getByRole('group',{name:'收入 2',exact:true});await income.getByLabel('名稱',{exact:true}).fill('兼職');await income.getByLabel('收入金額（元）',{exact:true}).fill('10000');await page.getByRole('button',{name:'下一步',exact:true}).click();await page.getByRole('button',{name:'下一步',exact:true}).click();await page.getByLabel('可動用現金（元）',{exact:true}).fill('800000');await page.getByRole('button',{name:'下一步',exact:true}).click();
 await page.getByRole('button',{name:'新增負債',exact:true}).click();const loan=page.getByRole('group',{name:'負債 1',exact:true});await loan.getByRole('combobox',{name:'種類',exact:true}).selectOption('amortizing');await loan.getByLabel('負債金額（元）',{exact:true}).fill('120');await loan.getByLabel('付款期數',{exact:true}).fill('12');await page.getByRole('button',{name:'建立這段人生',exact:true}).click();
 await page.getByLabel('人生時間軸',{exact:true}).fill('1');await expect(page.getByTestId('itemized-income')).toContainText('60,000');await expect(finances(page)).toContainText('貸款本息 $10.00');const before=await finances(page).innerText();
 await page.getByRole('button',{name:'首頁',exact:true}).click();await page.getByRole('button',{name:'開始我的人生旅程'}).click();await page.getByRole('button',{name:'填入範例資料',exact:true}).click();await page.getByLabel('人生名稱',{exact:true}).fill('取消草稿');await page.getByRole('button',{name:'取消建立'}).click();await page.getByRole('button',{name:'保留草稿返回首頁'}).click();await page.getByRole('button',{name:'返回目前人生'}).click();expect(await finances(page).innerText()).toBe(before);await expect(page.getByLabel('人生時間軸',{exact:true})).toHaveValue('1');await expect(page.getByRole('button',{name:'撤銷修改',exact:true})).toBeDisabled();
});
test('模式共用月份與世界，播放終點停鐘，回溯餘額一致',async({page})=>{
 await open(page);await page.getByLabel('人生時間軸',{exact:true}).fill('11');const before=await finances(page).innerText();await page.getByRole('button',{name:'體驗',exact:true}).click();await expect(page.getByRole('button',{name:'編輯初始分項'})).toHaveCount(0);
 await page.getByRole('button',{name:'播放人生',exact:true}).click();await expect(page.getByLabel('人生時間軸',{exact:true})).toHaveValue('12');await expect(page.getByRole('button',{name:'播放人生',exact:true})).toBeDisabled();await page.getByRole('button',{name:'上一個月',exact:true}).click();expect(await finances(page).innerText()).toBe(before);await expect(page.locator('.lifeWorld')).toHaveCount(1);await history(page,1);
});
test('世界入口篩選事件，Escape返回焦點，回憶錄定位實際事件與月份',async({page})=>{
 await open(page);await page.getByRole('button',{name:/工作區：/}).click();let d=page.getByRole('dialog',{name:'我的工作'});await d.getByRole('button',{name:'規劃職涯選擇'}).click();d=page.getByRole('dialog',{name:'人生事件庫'});
 await expect(d.getByRole('button',{name:'設定：職涯暫停'})).toBeVisible();await expect(d.getByRole('button',{name:'設定：建立自己的家'})).toHaveCount(0);await page.keyboard.press('Escape');await expect(page.getByRole('button',{name:/工作區：/})).toBeFocused();await history(page,1);
 d=await add(page,'暫停指定收入');await d.getByLabel('收入來源',{exact:true}).selectOption({index:1});await d.getByLabel('發生月份',{exact:true}).fill('3');await d.getByLabel('持續月數',{exact:true}).fill('2');await apply(d);
 await page.getByRole('button',{name:'人生回憶錄',exact:true}).click();d=page.getByRole('dialog',{name:'人生回憶錄'});await expect(d).toContainText('未來模擬排程');await d.getByRole('button',{name:'查看第 3 月：職涯暫停排程'}).click();await expect(page.getByLabel('人生時間軸',{exact:true})).toHaveValue('3');await expect(page.getByTestId('itemized-income')).toContainText('10,000');await history(page,2);
});
test('既有時間軸鍵盤與滑鼠移月須預覽確認，過去鎖定拒絕移動',async({page})=>{
 await open(page);let d=await add(page,'調整指定收入');await d.getByLabel('收入來源',{exact:true}).selectOption({index:1});await d.getByLabel('發生月份',{exact:true}).fill('4');await d.getByLabel('此來源新的正常月收入（元）',{exact:true}).fill('55000');await apply(d);
 const card=page.getByRole('button',{name:/^時間軸：調整指定收入/});await card.focus();await page.keyboard.press('ArrowRight');d=page.getByRole('dialog',{name:'設定分項事件'});await expect(d.getByLabel('發生月份',{exact:true})).toHaveValue('5');await d.getByRole('button',{name:'預覽完整期間影響'}).click();await expect(card).toContainText('第 4 月');await page.keyboard.press('Escape');await history(page,2);await card.focus();await page.keyboard.press('ArrowRight');await apply(d);await expect(card).toContainText('第 5 月');await history(page,3);
 await page.getByLabel('時間軸縮放',{exact:true}).selectOption('month');await card.scrollIntoViewIfNeeded();const box=await card.boundingBox();if(!box)throw Error('card');await page.mouse.move(box.x+30,box.y+20);await page.mouse.down();await page.mouse.move(box.x+78,box.y+20,{steps:5});await page.mouse.up();await expect(d.getByLabel('發生月份',{exact:true})).toHaveValue('6');await apply(d);await expect(card).toContainText('第 6 月');await history(page,4);
 await card.focus();await page.keyboard.press('ArrowLeft');await apply(d);await expect(card).toContainText('第 5 月');await page.getByLabel('人生時間軸',{exact:true}).fill('5');await page.getByRole('button',{name:'從第 5 月建立分支',exact:true}).click();await page.getByRole('button',{name:'編輯',exact:true}).click();await card.focus();await page.keyboard.press('ArrowRight');await expect(card).toContainText('已鎖定');await expect(page.getByRole('dialog')).toHaveCount(0);await expect(page.getByRole('button',{name:'撤銷修改',exact:true})).toBeDisabled();
});
test('缺口分支預覽取消唯讀，確認僅複製計畫並開事件庫',async({page})=>{
 await gapOpen(page);await page.getByLabel('人生時間軸',{exact:true}).fill('4');const before=await finances(page).innerText();await page.getByRole('button',{name:'檢視缺口選擇'}).click();let d=page.getByRole('dialog',{name:'現金缺口的選擇'});await d.getByRole('button',{name:'預覽分支',exact:true}).click();await expect(d.getByRole('region',{name:'分支確認預覽'})).toContainText('尚未新增事件');await page.keyboard.press('Escape');expect(await finances(page).innerText()).toBe(before);await history(page,1);
 await page.getByRole('button',{name:'檢視缺口選擇'}).click();d=page.getByRole('dialog',{name:'現金缺口的選擇'});await d.getByRole('button',{name:'預覽分支',exact:true}).click();await d.getByRole('button',{name:'確認建立分支並規劃事件'}).click();await expect(page.getByRole('dialog',{name:'人生事件庫'})).toBeVisible();await page.keyboard.press('Escape');await expect(page.getByLabel('目前人生',{exact:true}).locator('option')).toHaveCount(2);await expect(page.getByRole('button',{name:'撤銷修改',exact:true})).toBeDisabled();await page.getByRole('button',{name:'編輯',exact:true}).click();await expect(events(page).locator('ol>li')).toHaveCount(0);
});
test('外觀與減少動畫不改財務，偏好僅留本頁，重整結束',async({page})=>{
 await open(page);const before=await finances(page).innerText();await page.getByRole('button',{name:'設定角色外觀',exact:true}).click();let d=page.getByRole('dialog',{name:'設定角色外觀'});await d.getByLabel('髮型',{exact:true}).selectOption('long');await d.getByRole('button',{name:'套用角色外觀'}).click();expect(await finances(page).innerText()).toBe(before);await history(page,2);
 await page.getByRole('button',{name:'設定角色外觀',exact:true}).click();d=page.getByRole('dialog',{name:'設定角色外觀'});await expect(d.getByLabel('髮型',{exact:true})).toHaveValue('long');await page.keyboard.press('Escape');await page.getByRole('checkbox',{name:'減少動畫'}).check();await page.reload();await page.getByRole('button',{name:'探索範例人生'}).click();await expect(page.getByRole('checkbox',{name:'減少動畫'})).not.toBeChecked();
});
for(const viewport of [{width:1280,height:800},{width:1440,height:900},{width:1920,height:1080},{width:390,height:844}])test(`工作室世界與財務可讀，分支比較不溢出 ${viewport.width}`,async({page})=>{
 await page.setViewportSize(viewport);await open(page);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await expect(page.locator('.lifeWorld')).toBeVisible();await expect(page.getByRole('complementary',{name:'目前人生財務'})).toBeVisible();if(viewport.width>=1280){expect((await page.locator('.studioWorld').boundingBox())!.y).toBeLessThan(viewport.height);await page.screenshot({path:`test-results/workspace-${viewport.width}.png`});}
 await page.getByLabel('人生時間軸',{exact:true}).fill('2');await page.getByRole('button',{name:'從第 2 月建立分支',exact:true}).click();expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);await expect(page.getByRole('region',{name:'平行人生比較'}).locator('.lifeWorld')).toHaveCount(2);
});
test('沒有WebGL時SVG仍可互動，切月不改輸入與歷史',async({page})=>{
 await page.addInitScript(()=>{HTMLCanvasElement.prototype.getContext=(()=>null) as typeof HTMLCanvasElement.prototype.getContext;});const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));await open(page);await expect(page.locator('.lifeWorld')).toHaveAttribute('data-renderer','svg');await page.getByRole('button',{name:/住宅區：/}).click();await expect(page.getByRole('dialog',{name:'住宅與房貸'})).toBeVisible();await page.keyboard.press('Escape');await page.getByLabel('人生時間軸',{exact:true}).fill('4');await expect(page.locator('.lifeWorld')).toHaveAttribute('data-age','89');await history(page,1);expect(errors).toEqual([]);
});
test('事件視窗鍵盤焦點圈與系統減少動畫不改計畫',async({page,browserName})=>{
 await page.emulateMedia({reducedMotion:'reduce'});await open(page);const before=await finances(page).innerText(),d=await add(page,'暫停指定收入');const first=d.getByRole('button',{name:'展開設定與明細',exact:true}),monthInput=d.getByLabel('發生月份',{exact:true}),last=d.getByRole('button',{name:'取消事件變更',exact:true});await first.focus();await page.keyboard.press('Tab');
 // Firefox includes the scrollable form in its native tab order.
 if(browserName==='firefox'){await expect(d.locator('form')).toBeFocused();await page.keyboard.press('Tab');}
 await expect(monthInput).toBeFocused();await page.keyboard.press('Shift+Tab');
 if(browserName==='firefox'){await expect(d.locator('form')).toBeFocused();await page.keyboard.press('Shift+Tab');}
 await expect(first).toBeFocused();await page.keyboard.press('Shift+Tab');await expect(last).toBeFocused();await page.keyboard.press('Tab');await expect(first).toBeFocused();await page.keyboard.press('Escape');await expect(page.getByRole('button',{name:'暫停指定收入',exact:true})).toBeFocused();expect(await finances(page).innerText()).toBe(before);await history(page,1);
});
test('缺口按明確職涯狀態說明，不從無薪資推測失業，檢視不改本局',async({page})=>{
 for(const status of ['unspecified','retired','reemployed']){
  await gapOpen(page);if(status!=='unspecified'){
   await page.getByRole('button',{name:'退休與再就業',exact:true}).click();await page.getByRole('button',{name:'規劃退休',exact:true}).click();let d=page.getByRole('dialog',{name:'設定退休與再就業'});await d.getByLabel('計畫名稱',{exact:true}).fill('明確退休');await d.getByRole('button',{name:'預覽完整退休影響'}).click();await d.getByRole('button',{name:'確認套用退休變更'}).click();
   if(status==='reemployed'){await page.getByLabel('人生時間軸',{exact:true}).fill('1');await page.getByRole('button',{name:'退休與再就業',exact:true}).click();await page.getByRole('button',{name:'規劃再就業',exact:true}).click();d=page.getByRole('dialog',{name:'設定退休與再就業'});await d.getByLabel('計畫名稱',{exact:true}).fill('明確再就業');await d.getByRole('button',{name:'預覽完整退休影響'}).click();await d.getByRole('button',{name:'確認套用退休變更'}).click();}
  }
  await page.getByLabel('人生時間軸',{exact:true}).fill('4');await page.getByRole('button',{name:'檢視缺口選擇'}).click();const d=page.getByRole('dialog',{name:'現金缺口的選擇'});await expect(d).toContainText(status==='retired'?'目前是明確設定的退休狀態。':status==='reemployed'?'目前是明確設定的再就業狀態。':'本月沒有正值薪資入帳；其他收入仍依設定計算。');await expect(d).not.toContainText('目前處於職涯暫停期間');await page.keyboard.press('Escape');await history(page,status==='unspecified'?1:status==='retired'?2:3);
 }
});

for(const direction of ['earlier','later'] as const)test(`移動已走財務卡${direction}先選原人生或分支，分支點保護原決策`,async({page})=>{
 await open(page);let d=await add(page,'調整指定收入');await d.getByLabel('收入來源',{exact:true}).selectOption({index:1});await d.getByLabel('發生月份',{exact:true}).fill('4');await d.getByLabel('此來源新的正常月收入（元）',{exact:true}).fill('55000');await apply(d);
 await page.getByLabel('人生時間軸',{exact:true}).fill('4');const card=page.getByRole('button',{name:/^時間軸：調整指定收入/});
 const key=direction==='earlier'?'ArrowLeft':'ArrowRight',target=direction==='earlier'?3:5;
 await card.focus();await page.keyboard.press(key);let choice=page.getByRole('dialog',{name:'修改過去的決策'});
 await expect(choice).toContainText('第 4 月');await expect(choice).toContainText(`第 ${Math.min(4,target)-1} 月建立分支`);
 await choice.getByRole('button',{name:'取消，保留目前人生'}).click();await expect(page.getByLabel('目前人生',{exact:true}).locator('option')).toHaveCount(1);await history(page,2);
 await card.focus();await page.keyboard.press(key);await choice.getByRole('button',{name:'修改原人生，先預覽'}).click();d=page.getByRole('dialog',{name:'設定分項事件'});await expect(d.getByLabel('發生月份',{exact:true})).toHaveValue(String(target));await page.keyboard.press('Escape');await history(page,2);
 await card.focus();await page.keyboard.press(key);await choice.getByRole('button',{name:'確認建立事件前分支並編輯'}).click();await expect(d.getByLabel('發生月份',{exact:true})).toHaveValue(String(target));await apply(d);await history(page,1);
 await expect(events(page).locator('ol>li')).toContainText(`第 ${target} 月`);await page.getByLabel('目前人生',{exact:true}).selectOption({index:0});await expect(events(page).locator('ol>li')).toContainText('第 4 月');await history(page,2);
});
