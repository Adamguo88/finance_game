# 最新驗證紀錄
更新：2026-12-02（Asia/Taipei），Codex Cloud Linux shell。

## 本批：統一工作室家庭入口與保存（#71）
- npm test：17個檔案、306項通過，新增13項初始成員解析、引用分組／原子重指定、無設定no-op、有效期間／容量／分支鎖定與整體Project過期預覽測試。
- npm run typecheck與正式NEXT_PUBLIC_BASE_PATH=/finance_game npm run build通過；對同份out以系統/usr/bin/chromium執行Playwright，27／27通過（1.2分鐘）。保留原24流程，新增家庭入口取消／焦點還原、明確關係與無隱含金流、完整預覽、歷史／修訂、IndexedDB另存還原、計畫嵌套引用一次重指定、來源月份定位、改欄位使預覽失效、無效生命週期不覆蓋、分支鎖定。
- 1280／1440／1920桌面無頁面或對話框水平溢出；既有390響應式回歸保留。檢視家庭預覽截圖確認前後家庭與金額比較可讀，長內容在面板內捲動。git diff --check與28個相對文件連結通過。
- 工作室共用家庭／教育總覽及初始成員管理完成；八類關係／一次收支／來源卡牌、兩類計畫卡牌與家庭／教育世界區域仍待#72／#73，不宣稱家庭Epic完成。
- 針對使用者動畫回饋檢視程式：Pixi仍有短暫播放轉場，SVG備援目前靜態，未實作持續環境動畫。本批沒有變更renderer；#51需補完整演出，一般／備援／減少動畫分列驗收。本次未以headless測試冒稱使用者環境動畫正常。
- 直接main，未新建Git分支／PR、未觸發遠端CI或部署；真人、多瀏覽器與硬體效能未驗收。

## 先前：家庭模型／原子管理與生產金流（#69／#70）
- npm test：16個檔案、293項通過。既有固定財務expected保留；新增家庭生命週期／同月建立依賴／嵌套容量／引用與原子重指定、歷史與分支過去快照、JSON往返及全期間數值檢查。
- 8組固定家庭參考expected由真實simulate production adapter逐月通過；原參考runner另保留作獨立比對，expected值未改。fixture status只更新為fixed-reference-with-production-adapter，該22項參考測試已另行通過。
- npm run typecheck：通過（加入新E2E後亦已核對）。NEXT_PUBLIC_BASE_PATH=/finance_game npm run build：通過，靜態輸出成功。
- 對上述out產物啟動scripts/serve-static.mjs，使用/usr/bin/chromium及正式/finance_game/路徑執行Playwright：24／24通過（59.1秒），含原22流程及2項家庭JSON／來源／回顧／保存、分支未來取消的整合驗證。
- git diff --check、36個相對文件連結通過。依賴與workflow未變更，沿用可用node_modules，未重裝依賴；未為發布再跑遠端CI。

## 行為與限制
十四類事件在同一model／engine中驗證及運算，不新增模型版本或另一個工作室。成員終止不自動停費；原子候選必須明確處理所有引用。來源／計畫終止在生效月才改快照，未來取消不洩漏到分支點以前的期間資料。實測曾找到並修正此時間資料問題，再通過完整回歸。

依家庭契約明示放寬收入中斷duration：可超過自然或明確來源終點，只在有效月份入帳，來源結束不復活。原拒絕超期duration測試以實際裁切數值測試取代，結束月開始中斷仍拒絕。貸款公式與原合法輸入的fixed expected維持。

家庭專屬表單與互動世界／教育區域仍依#71–#74。現有工作室可讀家庭輸入與數字／來源／回顧，家庭事件參數表單尚未提供，顯示唯讀提示；不以核心保存或兩個整合測試宣稱完整家庭產品或PC總驗收。

本批直接main交付，發布仍由使用者手動觸發release.yml；未觸發部署、不宣稱正式站已更新。真人、多瀏覽器與硬體／PC效能仍未驗收。

---
# 先前重構驗證（2026-11-30）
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
