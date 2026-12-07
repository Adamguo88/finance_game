import {test,expect} from '@playwright/test';
import {eventNames} from '../../src/app/event-form';
import {transportEventTypes} from '../../src/app/transport-form';
import {open,add,schedule,vehicle,confirm,history,events,finances,garage,selectSource,profileEditor,applyProfile} from './helpers/transport-ui';
for(const type of transportEventTypes)test(`交通卡 ${type} 預覽、未修改確認、移除與來源保持`,async({page})=>{
 await open(page);let d;
 if(type==='buyVehicle')d=await vehicle(page);
 else{d=await add(page,type);await d.getByLabel('發生月份',{exact:true}).fill('2');}
 if(type==='sellAsset'){
  await selectSource(d,'出售資產','原車');
  await d.getByLabel('出售價款（元）',{exact:true}).fill('180000');
  await d.getByLabel('出售費用（元）',{exact:true}).fill('2000');
  await d.getByRole('group',{name:'貸款結清清單'}).getByRole('checkbox').check();
  await d.getByLabel('結清費用 1（元）',{exact:true}).fill('50');
 }
 if(type==='borrow'){
  await d.getByLabel('借款名稱',{exact:true}).fill('明確借款');
  await d.getByLabel('明確借入本金（元）',{exact:true}).fill('100000');await schedule(d);
 }
 if(type==='loanPayoff'||type==='loanPrepay'||type==='refinance')await selectSource(d,'指定負債','原車貸');
 if(type==='loanPrepay'){
  await d.getByLabel('額外還本（元）',{exact:true}).fill('3000');
  await d.getByLabel('提前還款模式',{exact:true}).selectOption('recast');
 }
 if(type==='refinance'){
  await d.getByLabel('新貸名稱',{exact:true}).fill('新排程');
  await d.getByLabel('新貸明確本金（元）',{exact:true}).fill('100000');
  await d.getByLabel('還款／轉貸費用（元）',{exact:true}).fill('50');await schedule(d);
 }
 await confirm(d);await history(page,2);
 await expect(events(page).locator('ol>li')).toHaveCount(1);
 await expect(page.getByRole('button',{name:new RegExp('^時間軸：'+eventNames[type])})).toBeAttached();
 await events(page).getByRole('button',{name:'編輯此事件'}).click();
 d=page.getByRole('dialog',{name:'設定交通事件',exact:true});
 const form=await d.locator('form').evaluate(el=>Array.from(new FormData(el as HTMLFormElement).entries()));
 await confirm(d);await history(page,2);
 await events(page).getByRole('button',{name:'編輯此事件'}).click();
 expect(await d.locator('form').evaluate(el=>Array.from(new FormData(el as HTMLFormElement).entries()))).toEqual(form);
 await page.keyboard.press('Escape');
 if(type==='buyVehicle'){
  await page.getByRole('button',{name:/^時間軸：購買車輛/}).focus();await page.keyboard.press('ArrowRight');
  await expect(d.getByLabel('發生月份',{exact:true})).toHaveValue('3');
  await d.getByRole('button',{name:'預覽完整交通影響'}).click();
  await expect(d.getByRole('alert')).toBeVisible();await page.keyboard.press('Escape');await history(page,2);
 }
 await page.getByLabel('人生時間軸',{exact:true}).fill('2');
 await page.getByRole('button',{name:'人生回憶錄',exact:true}).click();
 await expect(page.getByRole('dialog',{name:'人生回憶錄'})).not.toContainText('尚未支援計算');await page.keyboard.press('Escape');
 await page.getByLabel('人生時間軸',{exact:true}).fill('0');
 await events(page).getByRole('button',{name:'移除此事件'}).click();
 const remove=page.getByRole('dialog',{name:'移除交通事件',exact:true});
 await remove.getByRole('button',{name:'預覽移除影響'}).click();
 await remove.getByRole('button',{name:'確認套用交通變更'}).click();
 await expect(events(page).locator('ol>li')).toHaveCount(0);await history(page,3);
});
test('出售須明選全部擔保負債，漏選、錯誤數字及取消不改本局',async({page})=>{
 await open(page,'two-static');const before=await finances(page).innerText(),d=await add(page,'sellAsset');
 await d.getByLabel('發生月份',{exact:true}).fill('2');await selectSource(d,'出售資產','原車');
 await d.getByLabel('出售價款（元）',{exact:true}).fill('180000');
 await d.getByRole('button',{name:'預覽完整交通影響'}).click();await expect(d.getByRole('alert')).toContainText('全部仍有餘額');
 const choices=d.getByRole('group',{name:'貸款結清清單'}).getByRole('checkbox');await expect(choices).toHaveCount(2);
 await choices.first().check();await d.getByRole('button',{name:'預覽完整交通影響'}).click();await expect(d.getByRole('alert')).toBeVisible();
 await choices.last().check();await d.getByRole('button',{name:'預覽完整交通影響'}).click();
 await expect(d.getByRole('button',{name:'確認套用交通變更'})).toBeVisible();
 await d.getByLabel('出售價款（元）',{exact:true}).fill('1e3');await expect(d.getByRole('button',{name:'確認套用交通變更'})).toHaveCount(0);
 await d.getByRole('button',{name:'預覽完整交通影響'}).click();await expect(d.getByRole('alert')).toBeVisible();
 await page.keyboard.press('Escape');await expect(page.getByRole('button',{name:'車庫與貸款',exact:true})).toBeFocused();
 expect(await finances(page).innerText()).toBe(before);await history(page,1);await expect(events(page).locator('ol>li')).toHaveCount(0);
});
test('未來分支出售車輛只結清一次，保留原人生、逐筆來源、快照與焦點',async({page})=>{
 await open(page,'none');let d=await vehicle(page,'1');await confirm(d);
 await page.getByLabel('人生時間軸',{exact:true}).fill('1');
 await expect(finances(page)).toContainText('$156,000.00');await expect(finances(page)).toContainText('貸款本息 $1,000.00');
 await expect(page.getByRole('img',{name:/^車庫：/})).toHaveAttribute('data-vehicles','1');
 const details=page.getByRole('complementary',{name:'目前人生財務'});await details.getByText('查看本月資金來源',{exact:true}).click();
 await expect(details).toContainText('明確車貸');
 let panel=await garage(page);await expect(panel).toContainText('剩餘 59 期');
 await expect(panel).toContainText('排程月付 $1,000.00');await expect(panel).toContainText('持有費本月實付 $2,000.00');await page.keyboard.press('Escape');
 await page.getByRole('button',{name:'從第 1 月建立分支',exact:true}).click();
 await page.getByRole('button',{name:'編輯',exact:true}).click();
 panel=await garage(page);await panel.getByRole('button',{name:'規劃出售此車'}).click();d=page.getByRole('dialog',{name:'設定交通事件',exact:true});
 await d.getByLabel('發生月份',{exact:true}).fill('3');await d.getByLabel('出售價款（元）',{exact:true}).fill('80000');
 await d.getByLabel('出售費用（元）',{exact:true}).fill('1000');await d.getByRole('group',{name:'貸款結清清單'}).getByRole('checkbox').check();
 await d.getByRole('checkbox',{name:/明確持有費/}).check();await d.getByRole('button',{name:'預覽完整交通影響'}).click();
 await d.getByLabel('比較交通月份',{exact:true}).selectOption('3');await expect(d.getByRole('region',{name:'交通與貸款影響預覽'})).toContainText('$174,000.00');
 for(const viewport of [{width:1280,height:800},{width:1440,height:900},{width:1920,height:1080}]){
  await page.setViewportSize(viewport);expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  expect(await d.evaluate(e=>e.scrollWidth<=e.clientWidth)).toBe(true);
 }
 await d.getByRole('button',{name:'確認套用交通變更'}).click();await history(page,1);
 await page.getByLabel('人生時間軸',{exact:true}).fill('3');await expect(finances(page)).toContainText('$174,000.00');
 await expect(finances(page)).toContainText('貸款本息 $58,000.00');
 const before=await finances(page).innerText();await page.getByLabel('人生時間軸',{exact:true}).fill('2');await page.getByLabel('人生時間軸',{exact:true}).fill('3');
 expect(await finances(page).innerText()).toBe(before);
 await expect(page.getByRole('img',{name:/^車庫：/})).toHaveAttribute('data-vehicles','0');
 await page.getByRole('button',{name:/^車庫：/}).click();panel=page.getByRole('dialog',{name:'車庫與逐筆貸款'});
 await expect(panel).toContainText('已出售');await expect(panel).toContainText('已結清');await expect(panel.getByRole('button',{name:'規劃出售此車'})).toBeDisabled();
 await page.keyboard.press('Escape');await expect(page.getByRole('button',{name:/^車庫：/})).toBeFocused();
 await page.getByRole('button',{name:'平行人生',exact:true}).click();const compare=page.getByRole('region',{name:'平行人生比較'});
 await expect(compare).toContainText('$150,000.00');await expect(compare).toContainText('$174,000.00');
 await page.getByRole('button',{name:'編輯',exact:true}).click();await expect(events(page).getByRole('button',{name:'編輯此事件'}).first()).toBeDisabled();
 await page.getByLabel('目前人生',{exact:true}).selectOption({index:0});await page.getByLabel('人生時間軸',{exact:true}).fill('3');
 await expect(finances(page)).toContainText('$150,000.00');await expect(events(page).locator('ol>li')).toHaveCount(1);await history(page,1);
});
test('固定餘額只允許明確減本金，不虛構攤還排程',async({page})=>{
 await open(page,'static');let panel=await garage(page);await panel.getByRole('button',{name:'規劃部分還本',exact:true}).click();
 const d=page.getByRole('dialog',{name:'設定交通事件',exact:true});await d.getByLabel('額外還本（元）',{exact:true}).fill('1000');
 await d.getByLabel('提前還款模式',{exact:true}).selectOption('balanceOnly');
 await expect(d.getByRole('option',{name:'剩餘期數重算下月月付'})).toHaveCount(0);await confirm(d);
 await page.getByLabel('人生時間軸',{exact:true}).fill('1');panel=await garage(page);
 await expect(panel).toContainText('固定餘額，沒有自動付款排程');await expect(panel).toContainText('月末本金 $9,000.00');
 await page.keyboard.press('Escape');await history(page,2);
});
test('移除初始資產須同次重新指定擔保與出售引用，歷史保留原車',async({page})=>{
 await open(page,'amortizing',true);let d=await add(page,'sellAsset');await d.getByLabel('發生月份',{exact:true}).fill('2');
 await selectSource(d,'出售資產','原車');await d.getByLabel('出售價款（元）',{exact:true}).fill('180000');
 await d.getByLabel('出售費用（元）',{exact:true}).fill('2000');await d.getByRole('group',{name:'貸款結清清單'}).getByRole('checkbox').check();await confirm(d);
 d=await profileEditor(page);await d.getByRole('group',{name:'持有資產 1',exact:true}).getByRole('button',{name:'移除此項目'}).click();
 const refs=d.getByRole('group',{name:'已移除項目的引用',exact:true}).getByRole('combobox');await expect(refs).toHaveCount(2);
 for(let i=0;i<2;i++)await refs.nth(i).selectOption({label:'替代車'});await applyProfile(d);await history(page,3);
 d=await profileEditor(page);await expect(d.getByRole('group',{name:'持有資產 1',exact:true}).getByLabel('名稱',{exact:true})).toHaveValue('替代車');
 await expect(d.getByRole('group',{name:'負債 1',exact:true}).getByRole('combobox',{name:'擔保資產',exact:true}).locator('option:checked')).toHaveText('替代車');await page.keyboard.press('Escape');
 await events(page).getByRole('button',{name:'編輯此事件'}).click();d=page.getByRole('dialog',{name:'設定交通事件',exact:true});
 await expect(d.getByLabel('出售資產',{exact:true}).locator('option:checked')).toContainText('替代車');await page.keyboard.press('Escape');
 // Undo the initial-data edit to verify its history also restores both references.
 await page.getByRole('button',{name:'人生分支',exact:true}).click();const manager=page.getByRole('dialog',{name:'人生分支管理'});
 await manager.getByRole('button',{name:'預覽撤銷上一個修改'}).click();await manager.getByRole('button',{name:'確認撤銷上一個修改'}).click();
 d=await profileEditor(page);await expect(d.getByRole('group',{name:'負債 1',exact:true}).getByRole('combobox',{name:'擔保資產',exact:true}).locator('option:checked')).toHaveText('原車');await page.keyboard.press('Escape');
 await events(page).getByRole('button',{name:'編輯此事件'}).click();d=page.getByRole('dialog',{name:'設定交通事件',exact:true});
 await expect(d.getByLabel('出售資產',{exact:true}).locator('option:checked')).toContainText('原車');
});
test('人生倒數月無有效下期付款時禁止再融資，終點禁止所有新卡',async({page})=>{
 await open(page);await page.getByLabel('人生時間軸',{exact:true}).fill('11');let panel=await garage(page);
 await expect(panel.getByRole('button',{name:'規劃再融資',exact:true})).toBeDisabled();await panel.getByRole('button',{name:'開啟交通與貸款事件庫'}).click();
 let library=page.getByRole('dialog',{name:'人生事件庫'});await expect(library.getByRole('button',{name:'設定：再融資',exact:true})).toBeDisabled();
 await expect(library.getByRole('button',{name:'設定：明確新增借款',exact:true})).toBeEnabled();await page.keyboard.press('Escape');
 await page.getByLabel('人生時間軸',{exact:true}).fill('12');panel=await garage(page);await expect(panel.getByRole('button',{name:'規劃出售此車'})).toBeDisabled();
 await panel.getByRole('button',{name:'開啟交通與貸款事件庫'}).click();library=page.getByRole('dialog',{name:'人生事件庫'});
 for(const button of await library.getByRole('button',{name:/^設定：/}).all())await expect(button).toBeDisabled();await page.keyboard.press('Escape');
 await history(page,1);await expect(events(page).locator('ol>li')).toHaveCount(0);
});
