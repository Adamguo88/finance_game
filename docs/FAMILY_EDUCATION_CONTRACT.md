# 家庭、生養與教育契約（#45／F06）

更新：2026-11-30（Asia/Taipei）；基準 main `8758c0c`。前置 #44 已由 PR #68 交付，head CI 46338140857、main CI 46338497068、Pages 46338497066 均 success。本頁是下一批可測的設計，**不是 engine4／schema6 或家庭功能已上線的證據**；實作前仍拒絕未註冊格式。依據為 [PC事件契約](PC_EVENT_CONTRACT.md) C05–C08、[分項契約](ITEMIZED_FINANCIAL_CONTRACT.md)、[PC_SCOPE](PC_SCOPE.md) F06，執行順序見 [NEXT_PHASE](NEXT_PHASE.md)。

## 納入範圍與責任

| 需求 | 本群交付 | 不自動推導／其他責任 |
|---|---|---|
| C07 家庭關係 | 初始成員、加入／離開模型、明確關係變更、多名成員及有效期間 | 不由年齡、外觀、姓氏或造型推論結婚、生育、死亡或性別；離開模型不等於死亡 |
| C05 結婚／生養等一次收支 | 可命名的一次真實收入／消費，可明確關聯成員或不綁定；婚禮成本與贈與分開 | 不計自動稅制、婚姻財產制或扶養法律義務；借款、出售、理賠與投資轉換不能冒充此類收入，分屬 #46/#48/#49 |
| C06 收入／支出啟閉 | 穩定來源的建立與明確終止，供家庭預算／新收入使用；保留所有既有來源 | 退休／危機的組合決策由 #47/#50 承接，不在本群先交退休模板；一般預算改額仍由 #50 負責 |
| C08 生養／教育 | 指定成員的分段持續費用、一次成本、明確終止計畫；多成員各自記帳 | 不套用平均育兒費、學費、年齡學制或政府補助；費用／期間由使用者填入，0 為明示零成本 |
| 世界與回顧 | 成員／教育區域的可讀狀態、來源事件與章節摘要、定位／分支／保存 | 本群須有內容與可用區域；#51 承接全事件統一演出／拖入新卡，#54 承接完整圖像故事書，不以後續整合免除本群畫面 |

以上均在 PC 完成閘門內。真實 3D、同步、AI、隨機事件及行動端適配不在本群。既有 C01–C04、V1/V2/V3、角色及資料安全規則保留。

## 版本、資料及容量

新語意採 `engineVersion:'4.0.0'`、`schemaVersion:6`；不得擴張 V3 strict union 後仍稱同一引擎。舊四事件 payload／event.version 保留，新增型別各 `version:1`；未知型別、欄位與版本拒絕。以下名稱與 wire 欄位由本契約固定，實作若需變更須同步本頁與算例。

`ProfileV4` 沿用 V3 的 id、version、age、cash 與四類初始實體，增加 `members:Member[]`。Member 為 `{id,name,relation,startMonth,endMonth}`，relation 為 `partner/spouse/child/dependent/other`；初始 startMonth=0。只表示使用者設定的關係，不作法律、性別或共同財產推論。初始與事件成員各自保存，不把衍生家庭人數寫回 profile；profile.version／scenario.revision／history 沿用原規則。

ID／名稱／整數分／ppm／half-up／安全整數規則沿用 #42。成員、計畫、分段 expenseId、一次 flowId 與四類財務實體共用唯一 ID 空間；event.id 另有唯一空間。ID 不由名稱生成，不跨方案引用。現金仍只在 profile.cash 一次記帳。每個參數金額最多 1,000,000,000,000 分；初始四類合計上限不放寬，全部衍生數值及中間加總須 safe integer。

