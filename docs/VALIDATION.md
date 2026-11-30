# 最新驗證紀錄
更新：2026-11-30（Asia/Taipei），Codex Cloud Linux shell。此批依使用者確認整併單一模型／工作室；歷史版本與PR證據保留於Git，不再作為目前相容性承諾。

## 已執行
- npm ci（/tmp/life-studio-npm-cache）：成功，未變更依賴。
- npm test：13個檔案、200項通過。既有分項引擎固定expected、模型／引用／期間／同月邊界、預覽與整體工作身份、原子歷史／分支隔離、表單精度、格式拒絕／全期間／容量與JSON往返。包含未實作家庭事件的獨立參考算例，不把參考runner算作家庭生產引擎。
- 最終介面修正後npm run typecheck與NEXT_PUBLIC_BASE_PATH=/finance_game npm run build均通過。
- 瀏覽器：對正式basePath的同一份out，以scripts/serve-static.mjs及系統/usr/bin/chromium執行Playwright。最終22／22通過（54.9秒）：四卡與初始引用重指定／取消／歷史／保存、五步多項目與獨立貸款、三模式月份／播放終點／回溯、舊檔／壞檔／壞DB保護、世界入口與焦點／回顧、時間軸鍵盤與拖曳、缺口分支、角色／偏好、SVG fallback、模態鍵盤圈限；1280／1440／1920桌面與390既有響應式回歸。
- 人工檢視1440×900工作室截圖：世界、財務與播放可讀，側欄輸入寬度修正；自動桌面矩陣見E2E。

- git diff --check、35個相對文件連結與手動workflow YAML檢查通過。

## 回歸範圍調整
多版本、顯式遷移、混合樹與來源封存依使用者要求取消；相應程式與測試移除。原分項引擎的運算主體只更名，公式／四捨五入／階段不變。適用的分項數值、事件／初始資料、預覽與分支測試保留並接統一核心；原遊戲流程另以統一資料重驗，不沿用舊版通過數量。

新資料庫life-studio-current。E2E驗證舊life-studio中合成哨兵資料不被修改、舊JSON拒絕、壞JSON／壞IndexedDB不替換工作，以及新格式分開保存／重整讀取。

## Git與發布
已清理6個本機及7個遠端舊分支，只保留main；兩個未合併遠端提交先保留於archive/2026-11-30/Adamguo88-patch-1及archive/2026-11-30/chore-optimize-ci-triggers標籤。沒有改寫main歷史。

只有手動release.yml會執行完整遠端驗證／部署，main push不額外跑CI。程式提交3fc7b59與紀錄提交4e30ce4已成功推送main；使用者已關閉強制PR及validate要求，先前GH006阻擋解除。此次僅交付提交與同步紀錄，沿用上述實測結果，沒有重跑程式測試或自動觸發部署。GitHub #45／#69–#74／#24同步交付狀態，後續功能與PC總驗收保持開啟。

CLI workflow API先前回Forbidden；尚未手動觸發release.yml，不能以推送成功宣稱正式站已更新。

## 未驗收
家庭等後續PC功能、完整圖像故事書／危機策略／多槽／報表、真人及Windows／macOS／Firefox／Safari、實機效能尚未完成。本批非全PC總驗收，不結案#24或#45。
