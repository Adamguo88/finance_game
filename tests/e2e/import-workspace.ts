import type {Page} from '@playwright/test';
/** Existing round-trip tests explicitly accept replacement; dedicated guard tests cancel it. */
export async function acceptImportedWorkspace(page:Page){
 await page.waitForFunction(()=>!document.querySelector('[aria-busy="true"]'));
 const guard=page.getByRole('dialog',{name:'替換未儲存工作',exact:true});
 if(await guard.isVisible())await guard.getByRole('button',{name:'確認替換目前工作',exact:true}).click();
}
