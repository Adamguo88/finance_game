# 原子修改與人生分支
`scenarios.ts`接完整Project及`{scenarioId,revision}`；forkScenario／changeState／changeEvents／changeProfile校驗來源與候選全部current/history及全期間數字。回傳獨立Project，不改來源或DB。

有效變更revision+1、保存完整前一版；初始資料／造型變更另增profile.version。失敗、相同參數與事件陣列置換不增歷史。1000筆歷史或2MB不足就拒絕，不刪紀錄。引用重新指定一次驗證最終候選，沒有中間狀態。

fork深拷貝初始資料、外觀與全部排程，設定parentId、forkMonth、revision=1、history=[]；分支不能早於來源已鎖定的forkMonth，90歲終點不可分支。子方案初始資料固定，<=forkMonth全部事件payload與集合鎖定。父子後續修改互不影響。

預覽確認還需核對完整Project簽章，單一scenario counter不能當跨工作身份。[ARCHITECTURE](ARCHITECTURE.md)與[VALIDATION](VALIDATION.md)提供介面及證據。
