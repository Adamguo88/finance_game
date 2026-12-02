# 退休、再就業與生活預算契約
2026-12-02。隸屬#47，依C06／C13；#46已發布。單一模型／引擎／工作室，直接main，保留產品人生分支。此文件先於實作定義規則；只有文件不能視為交付產品。

## 範圍與明確輸入
新增retirement、reemployment兩類事件，皆有既有id／month／sequence／dependsOn及以下strict payload：
- name：使用者命名，1–80字。
- stopIncomeIds：0–120筆明確停止的既有收入ID，各筆不重複；生效月起不再入帳，不改原Profile／事件期間。
- startIncomes：0–20筆新收入，沿用IncomeSchema去掉startMonth（id／name／kind／amount／endMonth）；生效月開始，endMonth不含該月，null至人生終點。新退休金／再就業薪資均明填分類與金額，可為0；無法規／預設年金或自動終止兼職。
- budgetChanges：0–120筆{expenseId,amount}，指定既有支出新月額，允許明確0；金額持續至該支出結束或下一明確預算／租金設定。不停止未選的租金、保費、持有費或家庭成本。

可只安排狀態而保持所有金流（空陣列為明確不變），不得因空陣列推測停薪。所有陣列／ID／金額必填，未知欄位拒絕；新實體ID跨所有種類不重複，總定義每類120、事件每人生100、原始每類20、history1000及完整JSON2MB限制保留。金額整數TWD分，無浮點金流或新公式。

## 狀態與期間
沒有事件時career.status=unspecified，不從年齡、正薪資或角色外觀推測退休；原employed仍表示當月有正薪資，與明示退休狀態分開。retirement將career改為retired；reemployment需有更早且當下仍有效的退休狀態，改為reemployed；之後可再次retirement。未再就業不可重複退休，同月最多一筆兩類轉換。不可同月退休再就業，沒有隱式恢復原薪資／預算。重返原雇主也新增穩定收入ID，不重開已停止來源。

月1至H=(90-age)*12可生效，月0只記期初；最後月可退休但不得建立超出H+1的收入終點。已結束收入不能再停，來源建立月不可立刻停止；budgetChanges只能指向當月有效支出。同月使用別的事件建立來源必須明確依賴；依賴圖仍檢查不存在／未來／循環／財務階段。新增收入於本事件生效，可被同月有明確依賴的調薪／其他事件指定；不可在同一事件停止自己新建收入。

## 同月順序與衝突
兩類轉換均在階段0，與既有啟閉／參數設定共用依賴／sequence排序；先完成明確停止、新收入、預算，才按原順序計息／一次流／經常收支／付款。退休本身不是一次收入或一次支出。不改既有二十事件合法輸入的數字。

stopIncomeIds與incomeEnd不能重複終止；生效當月同來源incomeChange／unemployment因目標已終止拒絕。較早失業可被明確停薪截斷，不自動恢復已結束來源。budgetChanges同一事件目標不可重複，同一支出同月兩筆預算或與rentChange重複設定拒絕，即使數字相同或有dependsOn也不覆寫。當月expenseEnd／購屋停租／售車停止持有費已結束的支出不可再設定預算。

## 引用與原子管理
getReferences逐筆列停薪收入與預算支出；reassignReferences只改選定ID，停止與預算分欄位，改為重複目標仍由完整候選拒絕。移除初始收入／支出須一次重指定全部引用；刪除建立新收入的退休事件若被引用／被後續再就業依賴則拒絕，不能自動連鎖刪除。再就業的狀態前置由全部事件排序驗證，不靠自由文字或快照猜測。

所有current/history、預覽與保存走同一validateScenario／simulate；取消、失敗、no-op不寫history／存檔，預覽過期不可確認。人生分支深拷貝全部排程，初始資料及<=forkMonth事件鎖定；新增未來再就業可用，原人生不跟改。

