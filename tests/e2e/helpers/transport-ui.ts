import {expect,type Page,type Locator} from '@playwright/test';
import {eventNames} from '../../../src/app/event-form';
import {transportEventTypes} from '../../../src/app/transport-form';
const entry=process.env.PLAYWRIGHT_ENTRY_PATH??'/';
export const events=(page:Page)=>page.getByRole('region',{name:'人生事件',exact:true});
export const finances=(page:Page)=>page.getByRole('region',{name:'本局財務資源'});
export async function history(page:Page,count:number){
 await page.getByRole('button',{name:'人生分支',exact:true}).click();
 await expect(page.getByRole('dialog',{name:'人生分支管理'}).getByText(`查看完整修改紀錄（${count} 筆）`,{exact:true})).toBeVisible();
 await page.keyboard.press('Escape');
}
export async function selectSource(d:Locator,label:string,name:string){
 const select=d.getByLabel(label,{exact:true}),option=select.locator('option:not([value=""])').filter({hasText:name});
 await expect(option).toHaveCount(1);await select.selectOption((await option.getAttribute('value'))!);
}
export async function profileEditor(page:Page){
 await page.getByRole('button',{name:'編輯初始分項',exact:true}).click();
 return page.getByRole('dialog',{name:'編輯初始分項',exact:true});
}
export async function applyProfile(d:Locator){
 await d.getByRole('button',{name:'預覽初始資料影響'}).click();
 await d.getByRole('button',{name:'確認套用初始資料'}).click();
}
export async function open(page:Page,initial:'none'|'amortizing'|'static'|'two-static'|'recast'='amortizing',replacement=false){
 await page.goto(entry);await page.getByRole('button',{name:'開始我的人生旅程',exact:true}).click();
 await page.getByLabel('初始年齡',{exact:true}).fill('89');
 for(let i=0;i<3;i++)await page.getByRole('button',{name:'下一步',exact:true}).click();
 await page.getByLabel('可動用現金（元）',{exact:true}).fill(initial==='recast'?'20000':'200000');
 await page.getByRole('button',{name:'下一步',exact:true}).click();
 await page.getByRole('button',{name:'建立這段人生',exact:true}).click();
 await page.getByRole('button',{name:'編輯',exact:true}).click();
 if(initial==='none')return;
 const d=await profileEditor(page);
 if(initial!=='recast'){
  await d.getByRole('button',{name:'新增持有資產',exact:true}).click();
  const car=d.getByRole('group',{name:'持有資產 1',exact:true});
  await car.getByLabel('名稱',{exact:true}).fill('原車');
  await car.getByRole('combobox',{name:'種類',exact:true}).selectOption('vehicle');
  await car.getByLabel('期初價值（元）',{exact:true}).fill('200000');
  if(replacement){
   await d.getByRole('button',{name:'新增持有資產',exact:true}).click();
   const replacement=d.getByRole('group',{name:'持有資產 2',exact:true});
   await replacement.getByLabel('名稱',{exact:true}).fill('替代車');
   await replacement.getByRole('combobox',{name:'種類',exact:true}).selectOption('vehicle');
   await replacement.getByLabel('期初價值（元）',{exact:true}).fill('200000');
  }
 }
 for(let i=1;i<=(initial==='two-static'?2:1);i++){
  await d.getByRole('button',{name:'新增負債',exact:true}).click();
  const loan=d.getByRole('group',{name:`負債 ${i}`,exact:true});
  await loan.getByLabel('名稱',{exact:true}).fill(initial==='recast'?'貸款':i===1?'原車貸':'第二擔保');
  await loan.getByLabel('期初本金（元）',{exact:true}).fill(initial==='static'||initial==='recast'?'10000':'100000');
  if(initial!=='recast')await loan.getByRole('combobox',{name:'擔保資產',exact:true}).selectOption({label:'原車'});
  if(initial==='amortizing'||initial==='recast'){
   await loan.getByRole('combobox',{name:'種類',exact:true}).selectOption('amortizing');
   await loan.getByLabel('年利率（%）',{exact:true}).fill(initial==='recast'?'0':'12');
   await loan.getByLabel('第一付款月',{exact:true}).fill('1');
   await loan.getByLabel('付款期數',{exact:true}).fill(initial==='recast'?'10':'12');
  }
 }
 await applyProfile(d);await history(page,1);
}
export async function garage(page:Page){await page.getByRole('button',{name:'車庫與貸款',exact:true}).click();return page.getByRole('dialog',{name:'車庫與逐筆貸款'});}
export async function add(page:Page,type:typeof transportEventTypes[number]){
 await garage(page);await page.getByRole('button',{name:'開啟交通與貸款事件庫'}).click();
 await page.getByRole('button',{name:'設定：'+eventNames[type],exact:true}).click();
 return page.getByRole('dialog',{name:'設定交通事件',exact:true});
}
export async function schedule(d:Locator,first='3',term='10'){
 await d.getByLabel('年利率（%）',{exact:true}).fill('0');
 await d.getByLabel('利率模式',{exact:true}).selectOption('fixed');
 await d.getByLabel('第一付款月',{exact:true}).fill(first);await d.getByLabel('付款期數',{exact:true}).fill(term);
}
export async function vehicle(page:Page,month='2'){
 const d=await add(page,'buyVehicle');await d.getByLabel('發生月份',{exact:true}).fill(month);
 await d.getByLabel('車輛名稱',{exact:true}).fill('明確新車');
 await d.getByLabel('車輛價款（元）',{exact:true}).fill('100000');
 await d.getByLabel('自付金額（元）',{exact:true}).fill('40000');
 await d.getByLabel('購車費用（元）',{exact:true}).fill('1000');
 await d.getByRole('checkbox',{name:'明確使用車貸',exact:true}).check();
 await d.getByLabel('車貸名稱',{exact:true}).fill('明確車貸');await schedule(d,month,'60');
 await d.getByRole('checkbox',{name:'明確新增每月持有費',exact:true}).check();
 await d.getByLabel('持有費名稱',{exact:true}).fill('明確持有費');
 await d.getByLabel('每月持有費（元）',{exact:true}).fill('2000');return d;
}
export async function confirm(d:Locator){
 await d.getByRole('button',{name:'預覽完整交通影響'}).click();
 await expect(d.getByRole('region',{name:'交通與貸款影響預覽'})).toContainText('逐筆貸款比較');
 await d.getByRole('button',{name:'確認套用交通變更'}).click();
}
