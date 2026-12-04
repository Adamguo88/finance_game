import {test,expect,type Page} from '@playwright/test';
import {recurringProject} from '../fixtures/recurring';
import {itemizedFixture} from '../fixtures/itemized';
import {familyPlan} from '../fixtures/family';
import {policy} from '../fixtures/insurance';
const entry=process.env.PLAYWRIGHT_ENTRY_PATH??'/';
async function open(page:Page,p:unknown){await page.goto(entry);await page.getByLabel(/^(首頁)?匯入人生存檔$/).setInputFiles({name:'tracks.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(p))});}
async function backup(page:Page){const pending=page.waitForEvent('download');await page.getByRole('button',{name:'匯出',exact:true}).click();const stream=await(await pending).createReadStream();if(!stream)throw Error('download');const chunks=[];for await(const c of stream)chunks.push(c);return JSON.parse(Buffer.concat(chunks).toString());}
for(const width of [1280,1440,1920])test(`週期可視標記、取消原序與50筆分頁、鍵盤定位及還原 ${width}`,async({page})=>{
 await page.setViewportSize({width,height:width===1280?800:width===1440?900:1080});
 const p=recurringProject(),s=p.scenarios[0];s.profile.age=18;s.profile.cash=100000000;s.events[0]={...s.events[0],schedule:{firstMonth:1,intervalMonths:1,endMonth:null}} as typeof s.events[0];s.events.push({id:'stop',type:'recurringEnd',month:53,sequence:0,dependsOn:[],planId:'travel-plan'});
 await open(page,p);
 await page.getByLabel('時間軸縮放',{exact:true}).selectOption('life');
 const summary=page.getByRole('button',{name:'查看週期明細：明確旅遊預算',exact:true});await expect(summary).toContainText('原定864次／有效52次／取消812次');
 expect(await page.locator('.cycleMarker').count()).toBeLessThan(60);
 const overlap=await page.locator('.cycleMarker').evaluateAll(nodes=>{const boxes=nodes.map(n=>n.getBoundingClientRect());return boxes.some((a,i)=>boxes.slice(i+1).some(b=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom));});expect(overlap).toBe(false);
 await summary.focus();await page.keyboard.press('Enter');const detail=page.getByRole('region',{name:'週期明細：明確旅遊預算',exact:true});
 await expect(detail.getByRole('heading')).toBeFocused();await expect(detail.getByRole('row')).toHaveCount(51);
 await detail.getByRole('button',{name:'週期後50筆',exact:true}).click();await expect(detail.getByRole('status')).toContainText('第2／18頁');await detail.screenshot({path:`test-results/recurring-tracks-${width}.png`});
 await expect(detail.getByRole('row').filter({has:page.getByRole('rowheader',{name:'53',exact:true})})).toContainText('已取消');
 await detail.getByRole('button',{name:'查看第53月快照',exact:true}).click();await expect(page.getByLabel('人生時間軸',{exact:true})).toHaveValue('53');
 await detail.getByRole('button',{name:'定位原卡：明確旅遊預算',exact:true}).click();await expect(page.locator('[data-event-id="cycle-event"]')).toBeFocused();await expect(page.getByLabel('人生時間軸',{exact:true})).toHaveValue('1');
 await detail.getByRole('button',{name:'關閉週期明細',exact:true}).click();await expect(summary).toBeFocused();
 await page.getByLabel('時間軸縮放',{exact:true}).selectOption('month');
 const scroll=page.getByLabel('事件軌道捲動區',{exact:true});await scroll.evaluate(el=>{el.scrollLeft=600*48;});
 await expect.poll(()=>page.locator('.cycleMarker').first().getAttribute('aria-label')).toContain('第600');
 expect(await page.locator('.cycleMarker').count()).toBeLessThan(45);
 expect(await backup(page)).toEqual(p);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await page.getByRole('button',{name:'儲存',exact:true}).click();await expect(page.locator('.workspaceState')).toHaveText('已儲存至本機');await page.reload();await page.getByRole('button',{name:'讀取人生存檔',exact:true}).click();await expect(page.getByRole('button',{name:'查看週期明細：明確旅遊預算',exact:true})).toBeAttached();expect(await backup(page)).toEqual(p);
});
test('家庭分段、保障與貸款原始長約共存，來源定位不修改排程',async({page})=>{
 const p=itemizedFixture(),s=p.scenarios[0];s.profile.members=[{id:'child',name:'成員',relation:'child',startMonth:0,endMonth:null}];const pol=policy();pol.endMonth=10;
 s.events=[familyPlan(),pol,{id:'end-policy',type:'policyEnd',month:5,sequence:0,dependsOn:[],policyId:'policy'},{id:'payoff',type:'loanPayoff',liabilityId:'loan-b',month:4,sequence:0,dependsOn:[],fee:0}];
 await open(page,p);await expect(page.getByRole('button',{name:/明確保障 · 原定第1–10月/})).toContainText('有效至第5月前');await expect(page.getByRole('button',{name:/貸款乙 · 原定第2–13月/})).toContainText('有效至第4月前');await expect(page.getByRole('button',{name:/計畫分段：第一階段/})).toHaveCount(1);
 await page.getByRole('button',{name:/明確保障 · 原定第1–10月/}).click();await expect(page.locator('[data-event-id="policy-event"]')).toBeFocused();await expect(page.getByLabel('人生時間軸',{exact:true})).toHaveValue('1');expect(await backup(page)).toEqual(p);
});
for(const {muted,reduced,fallback} of [{muted:false,reduced:true,fallback:false},{muted:true,reduced:false,fallback:false},{muted:false,reduced:false,fallback:true}])test(`到達停鐘與週期再次到期的聲音去重，靜音=${muted}，reduce=${reduced}，SVG=${fallback}`,async({page})=>{
 await page.addInitScript(({muted,reduced,fallback})=>{
  localStorage.setItem('life-studio-presentation',JSON.stringify({muted,volume:.2,reduced}));
  if(fallback){const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(this:HTMLCanvasElement,...args:Parameters<typeof get>){return String(args[0]).includes('webgl')?null:get.apply(this,args);} as typeof get;}
  const original=OscillatorNode.prototype.start;
  Object.assign(window,{chimeStarts:0});
  OscillatorNode.prototype.start=function(...args:Parameters<typeof original>){(window as unknown as {chimeStarts:number}).chimeStarts++;return original.apply(this,args);};
 },{muted,reduced,fallback});
 const p=recurringProject();await open(page,p);await page.getByLabel('播放速度',{exact:true}).selectOption('4');
 await page.getByRole('button',{name:'播放人生',exact:true}).click();let d=page.getByRole('dialog',{name:'當月事件回看'});await expect(d).toContainText('首次尚未到期');
 await expect.poll(()=>page.evaluate(()=>(window as unknown as {chimeStarts:number}).chimeStarts)).toBe(muted?0:2);
 await d.getByRole('button',{name:'查看當月生活與資金',exact:true}).click();await d.getByRole('button',{name:'繼續播放人生',exact:true}).click();
 await expect(d).toContainText('第 1 次到期');await expect.poll(()=>page.evaluate(()=>(window as unknown as {chimeStarts:number}).chimeStarts)).toBe(muted?0:4);
 await page.keyboard.press('Escape');await page.getByRole('button',{name:'回看本月事件',exact:true}).click();await d.getByRole('button',{name:'查看當月生活與資金',exact:true}).click();await expect(page.getByRole('region',{name:'本卡牌直接來源金流'})).toContainText('-$100.00');await page.keyboard.press('Escape');
 await page.getByRole('button',{name:'播放人生',exact:true}).click();await expect(d).toContainText('第 2 次到期');await expect.poll(()=>page.evaluate(()=>(window as unknown as {chimeStarts:number}).chimeStarts)).toBe(muted?0:6);
 await page.keyboard.press('Escape');expect(await backup(page)).toEqual(p);
});
