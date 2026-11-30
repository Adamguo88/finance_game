# V4家庭模型與引用驗證（#69第一切片）

本頁記錄獨立domain候選，契約為[FAMILY_EDUCATION_CONTRACT](FAMILY_EDUCATION_CONTRACT.md)。本切片不提供V4財務運算或原子修改manager；staged codec／封存／升級候選由[第二切片](SCHEMA6_ARCHIVE.md)接續；#69須完成其餘責任才結案，#70引擎與#71產品入口不提前啟動。

## 模組與資料邊界

`src/domain/model-v4.ts` 定義ProfileV4.members、十類新事件與原四類事件的strict schemas、ScenarioV4及完整history。共用V3既有欄位schema，但不擴張V3 union或改變V3 validator；新增engineVersion為4.0.0。`validateScenarioV4`回傳獨立解析值，原始物件不改寫。所有分項、成員、計畫、分段及一次flow ID共用唯一空間，event ID另有空間，opaque ID以Map／Set處理，不按名稱／物件原型猜關聯。

模型先收集所有定義及建立來源，再檢查依賴圖與同月階段；新建同月目標須有直接或傳遞建立依賴。尚未建立、已終止、錯類目標、循環／未來／較晚階段依賴、重複同月sequence、重複設定及終止均拒絕。

定義保留原始期間；明確end事件與計畫終止只衍生有效終點。成員終止不自動取消費用，仍有效的分段／一次成本／綁定收入支出必須完全落在成員期間。計畫可明確停止尚未開始的費用，原始分段仍須合法且不重疊，不能用取消隱藏原始無效資料。初始金額合計、每類20筆／巢狀定義120筆、事件100筆及history1000筆均驗證；完整容器2MB與財務運算中間／未來溢出分別留給schema6 codec及#70，不能把本函式當完整匯入／數值驗收。

V4依契約允許收入中斷原duration超過明確來源終點，只在有效來源月份覆蓋，不復活來源；這是V4明示的可接受輸入。既有V3仍按原規則拒絕超過來源期的中斷，本切片沒有放寬舊validator或重算舊結果。V4實際逐月數值由#70另驗證。

## 引用清單

`getV4References(profile,events)` 是純讀取工具，也可列舉刪除後尚未處理的候選引用。每筆保存 `{ownerEventId,ownerId,targetId,targetKind,reason}`；初始擔保負債的ownerEventId為null。targetKind區分event與財務／家庭實體，避免event ID與entity ID相同時錯判。

清單包括依賴事件、收入／支出目標、購屋停租／擔保資產、成員綁定、計畫及每段／每筆一次成本的成員引用、計畫終止目標。列出引用不會替使用者重新指定、移除或提交；後續#69原子manager須一次驗證完整候選及鎖定條件。

## 驗證與未交付

單元測試驗證十四類payload、當月建立的直接／傳遞依賴、獨立來源／負債、相接端點、終止月、取消尚未開始的計畫、成員與費用同步終止、未來成員、原型樣式ID、history各自資料、錯誤參數／容量／分支資訊、引用列舉及schema5／6產品邊界拒絕。模型驗證本身不是財務公式測試，不使用參考runner假裝生產引擎。

schema6混合容器／archiveSequence與前綴／baseline驗證、完整樹升級候選及容器round trip見[第二切片](SCHEMA6_ARCHIVE.md)；原子修改／分支管理與確認協定仍由#69後續交付。家族關係／成本的產品表單、世界、回顧、時間軸及真實備份／保存仍依#71–#74。已通過數量、最新head CI及main CI／Pages證據以VALIDATION與PR為準，不代替真人或PC總驗收。
