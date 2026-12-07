import {test,expect} from '@playwright/test';
import {open,add,apply,history,events,finances} from './helpers/financial-ui';
import {profileEditor} from './helpers/transport-ui';
test('指定收入暫停預覽、取消、確認及分支比較保留來源與歷史',async({page})=>{
 await open(page);const before=await finances(page).innerText();let d=await add(page,'暫停指定收入');
 await d.getByLabel('收入來源',{exact:true}).selectOption({index:1});await d.getByLabel('發生月份',{exact:true}).fill('2');await d.getByLabel('持續月數',{exact:true}).fill('2');
 await d.getByRole('button',{name:'預覽完整期間影響'}).click();await expect(d.getByRole('region',{name:'事件影響預覽'})).toContainText('首次差異：第 2 月');
 for(const viewport of [{width:1280,height:800},{width:1440,height:900},{width:1920,height:1080}]){
  await page.setViewportSize(viewport);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);expect(await d.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true);
 }
 await page.keyboard.press('Escape');await expect(page.getByRole('button',{name:'暫停指定收入',exact:true})).toBeFocused();
 expect(await finances(page).innerText()).toBe(before);await history(page,1);
 d=await add(page,'暫停指定收入');await d.getByLabel('收入來源',{exact:true}).selectOption({index:1});
 await d.getByLabel('發生月份',{exact:true}).fill('2');await d.getByLabel('持續月數',{exact:true}).fill('2');await apply(d);
 await page.getByLabel('人生時間軸',{exact:true}).fill('2');await expect(page.getByTestId('itemized-income')).toContainText('10,000');await history(page,2);
 await page.getByLabel('分支名稱',{exact:true}).fill('只改兼職');await page.getByRole('button',{name:'從第 2 月建立分支',exact:true}).click();await page.getByRole('button',{name:'編輯',exact:true}).click();
 await expect(events(page).getByRole('button',{name:'編輯此事件',exact:true})).toBeDisabled();
 d=await add(page,'調整指定收入');await d.getByLabel('收入來源',{exact:true}).selectOption({index:2});await d.getByLabel('發生月份',{exact:true}).fill('4');
 await d.getByLabel('此來源新的正常月收入（元）',{exact:true}).fill('20000');await apply(d);await history(page,1);
 await page.getByLabel('人生時間軸',{exact:true}).fill('4');await expect(page.getByTestId('itemized-income')).toContainText('70,000');
 await page.getByRole('button',{name:'平行人生',exact:true}).click();const compare=page.getByRole('region',{name:'平行人生比較'});await expect(compare).toContainText('60,000');await expect(compare).toContainText('70,000');
 await page.getByRole('button',{name:'編輯',exact:true}).click();await page.getByLabel('人生時間軸',{exact:true}).fill('2');await events(page).getByRole('button',{name:'編輯此事件',exact:true}).last().click();
 await apply(page.getByRole('dialog',{name:'設定分項事件'}));await history(page,1);
 await page.getByLabel('目前人生',{exact:true}).selectOption({index:0});await page.getByLabel('人生時間軸',{exact:true}).fill('4');await expect(finances(page)).toContainText('本月收入 $60,000.00');await history(page,2);
 await page.reload();await expect(page.getByRole('button',{name:'返回目前人生',exact:true})).toHaveCount(0);
});
test('住宅費用、持有費、明選停租與獨立貸款不重算或重複扣款，仍可購買第二屋',async({page})=>{
 await open(page);let d=await add(page,'購買住宅');
 for(const [label,value] of [['住宅總價（元）','10000'],['自付金額（元）','2000'],['購屋一次費用（元）','100'],['年利率（%）','0'],['第一付款月','2'],['付款期數','10']])await d.getByLabel(label,{exact:true}).fill(value);
 await d.getByRole('checkbox',{name:'新增住宅每月持有成本'}).check();await d.getByLabel('每月持有成本（元）',{exact:true}).fill('10');await d.getByRole('checkbox',{name:'1. 租金',exact:true}).check();await apply(d);
 await page.getByLabel('人生時間軸',{exact:true}).fill('1');await expect(finances(page)).toContainText('本月支出 $20,110.00');await expect(finances(page)).toContainText('貸款本息 $100.00');
 await page.getByLabel('人生時間軸',{exact:true}).fill('2');await expect(finances(page)).toContainText('貸款本息 $1,100.00');await expect(page.getByRole('button',{name:'購買住宅',exact:true})).toBeEnabled();
 await page.getByLabel('人生時間軸',{exact:true}).fill('0');await events(page).getByRole('button',{name:'編輯此事件'}).click();d=page.getByRole('dialog',{name:'設定分項事件'});
 await expect(d.getByLabel('購屋一次費用（元）',{exact:true})).toHaveValue('100.00');await expect(d.getByLabel('每月持有成本（元）',{exact:true})).toHaveValue('10.00');await expect(d.getByRole('checkbox',{name:'1. 租金',exact:true})).toBeChecked();await page.keyboard.press('Escape');
 d=await profileEditor(page);await expect(d.getByRole('group',{name:'負債 1',exact:true}).getByLabel('期初本金（元）',{exact:true})).toHaveValue('1200.00');
 await expect(d.getByRole('group',{name:'負債 2',exact:true}).getByLabel('期初本金（元）',{exact:true})).toHaveValue('2400.00');await page.keyboard.press('Escape');await history(page,2);
});
test('欄位變更清預覽，同月順序與依賴保護移除，明確解除依賴後可移除',async({page})=>{
 await open(page);let d=await add(page,'調整指定收入');await d.getByLabel('收入來源',{exact:true}).selectOption({index:1});
 await d.getByLabel('發生月份',{exact:true}).fill('2');await d.getByLabel('此來源新的正常月收入（元）',{exact:true}).fill('55000');await apply(d);
 d=await add(page,'調整指定租金');await d.getByLabel('租金項目',{exact:true}).selectOption({index:1});await d.getByLabel('發生月份',{exact:true}).fill('2');
 await d.getByLabel('此租金新的月額（元）',{exact:true}).fill('12000');await d.getByRole('button',{name:'預覽完整期間影響'}).click();await expect(d.getByRole('alert')).toContainText('同月順序');
 await d.getByText('同月順序與事件關聯',{exact:true}).click();await d.getByLabel('同月順序（從0開始）',{exact:true}).fill('1');
 await d.getByRole('checkbox',{name:'第 2 月 · 調整指定收入 · 順序 0'}).check();await d.getByRole('button',{name:'預覽完整期間影響'}).click();await expect(d.getByRole('button',{name:'確認套用事件變更'})).toBeVisible();
 await d.getByLabel('此租金新的月額（元）',{exact:true}).fill('13000');await expect(d.getByRole('button',{name:'確認套用事件變更'})).toHaveCount(0);await apply(d);await history(page,3);
 await events(page).locator('li').first().getByRole('button',{name:'移除此事件'}).click();d=page.getByRole('dialog',{name:'移除分項事件'});
 await expect(d).toContainText('仍依賴此事件');await d.getByRole('button',{name:'預覽移除影響'}).click();await expect(d.getByRole('alert')).toContainText('依賴');await d.getByRole('button',{name:'取消事件變更'}).click();await history(page,3);
 await events(page).locator('li').last().getByRole('button',{name:'編輯此事件'}).click();d=page.getByRole('dialog',{name:'設定分項事件'});
 await d.getByText('同月順序與事件關聯',{exact:true}).click();await d.getByRole('checkbox',{name:'第 2 月 · 調整指定收入 · 順序 0'}).uncheck();await apply(d);
 await events(page).locator('li').first().getByRole('button',{name:'移除此事件'}).click();d=page.getByRole('dialog',{name:'移除分項事件'});
 await d.getByRole('button',{name:'預覽移除影響'}).click();await d.getByRole('button',{name:'確認套用事件變更'}).click();
 await expect(events(page).locator('ol>li')).toHaveCount(1);await history(page,5);
});
test('已結束的收入來源拒絕暫停，無效候選不改本局',async({page})=>{
 await open(page,true);const before=await finances(page).innerText(),d=await add(page,'暫停指定收入');
 await d.getByLabel('收入來源',{exact:true}).selectOption({index:1});await d.getByLabel('發生月份',{exact:true}).fill('2');await d.getByLabel('持續月數',{exact:true}).fill('2');
 await d.getByRole('button',{name:'預覽完整期間影響'}).click();await expect(d.getByRole('alert')).toContainText('已終止');await expect(d.getByRole('button',{name:'確認套用事件變更'})).toHaveCount(0);
 await d.getByRole('button',{name:'取消事件變更'}).click();expect(await finances(page).innerText()).toBe(before);await history(page,1);await expect(events(page).locator('ol>li')).toHaveCount(0);
});
