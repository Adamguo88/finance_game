import {test,expect,type Locator} from '@playwright/test';
const entry=process.env.PLAYWRIGHT_ENTRY_PATH??'/';
async function separate(a:Locator,b:Locator){
 const first=await a.boundingBox(),second=await b.boundingBox();expect(first).not.toBeNull();expect(second).not.toBeNull();
 expect(first!.x+first!.width<=second!.x||second!.x+second!.width<=first!.x||first!.y+first!.height<=second!.y||second!.y+second!.height<=first!.y).toBe(true);
}
for(const width of [1280,1440,1920,390])test(`操作回饋不遮住財務與比較內容 ${width}`,async({page})=>{
 await page.setViewportSize({width,height:width===1280?800:width===1440?900:width===390?844:1080});
 await page.goto(entry);await page.getByRole('button',{name:'探索範例人生',exact:true}).click();
 const notice=page.getByRole('status',{name:'操作回饋'}),hud=page.getByRole('region',{name:'本局財務資源'});
 await expect(notice).toContainText('本局已開始');await separate(notice,hud);
 const hand=page.getByRole('region',{name:'人生策略牌桌'});await hand.getByRole('searchbox',{name:'搜尋牌卡'}).fill('加薪');
 await hand.getByRole('button',{name:'選牌：調整正常月薪',exact:true}).click();await hand.getByRole('button',{name:'設定這張牌',exact:true}).click();
 const d=page.getByRole('dialog',{name:'設定分項事件'});await d.getByLabel('收入來源',{exact:true}).selectOption({index:1});await d.getByLabel('此來源新的正常月收入（元）',{exact:true}).fill('60000');
 const expand=d.getByRole('button',{name:'展開設定與明細',exact:true});const compact=await d.boundingBox();await expand.click();await expect(d.getByRole('button',{name:'收合設定',exact:true})).toHaveAttribute('aria-expanded','true');if(width>=1280)expect((await d.boundingBox())!.width).toBeGreaterThan(compact!.width);await d.getByRole('button',{name:'收合設定',exact:true}).click();await expect(expand).toHaveAttribute('aria-expanded','false');
 await d.getByRole('button',{name:'預覽完整期間影響'}).click();await d.getByRole('button',{name:'確認套用事件變更'}).click();
 await expect(notice).toContainText('選擇已套用');await separate(notice,hud);await page.getByLabel('人生時間軸',{exact:true}).fill('1');
 await expect(hud).toContainText('本月收入 $60,000.00');
 await page.getByRole('button',{name:'從第 1 月建立分支',exact:true}).click();await expect(notice).toContainText('本局分支已建立');
 const comparison=page.getByRole('region',{name:'平行人生比較'});await expect(comparison.locator('.lifeWorld')).toHaveCount(2);
 await separate(notice,comparison);await separate(notice,hud);await separate(notice,page.getByRole('complementary',{name:'目前人生財務'}));
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 if(width>=1280){await notice.scrollIntoViewIfNeeded();await expect(notice).toBeInViewport();}
 await comparison.screenshot({path:`test-results/notice-comparison-${width}.png`});
 await page.getByRole('button',{name:'首頁',exact:true}).click();await page.getByRole('button',{name:'返回目前人生',exact:true}).click();await expect(notice).toContainText('本局分支已建立');
});
