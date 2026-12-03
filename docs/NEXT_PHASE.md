# 實際執行佇列
更新：2026-12-02（Asia/Taipei）。直接main、單一核心與工作室、保留產品平行人生；舊版相容／遷移不恢復。

## 已交付底座
單一核心重構由3fc7b59／e229614交付。家庭#69資料／生命週期／引用與原子管理、#70同一引擎金流已完成本批核心實作與本地驗證；8組固定參考expected另以生產adapter驗證，未以參考runner代替。交付證據見[VALIDATION](VALIDATION.md)。

## 家庭共用入口：#71
同一工作室提供家庭／教育總覽、初始成員管理、明確引用重指定與完整期間家庭／金額比較；取消不改工作、確認只更新未儲存狀態，JSON／IndexedDB保存完整歷史與分支。事件卡牌與世界不因此視為完成。

## 家庭卡牌與場景：#72
八類關係／一次收支／來源啟閉表單已接共用完整工作身份預覽，含新增／編輯／移除、家庭分類入口與場景熱點、當月有效成員圖像、家庭時間軸及來源名稱回顧。事件來源也能被原四卡指定；數字只由同一引擎計算，不自動結束綁定成本。

## 分段計畫與終止：#73
同一工作室可新增／編輯／移除扶養教育計畫與獨立終止事件，明示成員、用途、每段月額／有效期間及一次成本。教育區域依Snapshot呈現有效計畫與實際當月成本；預覽、時間軸、回顧、分支與保存共用既有流程，不套用預設學制／補助。

## 家庭聯合驗收與發布已交付
#74本地334單元／44 E2E、typecheck與正式build已通過；main `7a0e17e` 的[release 46837970891](https://github.com/Adamguo88/finance_game/actions/runs/46837970891)由workflow_dispatch執行，validate與deploy均completed/success，家庭#45／#69–#74發布前置解除。正式網址直接HTTP抽查遭環境代理CONNECT 403，未宣稱真人或目標瀏覽器正式站驗收。#24／#6仍開啟。

## 已交付：#46交通、資產處分與對應負債
契約見[TRANSPORT_DEBT_CONTRACT](TRANSPORT_DEBT_CONTRACT.md)，固定C01車輛／C09–C12，不改原十四事件合法輸入的數字。#78模型／生命週期／引用與#79同一引擎六類金流已交付，實際餘額完整結清集合、首付／利息、兩種部分還款模式及再融資由真實simulate處理；原暫時拒絕handler保護由已驗證金流取代。新事件可經JSON完整驗證／重播／保存，來源及回顧不再顯示未啟用提示。

#80六卡、車庫／逐貸月付及剩餘期數、完整預覽、時間軸與保存已完成；#81三桌面聯合流程與完整405單元／61 E2E、typecheck及正式build通過。證據見[TRANSPORT_PC_ACCEPTANCE](TRANSPORT_PC_ACCEPTANCE.md)。本批[release 46896028657](https://github.com/Adamguo88/finance_game/actions/runs/46896028657)對main `25c7573c78ca53c761f417b5e5046093658d1d17`的validate（143512542349）及deploy（143517025865）均completed/success，#46／#80／#81已交付。

## 已交付：#47退休、退休收入與生活預算
契約見[RETIREMENT_CONTRACT](RETIREMENT_CONTRACT.md)，C06／C13明定retirement／reemployment、停止收入ID、新收入、逐項預算、期間／同月衝突與固定數字。去重建立#82模型／引用與同一引擎金流 → #83兩卡／退休總覽／預覽／場景 → #84聯合PC驗收與一次發布。#82已接真實simulate及原C13 expected，445單元、typecheck及正式build通過，完整63／63 Chromium E2E通過（3.7分鐘），#82完成；#83兩卡、退休總覽及完整預覽已接同一工作室，五項介面E2E及三桌面#84初始化／分支／保存聯合流程通過，459單元／完整71 E2E、typecheck及正式build通過，本批[release 46903196061](https://github.com/Adamguo88/finance_game/actions/runs/46903196061)對main `1709f0cdab8fe81c6a2048ca68ec872fbf539829`的validate（143538153296）及deploy（143542470137）均completed/success，#47／#82–#84已交付；不按65歲或外觀自動退休，不預設退休金。

## 已交付：#48醫療、意外與保險
契約見[MEDICAL_INSURANCE_CONTRACT](MEDICAL_INSURANCE_CONTRACT.md)，C14–C16明定四事件、保障／保費起訖、明確損失、核定與額度保留、分期／延後給付及其順序／引用。去重建立#85核心模型／引用與生產金流 → #86四卡／醫療保障總覽／預覽／場景 → #87三桌面聯合驗收與一次發布。#85已接同一simulate並核對原兩組expected，507單元、typecheck及正式build通過，完整74／74 Chromium E2E通過（4.7分鐘），#85完成；#86四卡／醫療保障總覽／完整預覽已完成，三桌面#87真實初始化／保障／損失／分期給付分支／保存聯測通過，526單元／85 E2E、typecheck與正式build通過，本批[release 46911558606](https://github.com/Adamguo88/finance_game/actions/runs/46911558606)對main `55663502e7917fe85e4ac0cb901085f7f0bed3c2`的validate（143568108408）及deploy（143570909107）均completed/success，#48／#85–#87已交付。不隨機生成事故，不推測未填保單條件；未給付核定額不當可動用現金或新增資產。

## 目前：#49投資與環境假設
契約已先定於[INVESTMENT_ENVIRONMENT_CONTRACT](INVESTMENT_ENVIRONMENT_CONTRACT.md)，含八類事件（含未來終止假設）、ppm範圍、來源引用及分支鎖定；下一批接同一核心與原八組生產adapter。依C17–C21定投入／贖回、期初持有值報酬、指定支出通膨、可變利率及資產重估的精確數值／期間／順序／引用契約，再去重拆核心、卡牌／場景與聯合驗收。原八組JSON expected保留並以真正simulate adapter核對；不將投入／贖回或重估當收入，不自動改固定利率或未選支出，無即時行情／隨機市場。真人、跨瀏覽器及硬體不列為已測。

動畫驗收保留在PC範圍：目前Pixi有短暫播放轉場，SVG備援為靜態，尚無持續環境動畫。#72／#73交付對應家庭／教育場景，#51整合持續世界與完整事件／資金演出；明確驗證一般／備援畫面及減少動畫設定，不把靜態場景視為完整演出。

家庭#45及交通#46已交付發布，退休#47亦已交付發布，醫療保障#48亦已交付發布，目前推進#49及[ROADMAP](ROADMAP.md)後續。#24全PC及#6真人閘門保持開啟，#25行動端仍在PC驗收後。

## 交付節奏
本機按變更驗證，完成一批才集中同步議題與main；不建立功能Git分支、不逐項PR。發布由release.yml手動觸發並驗證／部署同份產物，main push不自動跑CI；不為無變更重跑完整測試。使用者2026-12-02已授權代理完成一批後自行判斷發布，無須逐次詢問；純文件契約不單獨觸發完整CI／部署，同SHA已成功發布不重跑。
