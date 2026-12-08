import {test,expect,type Page} from '@playwright/test';
import {writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {captureBrowserCpu} from './capture-browser-cpu';
import {open,expenseForm,fill,apply,finances} from '../tests/e2e/helpers/recurring-ui';
type Sample={operation:string;eventToSecondAnimationFrameMs:number};
// Instrument timings only; all game state is created through the visible UI.
async function measure(page:Page,operation:string,event:string,action:()=>Promise<unknown>,check:()=>Promise<unknown>):Promise<Sample>{
 await page.evaluate(event=>{
  const w=window as unknown as {measurement?:number};delete w.measurement;
  document.addEventListener(event,()=>{const start=performance.now();requestAnimationFrame(()=>requestAnimationFrame(()=>{w.measurement=performance.now()-start;}));},{capture:true,once:true});
 },event);
 await action();await check();
 await expect.poll(()=>page.evaluate(()=>(window as unknown as {measurement?:number}).measurement)).toBeDefined();
 return {operation,eventToSecondAnimationFrameMs:await page.evaluate(()=>(window as unknown as {measurement:number}).measurement)};
}
test('真實UI長人生互動量測（獨立執行）',async({page,browser},testInfo)=>{
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 await open(page,{age:18,cash:'1000000'});
 const samples:Sample[]=[];
 for(let i=1;i<=10;i++){
  const d=await expenseForm(page);await fill(d,{name:`量測週期${i}`,amount:'1',fee:'0',first:'1',interval:'1'});await d.getByLabel('週期終點',{exact:true}).selectOption('model');
  if(i===10){
   samples.push(await measure(page,'preview-tenth-plan','click',()=>d.getByRole('button',{name:'預覽完整週期影響'}).click(),()=>expect(d.getByRole('button',{name:'確認套用週期變更'})).toBeVisible()));
   samples.push(await measure(page,'confirm-tenth-plan','click',()=>d.getByRole('button',{name:'確認套用週期變更'}).click(),()=>expect(d).not.toBeVisible()));
  }else await apply(d);
 }
 const slider=page.getByLabel('人生時間軸',{exact:true});
 for(const month of [1,100,600,200,864]){
  samples.push(await measure(page,`month-${month}`,'input',()=>slider.fill(String(month)),async()=>{await expect(slider).toHaveValue(String(month));await expect(finances(page)).toContainText(`$${(1000000-month*10).toLocaleString('en-US',{minimumFractionDigits:2})}`);}));
 }
 await expect(page.getByRole('region',{name:'人生事件'}).locator('ol>li')).toHaveCount(10);
 await slider.fill('100');
 const fork=async()=>{samples.push(await measure(page,'fork-and-compare-864-months','click',()=>page.getByRole('button',{name:'從第 100 月建立分支',exact:true}).click(),()=>expect(page.getByRole('region',{name:'平行人生比較'}).locator('.lifeWorld')).toHaveCount(2)));};
 const cpuPrefix=process.env.LIFE_BROWSER_CPU_PREFIX?`${process.env.LIFE_BROWSER_CPU_PREFIX}-${testInfo.repeatEachIndex}`:null;
 if(cpuPrefix)await captureBrowserCpu(page,cpuPrefix,fork);else await fork();
 expect(errors).toEqual([]);
 const metrics=await page.evaluate(()=>({userAgent:navigator.userAgent,hardwareConcurrency:navigator.hardwareConcurrency,domNodes:document.querySelectorAll('*').length,cycleMarkers:document.querySelectorAll('.cycleMarker').length}));
 const report={cpuProfilePrefix:cpuPrefix,profiledTimingsAreComparable:!cpuPrefix,measuredAt:new Date().toISOString(),sourceBaseSha:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),workingTreeDirty:!!execFileSync('git',['status','--porcelain'],{encoding:'utf8'}).trim(),browserVersion:browser.version(),viewport:{width:1440,height:900},fixture:{age:18,months:864,plans:10,monthlyExpenseCents:1000,creation:'visible UI only'},method:'Capture initiating DOM event to second requestAnimationFrame; approximate paint opportunity, not physical display latency, FPS, or a 100ms pass criterion. Each operation sampled once; headless cloud Chromium, no CPU throttling.',metrics,samples,errors};
 const output=process.env.LIFE_BROWSER_METRICS??`/tmp/life-studio-browser-metrics-${testInfo.repeatEachIndex}.json`;writeFileSync(output,JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify({output,samples}));
});