沿用 2,000,000 UTF-8 bytes（含來源與映射）、20 方案、100 事件／方案、1000 history／方案；每類初始財務實體20筆，初始成員20名。每版含事件建立的各類財務實體、成員、計畫及一次 flow 定義，各類最多120個。每計畫 stages 與 oneOffs 各最多20筆，至少一筆；巢狀定義同算上述總量，不能以一張卡規避容量。每筆新增／匯入亦驗 current、全部 history 與來源封存；超限不刪舊資料騰空間。

## 新事件 wire

共同封套 `{id,version:1,type,month,sequence,dependsOn}` 沿用 #42：month=1..H、同月 sequence=0..9999 且唯一、dependsOn 不重複／無循環／不指向未來。H=(90−初始年齡)×12。表內列的是封套之外的 payload，所有物件 strict。

| type | payload | 行為／限制 |
|---|---|---|
| memberStart | `memberId,name,relation,endMonth` | 在 month 建立成員；endMonth=null 或 month<endMonth<=H+1 |
| memberRelationChange | `memberId,relation` | 只變更當月起的關係；目標需有效，同成員同月最多一次；不創造費用、收入或資產轉移 |
| memberEnd | `memberId` | month 起不再有效；僅可提早結束／終止尚未結束的定義，不可復活或延長同 ID，亦不自動停費／退款 |
| oneOffCashflow | `flowId,name,direction,purpose,amount,memberId` | direction=`income/expense`；purpose=`wedding/birth/dependent/education/gift/bonus/other`；memberId=null 明示不綁定，否則當月須有效。金額非負，當月只入帳一次；不是持續收入來源，也不改 employed |
| incomeStart | `income:{id,name,kind,amount,endMonth},memberId` | kind 沿用 salary/side/pension/other，startMonth 由 event.month 唯一決定；memberId 可明示 null |
| expenseStart | `expense:{id,name,kind,amount,endMonth},memberId` | kind 沿用 #42；startMonth 由 event.month 決定，不能同時放在初始清單再次入帳；memberId 可明示 null |
| incomeEnd | `incomeId` | month 起停止指定來源，其他來源保留；不新增失業替代收入，不抹除歷史 |
| expenseEnd | `expenseId` | month 起停止指定支出，其他支出／貸款保留；不能用來使資產或負債消失 |
| familyCostPlan | `planId,name,memberId,purpose,stages,oneOffs` | purpose=`dependent/education`；stages 及 oneOffs 規格如下；定義及全部費用同時驗證，不自動給定學制／金額 |
| familyPlanEnd | `planId` | month 起停止整份計畫的未來分段及一次成本，已付不退款；須晚於 plan 建立月，不改原計畫 payload 或過去快照 |

`stages` 每筆為 `{expenseId,name,startMonth,endMonth,amount}`，區間 `[startMonth,endMonth)`，startMonth>=plan.month，endMonth=null 或 startMonth<endMonth<=H+1。原始同一計畫的分段區間不可重疊；相接端點可用於下一階段。並行的不同用途（例如學費與課後照顧）需分成明確命名的不同計畫，各自 ID，不按名稱猜是否重複。分段 expense.kind 由 purpose 決定（dependent 或 education）。

`oneOffs` 每筆為 `{flowId,name,month,amount}`，plan.month<=month<=H；每筆是一次消費，同月多筆以獨立 ID 明示。不得再當月額扣第二次。計畫本身沒有第二份總費用輸入；摘要只加總各段／一次成本。

## 生命週期與引用規則

