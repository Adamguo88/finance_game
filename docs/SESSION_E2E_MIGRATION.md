# 一次性遊戲的端對端驗收遷移

依使用者2026-12-07決定，存檔、讀檔、檔案備份還原、舊DB與加密／損壞備份處理的產品責任取消。不得為舊測試補回入口，也不得以隱藏狀態注入代替操作。內部strict事件、財務公式與引用／歷史驗證責任繼續由domain測試保留；有效UI責任仍須遷移。

## 可執行的新版範圍

`session-*.spec.ts` 驗一次性邊界、策略牌桌、本局基線、分支、目標與長期比較、多屋及自訂卡牌。五組 `*-joint.spec.ts` 改為真實五步建立人生，不從檔案建立測資、不下載檔案觀察狀態。財務值直接讀HUD、明細、專屬總覽與比較；取消及撤銷由可見狀態驗證。

| 聯合流程 | 保留的主要責任 | 取消的責任／替代 |
| --- | --- | --- |
| career-joint | 退休保留兼職、再就業、預覽取消、播放回溯、已走事件鎖定、分支隔離、來源與回憶錄 | JSON／DB往返改驗重整無本局可返回 |
| family-joint | 初始成員、分段教育費／註冊費、贈與、鍵盤移月取消與確認、撤銷、事件回看、終止分段、分支隔離 | JSON／DB往返改驗重整結束 |
| insurance-joint | 保費、損失核定與限額、待收分期、結束保障仍可給付、來源定位、分支隔離 | JSON／DB往返改驗重整結束 |
| transport-joint | 購車／借款／部分提前還本／出售結清／再融資／全部清償、逐筆來源、分支隔離 | JSON／DB往返改驗重整結束；引用從可見選項選擇 |
| investment-joint | 投入與贖回、報酬／成長／通膨／利率明示假設、終止與替代、非現金重估、歷史筆數、來源與分支隔離 | JSON／DB往返改驗重整結束 |

## 仍待遷移

以下仍在完整Playwright testDir內，沒有略過或由CI排除；它們依賴已取消的檔案／保存產品流程，因此全套發布閘門尚未通過。

- 專屬卡牌逐型新增／修改／刪除／無效輸入：career-cards、family-cards、insurance-cards、investment-cards、transport-cards、recurring-cards。
- 既有fixture重播與來源／回溯：family-core、insurance-core、investment-core、transport-core、retirement-core、recurring-core。
- 建局／起始資料／草稿／鍵盤與世界入口：profile、family-entry、ux91、workspace。
- 共用事件操作、教育與週期排程／時間軸、到月演出、缺口：events、family-plans、recurring-tracks、new-card-drop、event-arrival、gap-decision。

遷移不能只刪除檔案或放寬數值。下一批先處理逐型表單與排程，再整理共用操作；純保存測試應明記取消原因後移除，仍有效的互動則補真實UI替代。完整長人生、跨瀏覽器、真人理解與硬體效能另列驗收，以上自動測試不替代它們。
