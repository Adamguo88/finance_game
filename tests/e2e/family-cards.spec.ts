import {test,expect,type Page,type Locator} from '@playwright/test';
import {eventNames} from '../../src/app/event-form';
import {familyEventTypes} from '../../src/app/family-event-form';
const entry=process.env.PLAYWRIGHT_ENTRY_PATH??'/';
const finance=(page:Page)=>page.getByRole('region',{name:'本局財務資源'});
const events=(page:Page)=>page.getByRole('region',{name:'人生事件',exact:true});
async function source(dialog:Locator,field:string,name:string){
 const select=dialog.getByLabel(field,{exact:true}),option=select.locator('option:not([value=""])').filter({hasText:name});
 await expect(option).toHaveCount(1);
 await select.selectOption((await option.getAttribute('value'))!);
}
async function history(page:Page,count:number){
 await page.getByRole('button',{name:'人生分支',exact:true}).click();
 await expect(page.getByRole('dialog',{name:'人生分支管理'}).getByText(`查看完整修改紀錄（${count} 筆）`,{exact:true})).toBeVisible();
 await page.keyboard.press('Escape');
}
async function open(page:Page){
 await page.goto(entry);
 await page.getByRole('button',{name:'開始我的人生旅程',exact:true}).click();
 await page.getByRole('button',{name:'填入範例資料',exact:true}).click();
 await page.getByLabel('初始年齡',{exact:true}).fill('89');
 await page.getByRole('button',{name:'下一步',exact:true}).click();
 await page.getByRole('button',{name:'新增收入',exact:true}).click();
 const side=page.getByRole('group',{name:'收入 2',exact:true});
 await side.getByLabel('名稱',{exact:true}).fill('兼職');
 await side.getByRole('combobox').selectOption('side');
 await side.getByLabel('收入金額（元）',{exact:true}).fill('10000');
 await page.getByRole('button',{name:'下一步',exact:true}).click();
 await page.getByText('展開支出明細',{exact:true}).click();
 await page.getByRole('group',{name:'支出 1',exact:true}).getByLabel('支出金額（元）',{exact:true}).fill('20000');
 await page.getByRole('group',{name:'支出 2',exact:true}).getByLabel('支出金額（元）',{exact:true}).fill('10000');
 for(let i=0;i<2;i++)await page.getByRole('button',{name:'下一步',exact:true}).click();
 await page.getByRole('button',{name:'建立這段人生',exact:true}).click();
 await page.getByRole('button',{name:'家庭與教育',exact:true}).click();
 await page.getByRole('button',{name:'管理初始成員',exact:true}).click();
 await page.getByRole('button',{name:'新增初始成員',exact:true}).click();
 await page.getByLabel('名稱',{exact:true}).fill('成員');
 await page.getByRole('combobox',{name:'關係',exact:true}).selectOption('child');
 await page.getByRole('button',{name:'預覽完整家庭影響'}).click();
 await page.getByRole('button',{name:'確認套用家庭變更'}).click();
 await page.getByRole('button',{name:'編輯',exact:true}).click();
 await history(page,1);
}
async function add(page:Page,type:typeof familyEventTypes[number]){
 await page.getByRole('button',{name:'家庭與教育',exact:true}).click();
 await page.getByRole('button',{name:'規劃家庭事件',exact:true}).click();
 await page.getByRole('button',{name:'設定：'+eventNames[type],exact:true}).click();
 return page.getByRole('dialog',{name:'設定家庭事件',exact:true});
}
async function apply(dialog:Locator){
 await dialog.getByRole('button',{name:'預覽完整家庭影響'}).click();
 await expect(dialog.getByRole('region',{name:'家庭影響預覽'})).toBeVisible();
 await dialog.getByRole('button',{name:'確認套用家庭變更'}).click();
}
async function stream(page:Page,type:'incomeStart'|'expenseStart',name:string,month:string,amount:string,member?:string){
 const d=await add(page,type);
 await d.getByLabel('發生月份',{exact:true}).fill(month);
 await d.getByLabel('名稱',{exact:true}).fill(name);
 await d.getByLabel('來源種類',{exact:true}).selectOption(type==='incomeStart'?'salary':'dependent');
 if(member)await source(d,'指定成員',member);
 await d.getByLabel('每月金額（元）',{exact:true}).fill(amount);
 return d;
}
for(const type of familyEventTypes)test(`家庭卡 ${type} 預覽、新增、無修改確認及移除保留完整歷史`,async({page})=>{
 await open(page);
 const dialog=await add(page,type);
 await dialog.getByLabel('發生月份',{exact:true}).fill('2');
 if(type==='memberStart'){
  await dialog.getByLabel('名稱',{exact:true}).fill('指定家人');
  await dialog.getByLabel('家庭關係',{exact:true}).selectOption('partner');
 }
 if(type==='memberRelationChange'){
  await source(dialog,'指定成員','成員');
  await dialog.getByLabel('家庭關係',{exact:true}).selectOption('dependent');
 }
 if(type==='memberEnd')await source(dialog,'指定成員','成員');
 if(type==='oneOffCashflow'){
  await dialog.getByLabel('名稱',{exact:true}).fill('明確婚禮支出');
  await dialog.getByLabel('收支方向',{exact:true}).selectOption('expense');
  await dialog.getByLabel('用途',{exact:true}).selectOption('wedding');
  await source(dialog,'指定成員','成員');
  await dialog.getByLabel('一次金額（元）',{exact:true}).fill('100.25');
 }
 if(type==='incomeStart'||type==='expenseStart'){
  await dialog.getByLabel('名稱',{exact:true}).fill(type==='incomeStart'?'新工作':'明確照護');
  await dialog.getByLabel('來源種類',{exact:true}).selectOption(type==='incomeStart'?'side':'dependent');
  await source(dialog,'指定成員','成員');
  await dialog.getByLabel('每月金額（元）',{exact:true}).fill('100.25');
  await dialog.getByLabel('結束月份',{exact:false}).fill('5');
 }
 if(type==='incomeEnd')await source(dialog,'指定收入來源','薪資');
 if(type==='expenseEnd')await source(dialog,'指定支出項目','生活費');
 await apply(dialog);
 await expect(events(page).locator('ol>li')).toHaveCount(1);
 await expect(page.getByRole('button',{name:new RegExp('^時間軸：'+eventNames[type])})).toBeAttached();
 await history(page,2);
 await page.getByLabel('人生時間軸',{exact:true}).fill('2');
 if(type==='incomeStart')await expect(finance(page)).toContainText('本月收入 $60,100.25');
 if(type==='expenseStart'||type==='oneOffCashflow')await expect(finance(page)).toContainText('本月支出 $30,100.25');
 if(type==='incomeEnd')await expect(finance(page)).toContainText('本月收入 $10,000.00');
 if(type==='expenseEnd')await expect(finance(page)).toContainText('本月支出 $10,000.00');
 if(type==='memberStart'||type==='memberEnd')await expect(page.getByRole('img',{name:/^家庭區：/})).toHaveAttribute('data-active-members',type==='memberStart'?'2':'0');
 const before=await finance(page).innerText();
 // Edit a future event so the unchanged-confirm check does not create a past-decision branch.
 await page.getByLabel('人生時間軸',{exact:true}).fill('0');
 await events(page).getByRole('button',{name:'編輯此事件'}).click();
 await apply(dialog);
 await history(page,2);
 await expect(events(page).locator('ol>li')).toHaveCount(1);
 await page.getByLabel('人生時間軸',{exact:true}).fill('2');
 expect(await finance(page).innerText()).toBe(before);
 await page.getByLabel('人生時間軸',{exact:true}).fill('0');
 await events(page).getByRole('button',{name:'移除此事件'}).click();
 const remove=page.getByRole('dialog',{name:'移除家庭事件',exact:true});
 await remove.getByRole('button',{name:'預覽移除影響'}).click();
 await remove.getByRole('button',{name:'確認套用家庭變更'}).click();
 await expect(events(page).locator('ol>li')).toHaveCount(0);
 await history(page,3);
 await page.getByLabel('人生時間軸',{exact:true}).fill('2');
 await expect(finance(page)).toContainText('本月收入 $60,000.00');
 await expect(finance(page)).toContainText('本月支出 $30,000.00');
 await expect(page.getByRole('img',{name:/^家庭區：/})).toHaveAttribute('data-active-members','1');
});