- 全部有效期 `[start,end)`；null 表示 H+1，不在月0扣收支。明確終止事件在階段0生效。定義的 endMonth 與至多一個 end 事件共同決定較早的有效終點；終止前目標須仍有效，不允許重複 end、同月啟動又終止或在開始前 end。重新加入／恢復收入用新 ID，保留舊來源。
- memberRelationChange、oneOffCashflow 的指定成員當月須有效。成員綁定的收入／支出須整個有效期都被成員區間包含；不綁定表示不隨任何成員推導。familyCostPlan 建立時成員須有效，未被明確取消的每段有效收費月與一次成本月亦須被成員區間包含。
- familyPlanEnd 可在未來分段開始前明確取消它；衍生有效區間為原分段、指定expenseEnd及計畫未終止區間的交集，空交集表示明確已取消，不是原始區間無效。計畫結束月的 oneOffs 不再扣款。原始定義／已付來源保留，無退款或費用攤提。
- memberEnd 不自動取消計畫或綁定收支。若存在超出成員期間的費用／收入，列出引用並要求在同一候選明確縮短／移除／重新指定，或加入相應 familyPlanEnd／incomeEnd／expenseEnd。無法處理已鎖定事件時拒絕，請選更早來源；不以刪掉歷史通過驗證。
- 刪除成員／建立事件、計畫／來源前回傳 `{ownerEventId,targetId,reason}` 清單，包含 plan、每個分段／一次成本及其他 dependsOn 引用。重新指定或移除全部受影響項後只提交一個有效 revision；不自動合併同名成本或丟棄 dependsOn。更改來源 endMonth 也重驗所有下游引用。
- 新收入可被既有 incomeChange／unemployment 指定；新 rent 可被 rentChange／buyHouse.stopExpenseIds 指定。目標須在事件時有效；指定中斷只在來源有效月生效，原 duration 超過來源終點時不復活來源，仍保留完整原參數，不得用來源終止月安排調薪。購屋停租與 expenseEnd 對同目標同月衝突須明確改成單一操作；既有租金／生活費／本金不重複。
- child 初始 profile（含 members）鎖定；<=forkMonth 的全部 payload、巢狀分段／一次成本、sequence／dependsOn 都鎖定。未來要停一個已鎖定的計畫，新增 >forkMonth 的 familyPlanEnd；不能修改舊計畫內看似尚未發生的分段。父子深拷貝全部排程，父改動不傳播。

## 同月順序、入帳與快照

沿用 #27 階段0–5。階段0處理成員／來源啟閉、關係／基準變更、計畫定義／明確結束；階段1沿用原貸款月息；階段2的 ready 操作依一次收入→既有購屋→一次消費／計畫到期成本排序，同類再遵守依賴與 sequence；階段3結算有效持續收入／費用；階段4只扣既有貸款本息；階段5記快照。計畫一開始只建立排程，不能提前扣尚未到期的一次費用。

同月對新成員／新來源／新計畫的操作須以 dependsOn 直接或傳遞引用建立事件；在相同階段按依賴→sequence→ID 排序，不能憑陣列位置通過。禁止依賴較晚階段（例如階段0的收入建立依賴當月階段2購屋）；跨階段不能用 sequence 改寫公式。同階段同目標互斥設定拒絕。計畫未來到期的一次成本與直接一次消費均屬階段2消費類別；依賴優先後，排序鍵為原建立事件的 sequence、建立月份、原 oneOffs 陣列索引（直接事件使用−1）。建立月份與 sequence 的組合唯一，解決不同月份建立的計畫在同月到期時 sequence 相同的情況；原陣列順序是明確保存的輸入，不用 UUID 打亂；同月計畫已終止時不產生其成本。

oneOffCashflow(income) 增 income／cash，expense 增 expenses 並減 cash；flow.category 分別 income／expense。月額來源只在階段3每月結算一次；計畫分段只產生一筆對應 expense flow。這些消費不增加 assets／debt，現金不足仍記負值與缺口，不自動借款。房貸 interest／principalRepay 規則及 half-up 沿 V3 不變，狀態事件本身 cashFlow=0。

SnapshotV4 保留 V3 的九項財務數字、items、flows、effects，新增 `members` 與 `familyPlans` 的 ID 索引。每個成員列明名稱、當月關係、active、有效起訖、originEventId／最後狀態事件來源；計畫列明 memberId、purpose、active、明確終止來源及當月／已付總成本，已付成本只加總該計畫實際 flow，不預扣未來額。階段5才計算這些衍生值。

