import {test,expect} from '@playwright/test';
import {open,overview,expenseForm,fill,apply,history,events,finances} from './helpers/recurring-ui';
for(const width of [1280,1440,1920])test(`週期支出預覽取消、確認、來源與未修改確認 ${width}`,async({page})=>{
 await page.setViewportSize({width,height:width===1280?800:width===1440?900:1080});await open(page);
 const before=await finances(page).innerText();let d=await expenseForm(page);await fill(d);
 await d.getByRole('button',{name:'預覽完整週期影響',exact:true}).click();
 await expect(d.getByRole('table',{name:'原始與有效週期排程'})).toContainText('有效4次／取消0次');
 await d.getByLabel('比較週期月份',{exact:true}).selectOption('2');
 await expect(d.getByRole('table',{name:'當月與累計本金／支出及費用（元）'})).toContainText('本月支出 $100.00／費用 $2.00');
 await expect(d.getByRole('table',{name:'第2月候選週期實際金流（元）'})).toContainText('-$100.00');
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await d.screenshot({path:`test-results/recurring-preview-${width}.png`});await page.keyboard.press('Escape');
 expect(await finances(page).innerText()).toBe(before);await history(page,1);await expect(events(page).locator('ol>li')).toHaveCount(0);
 d=await expenseForm(page);await fill(d);await apply(d);await history(page,2);
 await expect(events(page).locator('ol>li')).toHaveCount(1);await page.getByLabel('人生時間軸',{exact:true}).fill('2');
 const panel=await overview(page);await expect(panel).toContainText('已執行 1 次');await expect(panel).toContainText('本月支出 $100.00／費用 $2.00');
 await panel.getByRole('button',{name:'查看明確週期來源',exact:true}).click();await expect(page.getByLabel('人生時間軸',{exact:true})).toHaveValue('1');
 await page.getByLabel('人生時間軸',{exact:true}).fill('0');await events(page).getByRole('button',{name:'編輯此事件',exact:true}).click();
 d=page.getByRole('dialog',{name:'設定週期計畫'});
 await expect(d.getByLabel('首次發生月份',{exact:true})).toHaveValue('2');await expect(d.getByLabel('間隔月數',{exact:true})).toHaveValue('3');
 await expect(d.getByLabel('排除終點月份',{exact:true})).toHaveValue('12');await apply(d);await history(page,2);
 if(width===1280){await page.reload();await expect(page.getByRole('button',{name:'返回目前人生',exact:true})).toHaveCount(0);}
});
test('定期投入由投資來源開啟，明確終止不退款且本金不當收入',async({page})=>{
 await open(page,{investment:true});await page.locator('header').getByRole('button',{name:'投資與環境',exact:true}).click();
 await page.getByRole('dialog',{name:'投資與環境總覽'}).getByRole('button',{name:'規劃定期投入',exact:true}).click();
 let d=page.getByRole('dialog',{name:'設定週期計畫'});
 await expect(d.getByLabel('指定投資來源',{exact:true}).locator('option:checked')).toHaveText('明確投資 · 第0月起');
 await fill(d,{name:'明確定投',fee:'1',first:'1',interval:'2',end:'7'});await apply(d);await history(page,2);
 await page.getByLabel('人生時間軸',{exact:true}).fill('2');let panel=await overview(page);
 await expect(panel).toContainText('累計 $100.00／費用 $1.00');await panel.getByRole('button',{name:'規劃終止：明確定投',exact:true}).click();
 d=page.getByRole('dialog',{name:'設定週期計畫'});await expect(d.getByLabel('指定週期計畫',{exact:true}).locator('option:checked')).toContainText('明確定投');
 await apply(d);await history(page,3);await page.getByLabel('人生時間軸',{exact:true}).fill('3');panel=await overview(page);
 await expect(panel).toContainText('已結束');await expect(panel).toContainText('累計 $100.00／費用 $1.00');
 await panel.getByRole('button',{name:'查看明確定投終止來源',exact:true}).click();await expect(page.getByLabel('人生時間軸',{exact:true})).toHaveValue('3');
 await expect(finances(page)).toContainText('本月收入 $0.00');await expect(finances(page)).toContainText('$899.00');
});
test('分支新計畫與同月終止舊週期一份候選一次歷史，父人生不變',async({page})=>{
 await open(page,{cycle:true});await page.getByLabel('人生時間軸',{exact:true}).fill('2');
 await page.getByRole('button',{name:'從第 2 月建立分支',exact:true}).click();await page.getByRole('button',{name:'編輯',exact:true}).click();
 const d=await expenseForm(page);await fill(d,{name:'新預算',amount:'50',fee:'0',first:'3'});
 await d.getByLabel('同月終止舊週期',{exact:true}).selectOption({label:'明確旅遊預算'});
 await d.getByRole('button',{name:'預覽完整週期影響'}).click();
 await expect(d.getByRole('list',{name:'本次週期候選操作'}).getByRole('listitem')).toHaveCount(2);
 await expect(d.getByRole('table',{name:'原始與有效週期排程'})).toContainText('有效1次／取消3次');
 await d.getByRole('button',{name:'確認套用週期變更'}).click();await history(page,1);await expect(events(page).locator('ol>li')).toHaveCount(3);
 await expect(events(page).getByRole('button',{name:'編輯此事件'}).first()).toBeDisabled();
 await page.getByLabel('人生時間軸',{exact:true}).fill('5');await page.getByRole('button',{name:'平行人生',exact:true}).click();
 const comparison=page.getByRole('region',{name:'平行人生比較'});await expect(comparison).toContainText('$796.00');await expect(comparison).toContainText('$848.00');
 await page.getByLabel('目前人生',{exact:true}).selectOption({index:0});await page.getByLabel('人生時間軸',{exact:true}).fill('5');
 await expect(finances(page)).toContainText('$796.00');await history(page,2);
});
test('未明選參數拒絕，改欄位清舊預覽，Escape返回來源且無事件歷史',async({page})=>{
 await open(page);const before=await finances(page).innerText(),header=page.locator('header').getByRole('button',{name:'週期計畫',exact:true});
 const d=await expenseForm(page);await d.getByRole('button',{name:'預覽完整週期影響'}).click();await expect(d.getByRole('alert')).toBeVisible();
 await fill(d);await d.getByRole('button',{name:'預覽完整週期影響'}).click();await expect(d.getByRole('button',{name:'確認套用週期變更'})).toBeVisible();
 await d.getByLabel('間隔月數',{exact:true}).fill('0');await expect(d.getByRole('button',{name:'確認套用週期變更'})).toHaveCount(0);
 await d.getByRole('button',{name:'預覽完整週期影響'}).click();await expect(d.getByRole('alert')).toBeVisible();await page.keyboard.press('Escape');
 await expect(header).toBeFocused();expect(await finances(page).innerText()).toBe(before);await history(page,1);await expect(events(page).locator('ol>li')).toHaveCount(0);
});
test('播放抵達真正到期月份回看原卡，不補建事件或重複扣款',async({page})=>{
 await open(page,{cycle:true});await page.getByRole('button',{name:'體驗',exact:true}).click();
 await page.getByLabel('播放速度',{exact:true}).selectOption('4');await page.getByRole('button',{name:'播放人生',exact:true}).click();
 let d=page.getByRole('dialog',{name:'當月事件回看'});await expect(d).toContainText('首次尚未到期');
 await d.getByRole('button',{name:'查看當月生活與資金'}).click();await d.getByRole('button',{name:'繼續播放人生',exact:true}).click();
 await expect(d).toContainText('第 2 月 · 第 1 次到期；原卡建立第 1 月');await d.getByRole('button',{name:'查看當月生活與資金'}).click();
 await expect(d.getByRole('region',{name:'本卡牌直接來源金流'})).toContainText('-$100.00');await page.keyboard.press('Escape');
 await page.getByLabel('人生時間軸',{exact:true}).fill('5');await page.getByRole('button',{name:'回看本月事件',exact:true}).click();
 d=page.getByRole('dialog',{name:'當月事件回看'});await expect(d).toContainText('第 2 次到期');await page.keyboard.press('Escape');
 await expect(finances(page)).toContainText('$796.00');await history(page,2);await page.getByRole('button',{name:'編輯',exact:true}).click();await expect(events(page).locator('ol>li')).toHaveCount(1);
});
test('危機中的週期修改與終止只改候選，取消不寫入，完整確認一次歷史',async({page})=>{
 await open(page,{cash:'0',cycle:true});await page.getByLabel('人生時間軸',{exact:true}).fill('2');
 async function plan(){
  await page.getByRole('button',{name:'檢視缺口選擇',exact:true}).click();await page.getByRole('button',{name:'設定可執行危機方案',exact:true}).click();
  const g=page.getByRole('dialog',{name:'可執行危機方案'});await g.getByRole('combobox',{name:'套用途徑',exact:true}).selectOption('original');
  await g.getByRole('button',{name:'開始設定候選方案'}).click();return g;
 }
 let g=await plan();await g.getByRole('button',{name:'修改計畫：週期支出',exact:true}).click();let d=page.getByRole('dialog',{name:'設定週期計畫'});
 await expect(d.getByRole('status')).toContainText('候選草稿');await d.getByRole('button',{name:'取消週期事件'}).click();
 await g.getByRole('button',{name:'終止週期計畫',exact:true}).click();d=page.getByRole('dialog',{name:'設定週期計畫'});
 await d.getByLabel('指定週期計畫',{exact:true}).selectOption({index:1});await apply(d);await g.getByRole('button',{name:'取消危機方案'}).click();
 await expect(finances(page)).toContainText('本月支出 $102.00');await history(page,1);await expect(events(page).locator('ol>li')).toHaveCount(1);
 g=await plan();await g.getByRole('button',{name:'終止週期計畫',exact:true}).click();d=page.getByRole('dialog',{name:'設定週期計畫'});
 await d.getByLabel('指定週期計畫',{exact:true}).selectOption({index:1});await apply(d);await g.getByRole('button',{name:'預覽整個危機方案'}).click();
 await expect(g).toContainText('完整期間沒有現金缺口');await g.getByRole('button',{name:'確認套用完整危機方案'}).click();
 await history(page,2);await expect(events(page).locator('ol>li')).toHaveCount(2);await expect(finances(page)).toContainText('本月支出 $0.00');
});
