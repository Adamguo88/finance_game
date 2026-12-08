import {test,expect} from '@playwright/test';
const entry=process.env.PLAYWRIGHT_ENTRY_PATH??'/';
test.use({launchOptions:{executablePath:process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']}});
for(const fallback of [false,true])test(`原人生在分支及反覆切換比較保留同一世界 ${fallback?'SVG':'WebGL'}`,async({page})=>{
 test.setTimeout(60000);await page.setViewportSize({width:1440,height:900});
 const errors:string[]=[];page.on('pageerror',e=>errors.push(e.message));
 if(fallback)await page.addInitScript(()=>{HTMLCanvasElement.prototype.getContext=(()=>null) as typeof HTMLCanvasElement.prototype.getContext;});
 await page.goto(entry);await page.getByRole('button',{name:'探索範例人生',exact:true}).click();
 const renderer=fallback?'svg':'pixi',initial=page.locator('.studioWorld .lifeWorld');
 await expect(initial).toHaveAttribute('data-renderer',renderer,{timeout:15000});
 const world=await initial.elementHandle(),svg=await initial.locator('svg[role="img"]').first().elementHandle(),canvas=fallback?null:await initial.locator('canvas').elementHandle();
 await page.getByLabel('人生時間軸',{exact:true}).fill('1');
 const hud=page.getByRole('region',{name:'本局財務資源'}),before=await hud.innerText();await expect(hud).toContainText('$820,000.00');
 await page.getByRole('button',{name:'從第 1 月建立分支',exact:true}).click();
 const original=page.locator('.studioWorld article').filter({has:page.getByRole('heading',{name:'範例人生（示範資料）',exact:true})}).locator('.lifeWorld');
 const child=page.locator('.studioWorld article').filter({has:page.getByRole('heading',{name:'另一種可能',exact:true})}).locator('.lifeWorld');
 await expect(page.locator('.studioWorld .lifeWorld')).toHaveCount(2);
 expect(await original.evaluate((element,previous)=>element===previous,world!)).toBe(true);
 expect(await original.locator('svg[role="img"]').first().evaluate((element,previous)=>element===previous,svg!)).toBe(true);
 if(canvas)expect(await original.locator('canvas').evaluate((element,previous)=>element===previous,canvas)).toBe(true);
 await expect(child).toHaveAttribute('data-renderer',renderer,{timeout:15000});expect(await hud.innerText()).toBe(before);
 await page.locator('.studioWorld').screenshot({path:`test-results/world-continuity-${renderer}.png`});
 await page.getByLabel('目前人生',{exact:true}).selectOption({label:'範例人生（示範資料）'});
 for(let i=0;i<5;i++){
  await page.getByRole('button',{name:'體驗',exact:true}).click();await expect(page.locator('.studioWorld .lifeWorld')).toHaveCount(1);
  expect(await original.evaluate((element,previous)=>element===previous,world!)).toBe(true);
  if(canvas)expect(await original.locator('canvas').evaluate((element,previous)=>element===previous,canvas)).toBe(true);
  await page.getByRole('button',{name:'平行人生',exact:true}).click();await expect(page.locator('.studioWorld .lifeWorld')).toHaveCount(2);
  await expect(original).toHaveAttribute('data-renderer',renderer);await expect(child).toHaveAttribute('data-renderer',renderer,{timeout:15000});
 }
 expect(await hud.innerText()).toBe(before);await expect(page.getByRole('button',{name:'撤銷修改',exact:true})).toBeDisabled();expect(errors).toEqual([]);
});