成員索引值固定為 `{name,relation,active,startMonth,endMonth,originEventId,lastStateEventId}`；初始來源 originEventId=null，lastStateEventId 只指向截至本月已執行的狀態事件。計畫索引值為 `{name,memberId,purpose,active,stageActive,originEventId,endedByEventId,monthCost,paidCost}`，monthCost／paidCost均為整數分。active 表示計畫已建立且未明確結束；stageActive表示當月有未取消的分段，與金額是否0無關。尚未建立的成員／計畫不放入當月索引，結束後仍保留 inactive 與來源；月0沒有事件計畫。尚未到分段時顯示已規劃，不把只有未來費用的計畫說成已入學／已扶養。

一次 flow 的 entityId 為該 flowId，sourceId 為 oneOffCashflow 或 familyCostPlan 的 event.id；分段 items.expenses 以 expenseId 索引、originEventId 指回 plan，保留起訖及 memberId。oneOff 不建立永久月額來源。沒有家庭輸入時 members 為空、家庭狀態為未設定；不把空資料解釋為單身／沒有小孩。每月 `sum(flows.amount)=cashFlow`、`netWorth=cash+assets−debt`；同來源分位精度、不相干租金／債務及舊四事件的數值保持一致。

## schema6、顯式升級與舊結果

新容器容納 V1/V2/V3/V4 獨立根樹，同樹不得混引擎。不在 parse／load／save 時自動加 members 或升級。先下載完整原始 JSON→選完整 V3 分支樹（含所有 history）→明示新增空 members 及無家庭假設→逐版全月比較→確認套用→另按儲存。取消不改工作／DB；未知版本、超額、一分差異或無法證明 baseline 時拒絕「保留結果」升級。

V3→V4 升級僅複製原參數／四事件並加空 members，不猜家庭，不重建 ID；current／history 的 profile.version、revision、角色、分支及全部既有遷移來源保留。所有月份的九項財務數字、items 財務值及 flows 順序／金額須完全相同；新增 members／familyPlans 空結構不算財務差異。後續新增家庭事件是使用者明示的新假設，不混入保留結果升級。

schema6 的 migration 保留原 `legacy` 與 `itemized` 紀錄，再增加 `family` 陣列。family record(version=1) 保存 `archiveSequence,sourceSchema:5|6,sourceScenarioIds,sourceScenarios`（完整 V3 樹／history）、以及 `sourceEnvelope:{schemaVersion, itemizedRecordIndexes, familyRecordIndexes}`；legacy 原物件仍由同容器保存。indexes 必須是記錄建立當時既有紀錄的完整前綴，schema5 來源的 family 索引必為空；不重複內嵌 schema6 或前序封存。每樹只升級一次，最多20筆 family records；所有來源與映射仍計入2MB。

為避免 itemized／family 兩個陣列互相引用成環，所有新增 family(version1) 與 itemized(version2) 共用正整數 archiveSequence，合計必為無缺號的1..N，各陣列按此序遞增。原 itemized(version1) 是不可變的既有前綴、先於全部新序號，不替它補欄位；新紀錄只能引用 archiveSequence 較小的全部既有紀錄及原 version1 前綴。schema5來源的第一次family升級序號為1。依來源前綴重建時也檢查跨陣列順序，不能僅各自檢查索引範圍就接受循環。

解析需重驗原 V3 樹及其與 V4 升級 baseline（current 或 history 中原 revision）的完整對應；既有 itemized 映射可從 family 封存找到原 V3 baseline，不得因 live target 已變 V4 而跳過舊來源驗證。缺 baseline、ID／角色／分支被改寫、索引前向／遺漏／重排、同樹混版或重複遷移皆拒絕。

