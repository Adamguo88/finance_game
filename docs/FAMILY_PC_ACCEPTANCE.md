# 家庭聯合PC驗收
更新：2026-12-02（Asia/Taipei）。#74／#45的本地證據；不代替發布、真人或全PC總驗收。單一模型與工作室，不恢復已取消的多版本相容／遷移。

## 能力與證據
| 驗收能力 | 本地結果 | 可重現證據 |
|---|---|---|
| 十四事件模型、生命週期、同月依賴／順序、整數分 | 通過 | family-model、family-contract、engine單元；原8組固定expected由生產adapter逐月驗證 |
| 引用、嵌套容量、原子重指定、history／revision、過期身份及失敗不寫入 | 通過 | family-entry、scenarios、event-preview單元及家庭入口E2E；no-op不新增歷史 |
| 八類成員／關係／一次收支／來源啟閉與原四卡來源整合 | 通過 | family-cards E2E逐類新增／編輯／移除；合法來源與同月關聯、錯誤／取消保護 |
| 分段計畫與明確終止、已付不退、鎖定payload與父子隔離 | 通過 | family-plan-form、timeline-layout單元及family-plans E2E；相接端點、重疊／超期拒絕、分支終止不改原人生 |
| 家庭／教育場景、當月數字、來源與回顧 | 通過 | family-core、family-plans、family-joint E2E；圖層消費Snapshot，終止回顧使用原計畫名稱 |
| 時間軸原分段、一次點與取消區間 | 通過 | packPlanSchedule消費domain有效終點，保留原始排程；縮放排版不改payload，分段按鈕只定位月份 |
| 家庭卡牌鍵盤／拖動月份須預覽確認 | 通過 | family-joint E2E：取消不改工作；確認只產生一筆歷史與revision；原四卡既有操作回歸保留 |
| 五步初始化→家庭→預覽→播放回溯→分支比較→回顧→JSON／IndexedDB還原 | 通過 | family-joint E2E在1280×800、1440×900、1920×1080各自從初始化完整執行；另有家庭月份確認測試 |
| 桌面可讀、鍵鼠／Escape／焦點及既有響應式 | 本地通過 | 三桌面無頁面水平溢出、卡牌／預覽長內容在區塊內捲動；既有390響應式、SVG備援及減少動畫測試保留 |
| 未知／無效／超限JSON及壞IndexedDB不覆蓋工作、舊DB保留 | 通過 | project單元、workspace及各家庭E2E；全部參數／history／分支往返，不裁剪歷史 |

命令與實際數量見[VALIDATION](VALIDATION.md)。測試在Linux Cloud、系統Chromium、production靜態out及正式`/finance_game/`路徑執行；未更換依賴或workflow。

## 聯合情境的固定數字
合成初始化：現金800000元、收入50000元／月、生活費30000元／月、無貸款，其他資產200000元；沒有預設家庭。明確新增成員與教育計畫：第2月建立，第3–6月（不含6月）6000元／月、第6–8月1000元／月，第3月一次成本20000元；另明確安排第3月一次收入10000元。

第1、2月各剩20000元；第3月收入60000、支出56000，現金844000元。第2月分支複製全部排程，在分支新增第4月終止計畫：第3月結果不變，第4月原人生現金858000元、分支864000元，差6000元，沒有退款。原人生／原計畫payload及過去快照不變；未來第二分段仍保留排程並明示已取消。上述數字為獨立固定斷言，不由同一生產引擎生成expected。

## 尚未完成的外部閘門
- 發布閘門已完成：[release 46837970891](https://github.com/Adamguo88/finance_game/actions/runs/46837970891) 的head_sha為`7a0e17efcd6188ccee88cd618c3ae4885d93e750`，workflow_dispatch、validate與deploy均completed/success。#74／#45可結案並接#46；同SHA不重跑發布。正式`/finance_game/`網址直接HTTP抽查遭環境代理CONNECT 403，未宣稱正式站畫面／真人通過；與Actions部署成功分列。
- Chrome／Edge／Firefox／macOS Safari實際目標環境、真人簽核、Windows／macOS硬體、上限資料互動延遲與GPU／60fps仍未測。#24／#6維持開啟，#25不提前啟動。
- 完整持續環境動畫與資金演出仍依#51；本批的圖像／快照狀態通過不等於動畫完成。已取消的舊檔遷移測試不列為缺失。
