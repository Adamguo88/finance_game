import {test,expect,type Download} from '@playwright/test';
import {transportScenario,vehicle,sale,borrowing,refinancing} from '../fixtures/transport';
const entry=process.env.PLAYWRIGHT_ENTRY_PATH??'/';
async function read(d:Download){const s=await d.createReadStream();if(!s)throw Error('download');const a=[];for await(const c of s)a.push(c);return JSON.parse(Buffer.concat(a).toString('utf8'));}
test('unsupported transport handlers reject imports without overwriting current family work or saved IndexedDB',async({page})=>{
 const source={format:'life-studio',scenarios:[transportScenario()]};await page.goto(entry);const upload=page.getByLabel(/^(首頁)?匯入人生存檔$/);await upload.setInputFiles({name:'original.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(source))});await page.getByRole('button',{name:'儲存',exact:true}).click();await expect(page.locator('.workspaceState')).toHaveText('已儲存至本機');
 const events=[vehicle(),sale(),borrowing(),refinancing(),{id:'payoff',type:'loanPayoff',month:2,sequence:0,dependsOn:[],liabilityId:'car-loan',fee:0},{id:'prepay',type:'loanPrepay',month:2,sequence:0,dependsOn:[],liabilityId:'car-loan',principal:100,fee:0,mode:'recast'}];
 for(const e of events){await page.getByLabel('匯入人生存檔',{exact:true}).setInputFiles({name:'unsupported.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify({...source,scenarios:[{...source.scenarios[0],events:[e]}]}))});await expect(page.getByRole('status')).toContainText('尚未支援計算');await expect(page.locator('.workspaceState')).toHaveText('已儲存至本機');const pending=page.waitForEvent('download');await page.getByRole('button',{name:'匯出',exact:true}).click();expect(await read(await pending)).toEqual(source);}
 await page.reload();await page.getByRole('button',{name:'讀取人生存檔',exact:true}).click();const pending=page.waitForEvent('download');await page.getByRole('button',{name:'匯出',exact:true}).click();expect(await read(await pending)).toEqual(source);
});
