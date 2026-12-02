# 退休與再就業 PC 聯合驗收
2026-12-02，#47／#82–#84。直接main、單一模型／引擎／工作室，保留人生分支。

| 能力 | 實測證據 |
|---|---|
| 兩卡 | 真實表單逐筆停薪、新收入（分類／月額／終點）及預算；新增／無修改編輯／移除，空陣列不推測，明確0有效 |
| 預覽與錯誤 | 完整期間九項財務、逐來源月額／有效狀態、明示職涯狀態及全期現金／淨值；欄位變更取消舊session、錯誤／取消不寫history／存檔 |
| 原子與身份 | 停薪及預算引用可一次重指定；新收入ID及多選順序保留，刪除前一列不重置後列的值／ID；刪除退休若留下再就業或來源引用則拒絕 |
| 世界及來源 | 上方、公園、工作區進同一退休總覽；明示退休與再就業、真實當月收支、各收入／預算來源定位；不按年齡或薪資推測退休 |
| 時間軸及分支 | 兩卡有獨立軌道，鍵盤移月須預覽／確認，取消保留工作；退休過去鎖定，未來再就業分支深拷貝且不影響原人生 |
| 保存及回顧 | 真實事件名稱／來源回顧、完整history，JSON往返及IndexedDB重整還原；非法current／history不覆蓋已存資料 |
| 桌面與鍵鼠 | Chromium 1280×800／1440×900／1920×1080各自從精靈完成全部聯合流程；總覽無頁面橫向溢位，modal／Escape／焦點還原；無pageerror |

## 獨立固定數字（元）
初始現金100,000；薪資50,000、兼職10,000、生活30,000、租金10,000。第1月現金120,000。第2月明確停薪，新增退休收入20,000及生活預算25,000，兼職保留：income30,000、expenses35,000、cashFlow−5,000，現金115,000；第3月110,000。

在第2月分支；分支第4月明確新增再就業薪資40,000、生活預算30,000，兼職及退休收入保留：income70,000、expenses40,000、cashFlow30,000，現金140,000；原人生第4月105,000，差35,000。原人生1事件／1歷史不變，分支2事件／1歷史，退休事件鎖定。三桌面各自以真實兩卡完成，沒有用JSON捷徑建立事件。

## 本地與發布
本地459單元（24檔）、typecheck及NEXT_PUBLIC_BASE_PATH=/finance_game正式build通過；新增14表單測試、5介面E2E及3三桌面聯合E2E。原C13 expected由#82的真正simulate adapter驗證，原始expected及既有財務／家庭／交通數字保留。完整71／71 Chromium E2E通過（4.3分鐘），使用同份正式out。命令：PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium PLAYWRIGHT_BASE_URL=http://127.0.0.1:3121 PLAYWRIGHT_ENTRY_PATH=/finance_game/ npx playwright test --max-failures=1。

本批完整產品僅觸發一次release.yml；[release 46903196061](https://github.com/Adamguo88/finance_game/actions/runs/46903196061)對main `1709f0cdab8fe81c6a2048ca68ec872fbf539829`的validate（143538153296）及deploy（143542470137）均completed/success，#47／#82–#84已交付，詳見[VALIDATION](VALIDATION.md)。正式Pages直接HTTP抽查仍遭代理CONNECT 403，未取得頁面內容。真人、其他瀏覽器／作業系統、硬體效能及正式站人工流程未測；#24／#6保持開啟，#51持續演出與其他PC功能待續，#25不提前開始。
