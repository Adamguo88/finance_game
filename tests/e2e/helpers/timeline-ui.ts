import {expect,type Page} from '@playwright/test';
import {eventNames} from '../../../src/app/event-form';
export {history,events,finances} from './transport-ui';
const entry=process.env.PLAYWRIGHT_ENTRY_PATH??'/';
export async function open(page:Page,age=89){
 await page.goto(entry);await page.getByRole('button',{name:'開始我的人生旅程',exact:true}).click();
 await page.getByRole('button',{name:'填入範例資料',exact:true}).click();await page.getByLabel('初始年齡',{exact:true}).fill(String(age));
 for(let i=0;i<4;i++)await page.getByRole('button',{name:'下一步',exact:true}).click();
 await page.getByRole('button',{name:'建立這段人生',exact:true}).click();await page.getByRole('button',{name:'編輯',exact:true}).click();
}
export async function palette(page:Page){
 const region=page.getByRole('region',{name:'事件庫拖放盤'});
 if(!await region.isVisible())await page.getByText('拖入新卡到時間軸',{exact:true}).click();return region;
}
export async function fork(page:Page,month:number,name='分支'){
 await page.getByLabel('人生時間軸',{exact:true}).fill(String(month));await page.getByLabel('分支名稱',{exact:true}).fill(name);
 await page.getByRole('button',{name:`從第 ${month} 月建立分支`,exact:true}).click();
 const id=await page.getByLabel('目前人生',{exact:true}).inputValue();await page.getByRole('button',{name:'編輯',exact:true}).click();return id;
}
export async function addFamily(page:Page,type:'oneOffCashflow'|'memberStart'){
 await page.getByRole('button',{name:'家庭與教育',exact:true}).click();await page.getByRole('button',{name:'規劃家庭事件',exact:true}).click();
 await page.getByRole('button',{name:'設定：'+eventNames[type],exact:true}).click();return page.getByRole('dialog',{name:'設定家庭事件',exact:true});
}
export async function cashflow(page:Page,name:string,direction:'income'|'expense',amount:string,month='1'){
 const d=await addFamily(page,'oneOffCashflow');await d.getByLabel('名稱',{exact:true}).fill(name);
 await d.getByLabel('發生月份',{exact:true}).fill(month);await d.getByLabel('收支方向',{exact:true}).selectOption(direction);
 await d.getByLabel('用途',{exact:true}).selectOption(direction==='income'?'gift':'other');
 await d.getByLabel('指定成員',{exact:true}).selectOption('');await d.getByLabel('一次金額（元）',{exact:true}).fill(amount);
 await d.getByRole('button',{name:'預覽完整家庭影響'}).click();await d.getByRole('button',{name:'確認套用家庭變更'}).click();
}
export async function unchanged(page:Page){
 await expect(page.getByRole('dialog')).toHaveCount(0);await expect(page.getByRole('button',{name:'撤銷修改',exact:true})).toBeDisabled();
 await expect(page.getByRole('region',{name:'人生事件',exact:true}).locator('ol>li')).toHaveCount(0);
}
