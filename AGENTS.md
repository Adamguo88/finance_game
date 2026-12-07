# Life Studio 開發規範
- 2026-12-07使用者決策優先：一次性遊戲，取消全部存檔／讀檔／JSON備份還原／多槽／加密備份；本局記憶體保留起始基線、分支與history，重整或關閉即結束。不讀取或刪除既有DB。執行順序依docs/SESSION_GAME_GOAL.md，舊保存驗收與#55取消，不恢復持久化。
- 卡牌改版依docs/PRODUCT_ALIGNMENT.md的2026-12-04章節、PC_UX.md新目標及ROADMAP的R01–R05；區分現況與待實作，不重做已交付事件群、不把文件更新當UI完成。
- 先讀 docs/PRD.md、ARCHITECTURE.md、ROADMAP.md、NEXT_PHASE.md、PC_SCOPE.md，按完整產品能力與真實驗收開發。使用者2026-11-30確認的新架構優先於歷史版本／遷移規格。
- 現行議題及後續議題、PR、commit 的標題／說明使用繁體中文；Actions 的 workflow、run、job、step 與輸入說明使用繁體中文顯示。程式識別字、命令與第三方輸出保持原樣，不改寫歷史提交或既有執行紀錄。
- 直接在main開發，不新建Git功能分支、不逐項開PR。小commit、批次交付；不強制push，不覆蓋其他人變更。產品內的人生分支保留。
- 單一模型與引擎；不要新增V1/V2/V3分派、升級精靈或相容封存。現有舊資料不轉換、不自動刪除；不支援的舊JSON明確拒絕。
- 純前端Next.js／TypeScript靜態輸出；domain不import React、Next、Zustand、Dexie、DOM或視覺模組。無後端、登入、隨機事件、AI或外部財務服務。
- 金額整數TWD分，公式／四捨五入／同月順序不可無聲改變。新事件先定義固定數值例與邊界；公式變更更新契約與必要測試，不用改expected掩蓋錯誤。
- 原始輸入為主資料，Snapshot為衍生。修改保留history／revision／初始資料修訂；失敗／no-op不新增歷史。引用修改須一次驗證完整候選。
- fork深拷貝起始資料與全部排程，保留parentId／forkMonth，初始資料及<=forkMonth事件鎖定；父子修改不傳播。
- PC全功能、UI／UX、建模與驗收先完成，再開始行動端；已有響應式保留。
- 開發中跑相關測試；批次完成跑單元、typecheck、build與相關E2E。純文件只做內容／連結／diff檢查。安裝依賴以npm ci；不無故重裝或重跑完整套件。
- 使用者2026-12-02授權：完成一批並通過必要驗證後，由代理自行判斷發布時機、觸發release.yml並核對結果，無須逐次詢問。GH_TOKEN由環境Secret提供，不印出、不入Git；同SHA已成功發布不重跑，純文件不單獨觸發完整發布。
- CI依docs/CI.md：main push不自動驗證／發布，僅手動單一workflow驗證與部署同份產物。發布時才跑遠端完整檢查，不逐項PR／main／Pages重複測試。沒有變更／失敗／未決疑慮不重跑已成功檢查。
- 優先本機Git／文件；僅必要時使用GitHub外掛。每批集中同步議題與發布證據，不逐小項讀寫、不頻繁輪詢；等待期間可繼續獨立工作或回報待查。
- 報告只列實測，本地／遠端／真人／硬體分列；不因CI通過宣告全PC完成，不重新建立或重開已結案任務。既有議題取消責任標明原因。
- 不提交node_modules、.next、out、token或個資。任務交付列變更、驗證與未完成項。

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