schema6 內尚為 V1/V2 的獨立樹保留原重播／檢視／保存及升級入口。續接舊樹分項升級時，schema6 parser 可使用新 itemized record(version=2) 表示 sourceSchema=6、archiveSequence 與 family 完整前綴索引；既有 version1／schema1–5 格式與原驗證不可被放寬。流程仍須完整備份、原 #43 顯式配對、全月差異及另存，再由 family 升級整個 V3 樹；不得把 V1/V2 直接猜成家庭模型。這項兼容屬底座交付責任，不能以「匯出回舊版」代替現有混合容器升級能力。

全格式 dispatch、schema6 保存／匯入、失敗保護及完整遷移 UI 需一併通過整合後才開放產品入口；純 domain 候選不是可匯入版本。所有歷史來源保留可用原引擎重播。

## 數值例與拒絕矩陣

以下均為整數分的合成假設，初始現金／資產／負債／其他收支為0（另註除外）。引用 [#27 fixtures](fixtures/pc-event-contract.json) 原 expected 不改；新例見 [本群參考資料](fixtures/family-education-reference.json)，只能證明契約算例，不是 V4 引擎驗收。

| 例 | 輸入／月份 | 期望 |
|---|---|---|
| R01／C07 | 成員 [3,5)，H=6，無費用 | active=[false,false,true,true,false,false]，cashFlow 每月0 |
| R02／C05 | 月1贈與收入1,000,000、婚禮消費300,000 | income=1,000,000、expenses=300,000、cashFlow=700,000；月2不再收支 |
| R03／C06/C08 | 成員 [3,6)，支出 [3,6) 每月600,000，月3一次2,000,000 | 月支出=`[0, 0, 2600000, 600000, 600000, 0]`，總3,800,000，月6不扣費 |
| R04／C08 | 同成員階段 [2,4) 600,000、[4,6) 800,000 | 月支出=`[0, 600000, 600000, 800000, 800000, 0]`，相接月4只付800,000 |
| R05／C07/C08 | 成員甲[1,5)、乙[2,5)，甲費每月100,000、乙200,000 | 月支出=`[100000, 300000, 300000, 300000, 0]`，總1,000,000；費用各有原memberId |
| R06／C08 | 計畫月1建立，分段[3,6)每月600,000，月3另2,000,000；計畫月3明確終止 | 全部費用0，月3不扣一次成本，原始定義與取消來源仍可追溯 |
| R07／C06 | 薪資5,000,000與兼職1,000,000；月2終止薪資，兼職月3起終止 | 月收入=`[6000000, 1000000, 0, 0]`，不生成替代收入 |
| R08／缺口 | 現金100分、月1家庭消費101分 | 月末cash=−1、gap=true、debt=0、netWorth=−1 |

實作先補下列 domain 邊界測試，再接 UI：

| 必測輸入／操作 | 期望 |
|---|---|
| 非整數／負數／指數字串、超上限金額、非有限或 safe-integer 中間溢出 | 整個候選拒絕，工作／DB／revision不變 |
| 月0事件、start>=end、end>H+1、開始晚於H、同計畫分段重疊 | 拒絕；相接端點／H+1排他終點合法 |
| 缺成員／尚未建立／已離開、成員結束月一次成本或計畫有效費用超出成員期間 | 拒絕並列出引用；不自動停費 |
| memberEnd 與必要 familyPlanEnd／incomeEnd／expenseEnd 同月一次提交 | 終止月均不扣費／不入帳；無中間無效revision |
| 同月新成員→成本缺建立依賴，或依賴未來／較晚階段、循環、重複sequence | 拒絕；完整合法依賴保留可見順序 |
| 重複 memberId／expenseId／flowId／planId，跨類碰撞，超巢狀容量 | 拒絕，不合併同名項目 |
| 計畫一次費用與持續費用同月、既有租金與兩筆貸款同月 | 每一來源只入帳一次，flows與現金差逐分相符 |
| memberRelationChange無成本、未設定家庭與空費用 | 不推測任何成本／家庭經歷；明示0可保存 |
| 成員／計畫／來源刪除仍有引用，終止與購屋停同一租金衝突 | 列出全部引用，未處理時拒絕；一次重新指定／移除後只一筆history |
| forkMonth前建立的計畫有未來分段 | payload鎖定；未來新增familyPlanEnd合法且來源不變 |
| schema5／6整樹升級 current+全部history、續遷移混合容器、損壞來源／baseline／容量／未知版本 | 原結果／來源保留；取消／錯誤不替換工作或DB；完整JSON／IndexedDB往返相同 |

## PC產品流程與完成閘門

表單先選擇成員／明示不綁定，再填關係、用途、月份、分段與金額；不預選第一位成員、不自動加一個小孩或費用。結婚狀態與婚禮成本分開但可在同一候選預覽／確認；取消任何草稿不增加成員或history。重複顯示名稱仍以 ID 與來源卡辨識。

預覽涵蓋完整期間，顯示成員／計畫有效起訖、逐段及一次成本、首次財務差異、九欄共同數字與逐月來源。所有欄位改動清除舊預覽；確認核對完整工作身份，只更新工作並標示未儲存。鍵盤焦點圈限、Escape及焦點返回、清楚拒絕提示、三種桌面尺寸遵守PC_SCOPE。

時間軸呈現區間、相接分段、一次成本及明確取消；可定位同一共同月份，調整必須走預覽與原子驗證。世界／側欄只消費 Snapshot／mapper，顯示使用者明設的成員關係及當月教育／扶養狀態，不以造型代表實際人生；收入、支出、計畫、來源及回顧摘要共用同一快照／ID。完整統一動畫由#51整合，本群須先提供可用家庭／教育區域、鍵鼠入口及相應讀取狀態。回顧明示計畫／已發生與來源，不生成未設定生育或畢業故事。

所有已納入子實作完成、最新head／main CI及Pages確認後，才可結案#45並接#46。自動／代理、真人、多瀏覽器與硬體結果分列；#24及#6不能由文件或CI代填通過。子交付順序及責任在NEXT_PHASE與#45維護，建立子issue不代表功能完成。

## 去重子交付與執行順序

2026-11-30已回讀全倉庫issues及家庭關鍵字搜尋，沒有既有同責任子項，建立以下獨立可驗收切片。本契約已由PR #75交付main `315ab3f`，head CI 46340558665、main CI 46340886666、Pages 46340886671均success，#69前置已解除。#69的[V4模型](V4_MODEL.md)已由PR #76交付；[schema6封存](SCHEMA6_ARCHIVE.md)第二切片候選，manager／確認協定待續，其餘子項尚未實作。

| 順序 | Issue | 主要責任 | 前置 |
|---|---|---|---|
| A | [#69](https://github.com/Adamguo88/finance_game/issues/69) | strict模型、schema6、非遞迴封存、baseline及原子manager | 本契約交付、#44 |
| B | [#70](https://github.com/Adamguo88/finance_game/issues/70) | 全新事件金流／來源快照、生產引擎adapter與舊數值不變 | #69 |
| C | [#71](https://github.com/Adamguo88/finance_game/issues/71) | 真正備份／升級／混合樹續遷移及產品版本入口 | #69/#70 |
| D | [#72](https://github.com/Adamguo88/finance_game/issues/72) | 家庭關係／一次收支／來源啟閉垂直流程，家庭區域／回顧 | #71 |
| E | [#73](https://github.com/Adamguo88/finance_game/issues/73) | 分段扶養教育／明確終止垂直流程，教育區域／回顧 | #72 |
| F | [#74](https://github.com/Adamguo88/finance_game/issues/74) | 全PC聯合流程／相容及#24真實證據 | #69–#73 |

A/C的baseline及封存相容性、B的同月金流、E的鎖定計畫未來取消為主要風險；不承諾未量測的工期。每項需數值／邊界、原子歷史／分支與JSON驗證；C–E再交表單、預覽、場景／回顧及PC E2E，F核對全群而非重複宣告單張卡完成。#45所有已納入子項完成後才接#46。
