import {expect,type Page,type Locator} from '@playwright/test';
import {insuranceEventTypes} from '../../../src/app/insurance-form';
const entry=process.env.PLAYWRIGHT_ENTRY_PATH??'/';
export const opener=(page:Page)=>page.locator('header').getByRole('button',{name:'醫療與保障',exact:true});
export const events=(page:Page)=>page.getByRole('region',{name:'人生事件',exact:true});
export const finances=(page:Page)=>page.getByRole('region',{name:'本局財務資源'});
export async function history(page:Page,count:number){
 await page.getByRole('button',{name:'人生分支',exact:true}).click();
 await expect(page.getByRole('dialog',{name:'人生分支管理'}).getByText(`查看完整修改紀錄（${count} 筆）`,{exact:true})).toBeVisible();
 await page.keyboard.press('Escape');
}
export async function open(page:Page){
 await page.goto(entry);
 await page.getByRole('button',{name:'開始我的人生旅程',exact:true}).click();
 await page.getByLabel('初始年齡',{exact:true}).fill('89');
 for(let i=0;i<3;i++)await page.getByRole('button',{name:'下一步',exact:true}).click();
 await page.getByLabel('可動用現金（元）',{exact:true}).fill('0');
 await page.getByRole('button',{name:'下一步',exact:true}).click();
 await page.getByRole('button',{name:'建立這段人生',exact:true}).click();
 await page.getByRole('button',{name:'編輯',exact:true}).click();
}
export async function overview(page:Page){await opener(page).click();return page.getByRole('dialog',{name:'醫療與保障總覽',exact:true});}
export async function choose(page:Page,type:typeof insuranceEventTypes[number]){
 const panel=await overview(page);
 await panel.getByRole('button',{name:type==='policyStart'?'新增保障與保費':type==='policyEnd'?'規劃結束此保障':type==='medicalLoss'?'安排明確損失':'規劃此損失給付',exact:true}).click();
 return page.getByRole('dialog',{name:'設定醫療與保障',exact:true});
}
export async function fill(d:Locator,type:typeof insuranceEventTypes[number]){
 if(type!=='policyEnd')await d.getByLabel('事件名稱',{exact:true}).fill(type==='policyStart'?'明確保障':type==='medicalLoss'?'明確損失':'明確給付');
 if(type==='policyStart'){
  await d.getByRole('checkbox',{name:'醫療',exact:true}).check();
  await d.getByRole('checkbox',{name:'意外',exact:true}).check();
  await d.getByLabel('每筆損失免賠額（元）',{exact:true}).fill('10000');
  await d.getByLabel('分攤率（%）',{exact:true}).fill('80');
  await d.getByLabel('全期間總額度（元）',{exact:true}).fill('50000');
  await d.getByLabel('保費名稱',{exact:true}).fill('明確保費');
  await d.getByLabel('明確每月保費（元）',{exact:true}).fill('1000');
 }
 if(type==='medicalLoss'){
  await d.getByLabel('指定保障',{exact:true}).selectOption({label:'明確保障 · 第1月起'});
  await d.getByLabel('損失類型',{exact:true}).selectOption('medical');
  await d.getByLabel('全額損失（元）',{exact:true}).fill('100000');
  await d.getByLabel('明確排除額（元）',{exact:true}).fill('20000');
 }
 if(type==='claimPayment')await d.getByLabel('本次實際給付（元）',{exact:true}).fill('50000');
}
export async function confirm(d:Locator){
 await d.getByRole('button',{name:'預覽完整醫療保障影響'}).click();
 await expect(d.getByRole('region',{name:'醫療與保障影響預覽'})).toContainText('逐筆保障比較');
 await d.getByRole('button',{name:'確認套用醫療保障變更'}).click();
}
export async function policy(page:Page){const d=await choose(page,'policyStart');await fill(d,'policyStart');await confirm(d);}
export async function loss(page:Page){
 await page.getByLabel('人生時間軸',{exact:true}).fill('1');
 const d=await choose(page,'medicalLoss');await fill(d,'medicalLoss');await confirm(d);
}
export async function sameMonthLoss(page:Page){
 const d=await choose(page,'medicalLoss');await fill(d,'medicalLoss');
 await d.getByText('同月順序與事件關聯',{exact:true}).click();
 await d.getByLabel('同月順序',{exact:true}).fill('1');
 await d.getByRole('checkbox',{name:'第1月 · 開始保障與保費',exact:true}).check();
 await confirm(d);
}