test('排程來源可供分項卡使用，同月關聯與無效數字不污染本局',async({page})=>{
 await open(page);
 let dialog=await add(page,'memberStart');
 await dialog.getByLabel('發生月份',{exact:true}).fill('2');
 await dialog.getByLabel('名稱',{exact:true}).fill('明確成員');
 await dialog.getByLabel('家庭關係',{exact:true}).selectOption('partner');
 await apply(dialog);
 dialog=await stream(page,'incomeStart','同名新工作','2','123.45','明確成員');
 await dialog.getByText('同月順序與事件關聯',{exact:true}).click();
 await dialog.getByLabel('同月順序（從0開始）',{exact:true}).fill('1');
 await dialog.getByRole('checkbox',{name:/第 2 月 · 加入家庭成員/}).check();
 await apply(dialog);
 dialog=await stream(page,'expenseStart','事件租金','2','100');
 await dialog.getByLabel('來源種類',{exact:true}).selectOption('rent');
 await dialog.getByText('同月順序與事件關聯',{exact:true}).click();
 await dialog.getByLabel('同月順序（從0開始）',{exact:true}).fill('2');
 await apply(dialog);
 const hand=page.getByRole('region',{name:'人生策略牌桌'});
 await hand.getByRole('searchbox',{name:'搜尋牌卡'}).fill('加薪');
 await hand.getByRole('button',{name:'選牌：調整正常月薪',exact:true}).click();
 await hand.getByRole('button',{name:'設定這張牌',exact:true}).click();
 const financial=page.getByRole('dialog',{name:'設定分項事件',exact:true});
 await source(financial,'收入來源','同名新工作');
 await financial.getByLabel('發生月份',{exact:true}).fill('3');
 await financial.getByLabel('此來源新的正常月收入（元）',{exact:true}).fill('200');
 await financial.getByRole('button',{name:'預覽完整期間影響'}).click();
 await financial.getByRole('button',{name:'確認套用事件變更'}).click();
 await page.getByLabel('人生時間軸',{exact:true}).fill('3');
 await expect(finance(page)).toContainText('本月收入 $60,200.00');
 const before=await finance(page).innerText();
 dialog=await add(page,'oneOffCashflow');
 await dialog.getByLabel('發生月份',{exact:true}).fill('2');
 await dialog.getByLabel('名稱',{exact:true}).fill('加入當月支出');
 await dialog.getByLabel('收支方向',{exact:true}).selectOption('expense');
 await dialog.getByLabel('用途',{exact:true}).selectOption('other');
 await source(dialog,'指定成員','明確成員');
 await dialog.getByLabel('一次金額（元）',{exact:true}).fill('1');
 await dialog.getByText('同月順序與事件關聯',{exact:true}).click();
 await dialog.getByLabel('同月順序（從0開始）',{exact:true}).fill('3');
 await dialog.getByRole('button',{name:'預覽完整家庭影響'}).click();
 await expect(dialog.getByRole('alert')).toBeVisible();
 await dialog.getByRole('checkbox',{name:/第 2 月 · 加入家庭成員/}).check();
 await dialog.getByRole('button',{name:'預覽完整家庭影響'}).click();
 await expect(dialog.getByRole('button',{name:'確認套用家庭變更'})).toBeVisible();
 await dialog.getByLabel('一次金額（元）',{exact:true}).fill('1e2');
 await expect(dialog.getByRole('button',{name:'確認套用家庭變更'})).toHaveCount(0);
 await dialog.getByRole('button',{name:'預覽完整家庭影響'}).click();
 await expect(dialog.getByRole('alert')).toBeVisible();
 await page.keyboard.press('Escape');
 expect(await finance(page).innerText()).toBe(before);
 await expect(events(page).locator('ol>li')).toHaveCount(4);
 await history(page,5);
 await page.getByRole('button',{name:/^家庭區：/}).click();
 await expect(page.getByRole('dialog',{name:'家庭與教育'})).toContainText('明確成員');
 await page.keyboard.press('Escape');
 await expect(page.getByRole('button',{name:/^家庭區：/})).toBeFocused();
});

