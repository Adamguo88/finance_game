import {test,expect,type Page} from '@playwright/test';
import {open,add,apply,history,events,finances} from './helpers/financial-ui';
import {profileEditor,applyProfile} from './helpers/transport-ui';
async function pause(page:Page){const d=await add(page,'暫停指定收入');await d.getByLabel('收入來源',{exact:true}).selectOption({index:1});await d.getByLabel('發生月份',{exact:true}).fill('2');await d.getByLabel('持續月數',{exact:true}).fill('2');await apply(d);}
async function incomeIds(page:Page){const d=await add(page,'調整指定收入');const ids=await d.getByLabel('收入來源',{exact:true}).locator('option:not([value=""])').evaluateAll(nodes=>nodes.map(n=>(n as HTMLOptionElement).value));await page.keyboard.press('Escape');return ids;}
test('初始收入移除須同次重指定事件，取消安全、分支鎖定及撤銷保留歷史',async({page})=>{
 await open(page);await pause(page);const before=await finances(page).innerText();let d=await profileEditor(page);
 async function replace(){await d.getByRole('group',{name:'收入來源 1',exact:true}).getByRole('button',{name:'移除此項目'}).click();await expect(d).toContainText('原項目：薪資');await d.getByRole('combobox',{name:'第 2 月收入事件 · 原項目：薪資',exact:true}).selectOption({label:'兼職'});}
 await replace();await d.getByRole('button',{name:'預覽初始資料影響'}).click();await expect(d.getByRole('region',{name:'初始資料影響預覽'})).toContainText('13 個月');await page.keyboard.press('Escape');
 await expect(page.getByRole('button',{name:'編輯初始分項',exact:true})).toBeFocused();expect(await finances(page).innerText()).toBe(before);await history(page,2);
 d=await profileEditor(page);await replace();await applyProfile(d);await history(page,3);
 await page.getByLabel('人生時間軸',{exact:true}).fill('2');await expect(page.getByTestId('itemized-income')).toContainText('$0.00');
 await page.getByLabel('人生時間軸',{exact:true}).fill('1');await page.getByRole('button',{name:'從第 1 月建立分支',exact:true}).click();await page.getByRole('button',{name:'編輯',exact:true}).click();
 await expect(page.getByRole('button',{name:'編輯初始分項',exact:true})).toBeDisabled();
 await page.getByLabel('目前人生',{exact:true}).selectOption({index:0});await page.getByRole('button',{name:'人生分支',exact:true}).click();
 const manager=page.getByRole('dialog',{name:'人生分支管理'});await manager.getByRole('button',{name:'預覽撤銷上一個修改'}).click();await manager.getByRole('button',{name:'確認撤銷上一個修改'}).click();
 await page.getByLabel('人生時間軸',{exact:true}).fill('2');await expect(finances(page)).toContainText('本月收入 $10,000.00');await history(page,4);
 d=await profileEditor(page);await expect(d.getByRole('group',{name:'收入來源 1',exact:true}).getByLabel('名稱',{exact:true})).toHaveValue('薪資');
 await expect(d.getByRole('group',{name:'負債 1',exact:true}).getByLabel('期初本金（元）',{exact:true})).toHaveValue('1200.00');await page.keyboard.press('Escape');
 await page.getByLabel('人生時間軸',{exact:true}).fill('0');await events(page).getByRole('button',{name:'編輯此事件'}).click();d=page.getByRole('dialog',{name:'設定分項事件'});
 await expect(d.getByLabel('收入來源',{exact:true}).locator('option:checked')).toContainText('薪資');
});
test('新增收入與獨立負債，預覽失效、錯誤金額、既有來源識別及未修改確認',async({page})=>{
 await open(page);const ids=await incomeIds(page);let d=await profileEditor(page);await applyProfile(d);await history(page,1);
 d=await profileEditor(page);await d.getByRole('button',{name:'新增收入來源',exact:true}).click();const income=d.getByRole('group',{name:'收入來源 3',exact:true});
 await income.getByLabel('名稱',{exact:true}).fill('授課');await income.getByLabel('每月金額（元）',{exact:true}).fill('100.25');
 await d.getByRole('button',{name:'新增負債',exact:true}).click();const debt=d.getByRole('group',{name:'負債 3',exact:true});
 await debt.getByLabel('名稱',{exact:true}).fill('第三筆');await debt.getByRole('combobox',{name:'種類',exact:true}).selectOption('amortizing');
 await debt.getByLabel('期初本金（元）',{exact:true}).fill('120');await debt.getByLabel('年利率（%）',{exact:true}).fill('0');await debt.getByLabel('第一付款月',{exact:true}).fill('1');await debt.getByLabel('付款期數',{exact:true}).fill('12');
 await d.getByRole('button',{name:'預覽初始資料影響'}).click();await expect(d.getByRole('button',{name:'確認套用初始資料'})).toBeVisible();
 await income.getByLabel('每月金額（元）',{exact:true}).fill('1e3');await expect(d.getByRole('button',{name:'確認套用初始資料'})).toHaveCount(0);
 await d.getByRole('button',{name:'預覽初始資料影響'}).click();await expect(d.getByRole('alert')).toBeVisible();await income.getByLabel('每月金額（元）',{exact:true}).fill('100.25');await d.getByRole('button',{name:'預覽初始資料影響'}).click();
 for(const v of [{width:1280,height:800},{width:1440,height:900},{width:1920,height:1080}]){await page.setViewportSize(v);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(await d.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);}
 await d.getByRole('button',{name:'確認套用初始資料'}).click();await history(page,2);expect((await incomeIds(page)).slice(0,2)).toEqual(ids);
 await page.getByLabel('人生時間軸',{exact:true}).fill('1');await expect(finances(page)).toContainText('貸款本息 $110.00');await expect(finances(page)).toContainText('本月收入 $60,100.25');
});
test('移除租金與擔保資產列出三項引用，同次重新指定且保留原歷史',async({page})=>{
 await open(page);let d=await profileEditor(page);await d.getByRole('button',{name:'新增支出項目',exact:true}).click();const rent=d.getByRole('group',{name:'支出項目 3',exact:true});
 await rent.getByLabel('名稱',{exact:true}).fill('第二租金');await rent.getByRole('combobox',{name:'種類',exact:true}).selectOption('rent');await rent.getByLabel('每月金額（元）',{exact:true}).fill('10000');
 for(const [index,name,price] of [[1,'資產甲','200'],[2,'資產乙','300']] as const){await d.getByRole('button',{name:'新增持有資產',exact:true}).click();const asset=d.getByRole('group',{name:`持有資產 ${index}`,exact:true});await asset.getByLabel('名稱',{exact:true}).fill(name);await asset.getByLabel('期初價值（元）',{exact:true}).fill(price);}
 await d.getByRole('group',{name:'負債 1',exact:true}).getByRole('combobox',{name:'擔保資產',exact:true}).selectOption({label:'資產甲'});await applyProfile(d);
 d=await add(page,'調整指定租金');await d.getByLabel('租金項目',{exact:true}).selectOption({index:1});await d.getByLabel('此租金新的月額（元）',{exact:true}).fill('12000');await apply(d);
 d=await add(page,'購買住宅');await d.getByLabel('發生月份',{exact:true}).fill('3');await d.getByLabel('住宅總價（元）',{exact:true}).fill('100');await d.getByLabel('自付金額（元）',{exact:true}).fill('100');await d.getByLabel('購屋一次費用（元）',{exact:true}).fill('0');await d.getByRole('checkbox',{name:'使用房貸（本金為總價減自付）',exact:true}).uncheck();await d.getByRole('checkbox',{name:'1. 租金',exact:true}).check();await apply(d);
 d=await profileEditor(page);await d.getByRole('group',{name:'支出項目 2',exact:true}).getByRole('button',{name:'移除此項目'}).click();await d.getByRole('group',{name:'持有資產 1',exact:true}).getByRole('button',{name:'移除此項目'}).click();
 const refs=d.getByRole('group',{name:'已移除項目的引用',exact:true});await expect(refs.getByRole('combobox')).toHaveCount(3);
 await refs.getByRole('combobox',{name:'第 1 月調租事件 · 原項目：租金',exact:true}).selectOption({label:'第二租金'});
 await refs.getByRole('combobox',{name:'第 3 月購屋停租 · 原項目：租金',exact:true}).selectOption({label:'第二租金'});
 await refs.getByRole('combobox',{name:'貸款甲的擔保資產 · 原項目：資產甲',exact:true}).selectOption({label:'資產乙'});await applyProfile(d);await history(page,5);
 d=await profileEditor(page);await expect(d.getByRole('group',{name:'負債 1',exact:true}).getByRole('combobox',{name:'擔保資產',exact:true}).locator('option:checked')).toHaveText('資產乙');await page.keyboard.press('Escape');
 await events(page).getByRole('button',{name:'編輯此事件'}).first().click();d=page.getByRole('dialog',{name:'設定分項事件'});await expect(d.getByLabel('租金項目',{exact:true}).locator('option:checked')).toContainText('第二租金');await page.keyboard.press('Escape');
 await events(page).getByRole('button',{name:'編輯此事件'}).last().click();d=page.getByRole('dialog',{name:'設定分項事件'});await expect(d.getByRole('checkbox',{name:'1. 第二租金',exact:true})).toBeChecked();
});
test('年齡變更完整顯示新期間，原終點外不捏造財務值',async({page})=>{
 await open(page);const d=await profileEditor(page);await d.getByLabel('初始年齡',{exact:true}).fill('88');await d.getByRole('button',{name:'預覽初始資料影響'}).click();const review=d.getByRole('region',{name:'初始資料影響預覽'});
 await expect(review).toContainText('原期間至第 12 月，候選至第 24 月');await d.getByRole('button',{name:'後12個月'}).click();await expect(review).toContainText('超出原期間');await d.getByRole('button',{name:'後12個月'}).click();await expect(review.getByRole('row').last()).toContainText('24');
 await d.getByRole('button',{name:'確認套用初始資料'}).click();await expect(page.getByLabel('人生時間軸',{exact:true})).toHaveAttribute('max','24');await history(page,2);
});
