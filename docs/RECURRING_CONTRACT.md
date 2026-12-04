# 真正週期事件契約（#92，第一批）

## 範圍與階段

最小產品為recurringExpense（週期支出）、recurringInvestment（定期投資投入）及recurringEnd（明確終止）。不藉重複單次卡／每月expense或時間軸裝飾宣告週期完成。不新增另一模型、版本分派、後端或隨機值。三類strict事件、引用及simulate已接入本機生產核心並通過C01–C08 adapter；三張真實表單、週期軌道及完整聯合操作仍待續，不代表產品完成。

原始參數及固定算例見[週期參考](fixtures/recurring-reference.json)。日期排程 helper 是同一核心將使用的純工具；財務expected已由recurring-core生產adapter逐項驗證，原expected沒有修改；狀態標記只改為核心已驗證／UI待續。原35類事件的金額、順序及既定expected保持不變。

## 原始輸入

共用原事件envelope：id、month（建立／生效月）、sequence及dependsOn。新增參數如下，不提供市場或人生預設值：

| 卡牌 | 必填原始參數 |
|---|---|
| recurringExpense | planId、flowId、name、amount（每次支出正整數分）、fee（每次費用非負整數分）、memberId（明選成員或null）、schedule |
| recurringInvestment | planId、name、assetId（明選investment資產）、amount（每次投入正整數分）、fee（每次費用非負整數分）、schedule |
| recurringEnd | planId，沿用envelope.month作終止月 |

schedule = {firstMonth, intervalMonths, endMonth}。建立月<=首次月<=H；間隔為1–120整月；endMonth為null或firstMonth<endMonth<=H+1，終點排除。null只表示目前人生期間內持續，不是無限次或補出90歲之後的交易。全部金額沿用安全整數TWD分，比例仍用現有ppm與BigInt四捨五入。

建立月本身不額外扣「開辦費」；若當月等於首次月，僅執行首次一次。手續費明確是每次費用；另一次開辦費由使用者新增單次卡，不推測。

## 到期、終止與身份

原定月份為firstMonth+k*intervalMonths，k>=0；需小於原終點及H+1。每次序號從1開始，不因取消或顯示範圍重新編號。有效終點=min(原終點、recurringEnd月份、H+1)。終止月不執行，已付不退款，不補扣／補投。

recurringEnd須在原卡建立月之後，不晚於H，且早於原終點；每份計畫最多一張明確終止卡，改期仍走原子候選。可以在首次月之前終止，使全部未來次數取消；保留原始firstMonth、interval及endMonth，不裁剪原參數。沒有單次跳過／金額覆寫的隱藏規則；未來改策略以明確終止舊計畫及建立新計畫同一候選處理。

每次實際來源由scenarioId、原eventId、Snapshot.month及flows原序索引識別，planId／flowId／assetId保留穩定身份。週期支出本金及費用分別記expense、fee；投資本金及費用分別記investmentTransfer、fee。來源均明確sourceKind=event及sourceId=原卡id，不為每次執行生成新UUID或事件。

## 單一引擎的同月階段

1. 階段0：建立計畫、明確終止及既有狀態／來源／環境假設。建立依賴仍需滿足原同月phase規則；dependsOn不代表對未來每次執行建立新的事件依賴。
2. 既有月初投資報酬與資產成長先處理，再進行階段2投入；新投入不提前享有本月月初報酬，沿用既有investmentTransfer語意。
3. 階段1原貸款利息不變。階段2同一pending佇列加入到期操作：週期投資屬category3（與既有投資／購買同群），週期支出屬category4；一次收入／新增借款0、出售1、全清／再融資2的既有順序不變；理賠給付仍沿既有category4，不因金流為正就重排到0。
4. 同群沿用(origin.sequence、origin.month、index、origin.id)排序；週期index為原次序的0基索引，直接單次仍為-1，家庭一次成本仍保留原陣列索引。未改舊型別排序或用名稱決定優先。
5. 階段3經常收支、階段4常規還款／部分還本不變。計畫不得另建立月度expense來源再重複扣一次。