## 先定固定數字（全部為分）
| 例 | 明確輸入 | 生產引擎expected |
|---|---|---|
| C13保留兼職 | salary5000000、side1000000；停salary、起pension2000000；living改2500000、rent1000000 | income3000000、expenses3500000、cashFlow−500000；side保留 |
| 前後月 | cash10000000、原salary5000000+side1000000、living3000000+rent1000000；月2以上述退休 | 月1cash12000000；月2cash11500000；月3cash11000000 |
| 再就業 | 上例月4reemployment，不停pension／side，新增salary4000000，living改3000000 | income7000000、expenses4000000、cashFlow3000000、cash14000000；status reemployed |
| 明確保留薪資 | salary5000000，retirement三空陣列，無支出 | income5000000、employed=true、career.status=retired；不猜停薪 |
| 零值與終點 | 月H停salary、新pension0且end=H+1、living0，其他無收支 | income0、expenses0、cashFlow0；月H−1舊來源不改 |
| 有期退休收入 | 月2pension2000000、endMonth4，停salary、side1000000保留、支出3500000 | 月2／3 income3000000；月4income1000000、cashFlow−2500000，狀態仍retired |
| 失業截斷 | 月1salary暫停duration3、replacement1000000；月2明確停salary，無新收入 | 月1income1000000；月2至4 income0，無退休後恢復原薪 |
| 租金後續變更 | 月2預算rent1500000，月3rentChange1800000 | 月2按1500000、月3起1800000；來源各指正確事件 |

另驗錯類／缺目標、重複／跨種ID、未知欄位、非整數金額／月份、上限、同月衝突、重複退休／沒有先退休的再就業、90歲終點、0現金缺口不自動借款、preview來源／history／過期／父子鎖定／完整JSON往返。

## 垂直產品與交付順序
A（#82）：模型／狀態／引用與同一引擎金流，真正simulate adapter核對原C13 JSON expected，不改參考值；所有來源、history及原二十事件回歸。B（#83）：兩卡及退休總覽／公園職涯入口，共用來源名稱、完整期間九項財務與明示狀態前後差異、取消確認、時間軸移月預覽、來源回顧、保存。一般／SVG共用Snapshot，場景呈現明示退休／再就業，不以熟齡外觀代替狀態；持續動畫仍屬#51。C（#84）：三桌面真實表單全鏈、鍵鼠／Escape、播放回溯／分支／JSON／IndexedDB及一次批次發布核對，回填#24。A單獨計算／JSON可用不代表兩卡產品完成；全部納入能力及發布完成才結案#47，之後#48。

真人、多瀏覽器、硬體效能及正式站人工流程分列，未測不勾選；PC全功能#24／#6未完，#25不提前啟動。不存在多版本分派／升級／封存責任。

預算可明確調整既有家庭計畫分段支出；原planId與originEventId保留，實際月成本及累積已付依該計畫的實體ID彙總，不因最新金流來源改成退休事件而漏算。

## #82核心交付邊界
兩類事件、狀態轉換／來源期間、逐筆引用／原子重指定與生產金流已實作；原C13 expected由真實simulate驗證，445單元／63 E2E、typecheck及正式build通過，見[VALIDATION](VALIDATION.md)。#83兩卡／退休總覽與#84表單聯合驗收亦已完成；核心批次未單獨發布，累積完整產品一次發布1709f0c。

## #83／#84產品流程
兩卡、退休總覽／公園職涯入口、完整預覽、時間軸／來源及保存已接同一工作室。三桌面真實初始化→退休→播放回溯→再就業分支→比較→JSON／IndexedDB聯測通過，詳見[RETIREMENT_PC_ACCEPTANCE](RETIREMENT_PC_ACCEPTANCE.md)。459單元／71 E2E、typecheck及正式build通過，[release 46903196061](https://github.com/Adamguo88/finance_game/actions/runs/46903196061)對main `1709f0cdab8fe81c6a2048ca68ec872fbf539829`的validate（143538153296）及deploy（143542470137）均completed/success，#47結案接#48，真人／其他瀏覽器／硬體未測結果仍分列。