test('分支終止未來照護費，保留原人生、回溯、回憶錄及已走事件鎖定',async({page})=>{
 await open(page);
 let dialog=await stream(page,'expenseStart','明確扶養','1','100.25','成員');
 await apply(dialog);
 await page.getByLabel('人生時間軸',{exact:true}).fill('1');
 await page.getByRole('button',{name:'從第 1 月建立分支',exact:true}).click();
 dialog=await add(page,'expenseEnd');
 await dialog.getByLabel('發生月份',{exact:true}).fill('3');
 await source(dialog,'指定支出項目','明確扶養');
 await dialog.getByRole('button',{name:'預覽完整家庭影響'}).click();
 for(const viewport of [{width:1280,height:800},{width:1440,height:900},{width:1920,height:1080}]){
  await page.setViewportSize(viewport);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  expect(await dialog.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
 }
 await page.keyboard.press('Tab');
 expect(await dialog.evaluate(e=>e.contains(document.activeElement))).toBe(true);
 await dialog.getByRole('button',{name:'確認套用家庭變更'}).click();
 await history(page,1);
 await page.getByLabel('人生時間軸',{exact:true}).fill('3');
 await expect(finance(page)).toContainText('本月支出 $30,000.00');
 await page.getByLabel('人生時間軸',{exact:true}).fill('2');
 await expect(finance(page)).toContainText('本月支出 $30,100.25');
 await page.getByLabel('人生時間軸',{exact:true}).fill('3');
 await page.getByRole('button',{name:'人生回憶錄',exact:true}).click();
 await expect(page.getByRole('dialog',{name:'人生回憶錄'})).toContainText('明確扶養');
 await page.keyboard.press('Escape');
 await page.getByRole('button',{name:'編輯',exact:true}).click();
 await expect(events(page).getByRole('button',{name:'編輯此事件'}).first()).toBeDisabled();
 await page.getByLabel('目前人生',{exact:true}).selectOption({index:0});
 await page.getByLabel('人生時間軸',{exact:true}).fill('3');
 await expect(finance(page)).toContainText('本月支出 $30,100.25');
 await expect(events(page).locator('ol>li')).toHaveCount(1);
 await history(page,2);
});