計畫建立與終止屬狀態階段；依賴控制建立／引用的合法性。未來到期金流按上述原始序號與同月佇列排序，不把已執行的phase0依賴誤當可插入未來中間餘額的指令。共享投資資產的投入／單次贖回若順序導致贖回超額，完整候選拒絕，不自動重排。

需抽出既有投資轉換的純共用處理，單次與週期投入共用本金及費用邏輯；不複製公式或做另一個simulate。現金不足仍執行明設到期並保留負現金，不跳過、不自動借款；投資本金不算收入，非現金報酬不當現金。

## 期間、引用及原子操作

planId新增cycle定義，仍與財務／家庭ID共享唯一命名空間；週期支出flowId為單一flow定義，投資引用既有investment資產，不因週期隱式建立資產。各類含巢狀定義沿用120筆上限，計畫與終止各算一張事件。

成員／投資資產須在計畫建立時已存在且有效；同月建立須有原有直接／間接建立依賴，不引用未來才建立的對象。所有實際到期月均須由來源有效期間覆蓋；非到期月不捏造操作。來源結束後的未來到期不可靜默略過，需明確終止／重指定／移除在同一候選處理；全部未來已取消時，不要求已取消到期的覆蓋。投資資產在最後實際到期之後結束可保留原計畫資料，之後到期必須已取消。

週期支出金額為固定名目輸入，既有expenseInflation／expenseChange只作用於既有持續expense，不套到flowId或planId；欲改週期金額應明確終止與重建。不推導家庭費用或通膨。投資使用既有明示報酬假設與資產期間，費用不併入本金。

manager仍一次驗完整候選、current與全部history、引用及simulate。失敗／取消／no-op不增revision／history或寫DB；新增／替代整批只一筆history。fork深複製原始參數，<=forkMonth整張payload鎖定，子人生可新增未來終止，不改父人生或已鎖定過去。

## 容量、保存與視覺

每個current/history仍至多100張原始事件；最長864月、最小間隔1，一份計畫至多864次，但不展開到events或history。單次到期日期判定O(1)，日期列表按需要產生且至多864筆。20人生、2MB完整JSON與既有完整history上限不變，超限明確拒絕，不裁剪歷史或偷刪原參數。核心每月按計畫生成有界操作；#24仍需對合法上限實測，不宣稱已達效能目標。

預覽顯示原始及有效期間、原次數／取消次數、當月及已付費用／累計投入／費用、完整期間九項財務與來源。未來費用不提前。週期／長約軌道保留原區間與明確終止，不把全部864*100個DOM節點一次畫出；可視月份才畫重複標記，密集次數明示並可定位分頁明細（每頁50筆），不可無提示隱藏交易。

播放在到期月份可查看原卡＋本次月份／次序，不冒稱建立新事件；建立與首次同月不能重複演出。回溯不補過帳，手動回看與比較各自讀快照。與#51有限動畫、reduce、SVG及新卡拖入共用流程，不能只畫週期圖形。

## 交付與驗收

先鎖本契約、固定數字與日期helper；再交strict模型／引用及同一生產金流adapter；接三張真實表單、完整預覽、來源、世界、週期與長約軌道、分支／保存還原及三桌面鍵鼠。生產adapter逐項跑固定expected，不以改expected掩蓋問題。#92／#51完整垂直操作及必要驗證／同SHA發布完成才結案；文件與底層不算產品完成，真人／多瀏覽器／硬體分列。

## 已接生產核心的快照規則

Snapshot.recurringPlans只列當月已建立的計畫，含已執行次數、當月本金／費用、累計本金／費用與來源ID。expense的paidAmount不含paidFee；investment的paidAmount是累計投入，不是市值或收入。當月狀態與nextMonth依本月已生效的終止決定，未來終止卡不洩漏成過去快照的已終止狀態；完整未來取消軌道仍由原始事件與resolveState.cycles的有效日期投影。這讓父子終止前的完整快照保持一致，未來到期的真實過帳仍由完整已驗證排程決定。
