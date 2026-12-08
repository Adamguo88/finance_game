# 單一核心架構

## 2026-12-08 相同完整候選的驗證重用

parseProject每次先做原始容量與strict schema並回傳新副本；單筆頁面記憶體JSON憑證僅重用相同完整內容已通過的全期／全歷史驗證。任何內容變動仍走原simulate；undefined／-0不採JSON重用。沒有Project或Snapshot物件快取、持久化或還原入口。完整邊界與錯誤保護見[驗證重用契約](PROJECT_VALIDATION_REUSE.md)，量測及未完成驗收見VALIDATION。


## 2026-12-07 多屋與白名單自訂卡牌批次

已移除一屋限制，保留獨立資產／抵押／持有費、同月順序與既有出售結清規則，住宅區逐屋顯示真實快照與來源。自訂模板支援1–8項一次／固定月收支白名單效果、延後與本次參數，轉成既有strict事件後整牌預覽一次提交；模板版本、舊出牌參數、分支／複製與撤銷來源保留。契約見[多屋與自訂卡牌](SESSION_CARDS_HOUSING_CONTRACT.md)。下一步為完整PC整合、舊E2E改寫、長人生與瀏覽器／效能驗收，PC後才接專屬行動端；本地通過不代表真人或正式站已發布。


## 2026-12-07 自訂目標與長期比較批次

已接本局共用的現金／淨值／負債上限／本月現金變化／固定必要月支出支應月數目標，新增編輯移除先預覽確認，定義保留獨立revision與history，不改財務。長期比較用同一simulate、較短共同期間、SVG與逐月數字，明示不同起始條件／來源版本／環境假設，列首次財務差異及可定位事件，不偽造單卡因果貢獻。契約見[本局目標與比較](SESSION_GOALS_CONTRACT.md)。下一批為多屋與白名單自訂卡牌；完整PC、舊E2E改寫及真人／硬體／發布仍未完成。


## 2026-12-07 撤銷與人生分支管理批次

已接本局分支樹、完整修改紀錄、連續撤銷、重新命名、完整複製、葉節點／子樹刪除預覽，以及指定事件前後分支。編輯走過的事件先明選原人生或事件前分支；財務仍走同一引擎。候選預覽確認才套用，撤銷保留歷史與單調revision，遵守分支過去鎖定。契約見[本局分支](SESSION_BRANCH_CONTRACT.md)。下一批為自訂目標與長期比較，舊E2E改寫、真人與完整PC／發布仍未完成。


## 2026-12-07 本局起點隔離批次

已實作獨立記憶體SessionGame、本局起點財務／家庭／外觀修訂、來源版本與偏離標示，以及預覽後從最新起點建立無事件的獨立人生。既有人生與分支不追隨起點修訂，模擬不回寫起點；契約見[本局起點](SESSION_BASELINE_CONTRACT.md)，本地驗證見VALIDATION。既有Project／事件schema與財務公式未改，沒有恢復保存。下一批為撤銷與完整分支管理；全PC／真人／發布仍分開驗收。


## 2026-12-07 一次性人生卡牌遊戲（現行決策）

使用者確認取消存檔，改為一次性遊戲。本節與 [本次開發目標](SESSION_GAME_GOAL.md) 優先於下方歷史保存／匯入／多槽要求：進度、起始資料、人生分支與修改歷史只在本次頁面記憶體中存在；重整或關閉即結束本局。不提供儲存、讀檔、JSON匯入匯出、加密備份、多槽或跨重整還原。既有瀏覽器舊資料不讀取、不修改或刪除。#55存檔與R05備份責任因本次產品決策取消，不是待完成能力。

先交策略牌桌與體驗內出牌，再接本局起始基線／獨立模擬、撤銷與完整分支、自訂目標與長期比較、多屋／自訂白名單卡牌，最後PC整合驗收與行動端。保留既有38類事件及單一精算引擎。當前首批已移除持久化入口與Dexie、接深色HUD／角色／手牌／選牌詳情與沿用原編輯器的右側參數預覽；後續能力與驗收不可推定完成。


## 2026-12-04 改版架構決策

保留Next.js靜態輸出／React／TypeScript、Dexie／IndexedDB、Zod、Pixi／SVG與BigInt精算；不為原chat建議的Vite、Tailwind、Motion、decimal.js或React Router換框架／重寫公式。Zustand雖已列依賴，Studio目前以React state管理，不將安裝套件誤述為已採用架構；新增依賴或移除既有依賴須由實作需求及使用檢查決定，本次不改package或lockfile。

現有Scenario.profile與history不等於獨立真實資料基線。R02須先定義來源識別、複製邊界、基線修訂與保存／匯入契約；模擬建立後持有獨立輸入，不自動追隨來源更新。若需schema變更須另立契約，不在文件任務中改DB或恢復舊格式相容。

R03在既有event-preview／scenarios之上抽共用應用命令與白名單handler，UI與Pixi不執行財務公式；確認更新工作，明確保存才寫DB。R04的撤銷須套用完整候選、核對revision、引用與<=forkMonth鎖定，成功留下新revision及可追溯歷史；失敗／no-op不新增。多屋與自訂卡牌先定ID／排程／效果白名單、容量與固定算例，再擴充同一模型。詳見[產品對照](PRODUCT_ALIGNMENT.md)及[改版路線](ROADMAP.md)。

更新：2026-12-03。實作入口僅一組型別、計算與工作室，歷史多版本及遷移設計已取消。

## 資料流
建立分項Profile → Scenario／事件 → 原子Scenario Manager → 純財務引擎 → 月度Snapshot → 共用播放器／時間軸／Scene Mapper／回顧與比較。React管理工作與介面，財務domain不依賴React、DOM、Dexie或視覺模組。只在劇本改變時重算；播放讀取月份快照。

## 介面
- `model.ts`：Profile、Scenario、LifeEvent strict schemas；三十八類strict事件，均由同一simulate計算、家庭成員／計畫與穩定實體ID。`engine.ts`：simulate、loanPayment、orderEvents及Snapshot。
- `project.ts`：Project `{format:'life-studio',scenarios}`，parseProject／importProject／exportProject。整體2MB、樹關係、每個current/history全期間數值均驗證。
- `scenarios.ts`：forkScenario、changeState／Events／Profile，接完整Project及`{scenarioId,revision}`。引用重指定在一次候選提交；只產生一個歷史，失敗／no-op不增加歷史。
- `event-preview.ts`：createEventEditSession／createStateEditSession。保存完整來源簽章；確認核對整個工作，cancel後不可確認；不寫DB。
- `storage/project.ts`：新IndexedDB資料庫life-studio-current，明確保存／讀取。舊life-studio資料庫不開啟、不修改；JSON僅接受目前格式。

Profile.version是初始資料修訂counter，Scenario.revision是方案修改counter；兩者不選擇計算引擎。Event無模型版本，Project只有內部format識別。未知欄位／舊schema／舊engineVersion拒絕，不偷偷刪欄位轉換。

## 財務公式與順序
沿用已驗證的分項引擎。TWD分為整數，利率用ppm，計算中使用BigInt及正值half-up四捨五入，不用浮點計息。年名目利率／12，零利率付款round(P/n)，非零付款round(P*r/(1-(1+r)^(-n)))以有理數冪實作。最末期清償實際餘額與利息，不多收本金。

月0只記期初；每月依明確依賴／sequence進行基準金額變更、期初貸款利息、購屋借入／價款／費用、經常收支、貸款本息及月末快照。新貸款依firstPaymentMonth開始。購屋僅停止明確指定租金，不刪其他支出；持有費與一次費用分列。淨資產=cash+assets-debt，flows總和=cashFlow。每筆流及運算中的餘額均驗安全範圍；負現金保留，不自動借款。

## 分支與視覺
fork複製全部排程／外觀，parentId與forkMonth保留；子方案不讀父方案後續資料。初始資料與<=forkMonth的全部事件payload不可改，未來事件不能移入過去。現有SVG／Pixi共用Scene Mapper，數字只來自Snapshot；音效／減少動畫偏好獨立於財務保存。

## 擴充
家庭、交通、退休、醫療與投資核心已加入同一模型與運算；後續能力繼續擴充同一模型與事件handler，不建立另一套工作室或引擎分派。新規則先定義算例、同月順序及引用／期間驗證，再交產品垂直流程。公式變更必須明示文件與算例差異，不以改expected掩蓋錯誤。現階段不維護舊存檔相容層。

## 家庭核心
Profile可帶members，沒有設定時不推測；EventSchema是唯一三十八事件union（含原35類及三類週期事件）。FinancialEvent是原四類財務卡的型別子集，不選擇另一模型或引擎。resolveState共用定義／引用／有效期間檢查，eventPhase與一次收支ready排序決定財務順序。成員／計畫結束在當月才改快照狀態，保留分支之前的快照不變。

getReferences／referenceKey列出明確引用；changeStateWithReferences一次修改定義及被選引用，重用完整Project／全期間／history驗證，不提交中間狀態。createStateEditSession另提供familyMonths、changedFamilyMonths與firstFamilyChangedMonth，金額為0的家庭變更亦可預覽。

simulate回傳members與familyPlans索引、分段來源、實際當月與已付成本；不預扣未來費用、不自動終止成員的支出。一次收入→購屋→一次成本按依賴及來源序號處理，持續費用與原貸款各入帳一次。八類家庭卡牌與家庭區域已接#72，計畫／教育區域已接#73，已通過#74聯合驗收並發布。

家庭共用入口FamilyWorkspace只讀取目前Snapshot；family-entry產生初始成員候選並將同一事件／成員的嵌套引用合為一個明確選擇，依穩定ID重指定，最終由createStateEditSession完整驗證。FamilyImpactPreview共用familyMonths／九項財務與完整期間現金／淨資產比較，不另算金流；改欄位即取消舊session，確認核對整體Project，存檔仍由既有工作室操作。

八類家庭卡牌共用FamilyEventEditor／FamilyImpactPreview及createEventEditSession；family-event-form只建立未驗證UI草稿、解析整數分與明確選項，所有候選仍由既有domain驗證。sourceOptions提供初始與事件建立的來源定義，不推測實際有效期；同月建立依賴需明選。共用財務卡牌亦使用此來源清單。家庭場景為共享SVG圖層，覆蓋Pixi或SVG底圖，依Snapshot有效成員呈現，家庭熱點回到既有入口；家庭／教育時間軸軌道只投影事件，不新增模型或引擎。

FamilyPlanEditor與family-plan-form保留planId、分段expenseId及一次flowId，新增列才產生ID。草稿沒有預設學制／費用；整份計畫及其引用在createEventEditSession一次驗證。familyPlanEnd獨立指定計畫，不修改原payload；分支鎖定仍由共用manager執行。教育圖層只呈現Snapshot的有效計畫與已算當月費用；共用家庭總覽定位來源，回顧顯示原計畫名稱。

家庭計畫時間軸的packPlanSchedule只讀resolveState有效終點與原始區間，不重算金流、不裁剪payload；原排程灰底、有效部分及取消狀態分列，分段／一次按鈕只定位。家庭卡牌移動月份由既有編輯器開啟候選，完整預覽確認後才提交；原四卡既有時間軸行為保留。

交通底座：TransportEventSchema是唯一EventSchema的六類子集，不選另一套engine。transportCollateral從初始／購買／借款來源及再融資鏈解析擔保；resolveState收集明確資產／負債／持有費終點，validateTransportState檢查同月處分、目標種類及模式。validateSaleSettlements接受生產引擎提供的當下餘額，精確比較完整擔保結清集合，不猜自然還清。新增引用由general reassignReferences改選，保留身份與原始資料。

#79已將暫時的未支援handler保護替換為真實六類金流，parseProject對current及history完整重播，合法交通輸入可保存，非法餘額／結清集合仍拒絕。自然餘額、超額本金及真正原子候選確認由同一simulate處理。eventPhase包含部分還本階段4，ready順序使用eventOncePriority，原十四類相對順序與數值保留。

交通金流在階段1收集月初利息，階段2明確出售／全清／再融資後清空舊貸，階段4不再重扣舊常規款；新貸當月首付另計一次利息。部分還本在常規後執行，keepPayment以最多原剩餘期數逐期整數模擬求縮期，recast只更新下個付款月的due；原Schedule不改。Snapshot的liability.loan提供利率／首付／remainingTerm／scheduledPayment，securedAssetId及lastStateEventId追溯擔保與操作。出售時才更新asset.end/value，過去快照不洩漏未來處分；世界房貸只看有效住宅擔保，不把車貸／無擔保借款當房貸。

## 交通工作室與預覽
#80六卡以完整候選session預覽／確認，取消及失敗不寫工作或保存；GarageWorkspace與世界車庫熱點共用當月Snapshot。TransportImpactPreview的getItemImpact僅複製已計算的指定月前後items，不另跑計算；完整期間九項財務與現金／淨值序列保留。已交付的二十六類卡牌共用時間軸、人生分支鎖定、回顧及JSON／IndexedDB保存。

初始資料移除同時收集交通直接引用，沿用general reassignReferences一次改完整候選；事件建立來源不誤當被移除初始資料，再融資派生擔保沿來源解析。表單orderedSelections保留既有已選ID順序、新選項才按畫面追加並拒絕重複，避免無修改編輯產生history。

## 明示退休與再就業
CareerEvent是同一EventSchema中的retirement／reemployment子集；resolveState收集新收入及明確終點、檢查狀態轉換／同月衝突與逐筆預算引用。simulate階段0停止選定收入、建立新收入及設定支出，career記status／sourceEventId／sinceMonth，不修改原Profile或排程，不從年齡／收入推測退休。employed仍保留原當月正薪資語意，兩者分開。

預覽careerMonths／changedCareerMonths保留零金額的狀態差異，完整Project簽章／取消與確認協定不變。來源選項與回顧可追到退休事件的新收入；既有卡牌可指定同一來源。退休預算可改明確指定的家庭分段，家庭月成本以plan的expenseId／flowId彙總，避免最新金流來源變更後漏算，原originEventId及planId保留。退休兩卡與總覽由#83交付；#84三桌面聯合驗收與發布證據見[退休驗收](RETIREMENT_PC_ACCEPTANCE.md)。

#83 CareerEventEditor以穩定新收入ID與僅UI使用的預算列ID管理新增／移除列，readCareerForm只解析明確選項與整數分；空列金額／分類不代填，空陣列保留來源。CareerImpactPreview同時顯示careerMonths狀態、九項財務、指定月逐來源基準及完整期間現金／淨值，僅讀取既有session，不另算金流。CareerWorkspace從目前人生Snapshot呈現實際流與狀態，可定位最新操作來源；公園及工作入口同用總覽，時間軸新增退休／再就業軌，移月須完整預覽。

## 醫療保障與核定給付核心
InsuranceEvent是同一EventSchema的policyStart／policyEnd／medicalLoss／claimPayment子集。resolveState定義policy／loss／premium expense／claim flow及引用，保費有效終點依policy收斂；獨立expenseEnd不得提前結束連結保費，明確預算金額調整仍可用。階段0建立／終止保障與保費，階段2依ready sequence核定損失與實際給付，階段3結算保費，保留原二十二事件數字。

核定用BigInt half-up與保單剩餘cap取小，當下保留額度；給付不釋回／再次扣cap，只有真正給付才增加cash及總income（不當薪資／employed），全額損失仍計expense，待收核定不產生asset。Snapshot.insurance逐保單呈現原宣告保費、當月／已付保費及cap／reserved／remaining，逐loss呈現核定原因、approved／paid／outstanding及來源，不洩漏未來終止／給付。

預覽summary另計changedInsuranceMonths／firstInsuranceChangedMonth；getInsuranceImpact只clone已算快照的指定月，不另simulate或複製全部期間的大型保障明細。原九項財務與全期比較保留。#86四卡／總覽已接同一工作室，#87聯合驗收與發布證據見[醫療驗收](MEDICAL_PC_ACCEPTANCE.md)。

#86 InsuranceEventEditor／insurance-form解析整數分、basis points及明確選項，新增草稿不代填保費／條款／給付；保留穩定policy／premium／loss／flow ID及原選項順序。無保障選項與真實opaque policy ID分開編碼，不將ID「none」誤當無保障。InsuranceImpactPreview讀既有session的指定月insurance比較與完整期間九項財務，無第二套計算。InsuranceWorkspace讀目前人生／月份Snapshot，分列cap／reserved／remaining、宣告／實際／已付保費及loss核定／已收／待收；過期保障仍保留未付核定，來源定位共用月份。世界新增醫療入口與共享SVG圖層，Pixi／SVG底圖同用Snapshot；時間軸新增醫療／保障軌，移月先預覽。


## 投資與環境核心
InvestmentEventSchema加入同一EventSchema，investment.ts只驗來源／區間／重疊與明確assumptionEnd，不建立另一套財務引擎。階段0完成來源及正常預算／新率；期初資產重估於原利息之前，階段2投入／贖回與費用分開post；本金不計income／expenses。assumptions及valuation effects從原始輸入與實際月份衍生，完整history／保存沿用原驗證。八卡、專屬總覽、完整期間與指定月預覽均已接入，契約見[INVESTMENT_ENVIRONMENT_CONTRACT](INVESTMENT_ENVIRONMENT_CONTRACT.md)。

## 分項財務契約
收入、支出、資產、負債各有穩定ID／名稱／種類與有效期間。初始項目從月0開始，每類最多20筆，資產及負債不能隱式終止。每類初始金額合計上限1,000,000,000,000分；後續逐筆運算與全期間結果仍須safe integer。

事件明確指定incomeId／expenseId及購屋創建ID；不按名稱或金額猜配對。暫停只改指定收入來源，其他來源仍入帳；同來源暫停不可重疊。購屋只停明確指定租金，價款、自備款、借入本金、一次費用、持有費與貸款償還不得重複。

同月順序以財務階段、明確dependsOn、sequence及ID確定，不以陣列物理順序改結果。未知／錯類／未生效／已終止目標、循環或未來依賴、同月衝突均拒絕。變更引用必須一次提交全部候選，保留原始參數歷史。固定expected見fixtures/pc-event-contract.json及engine測試。

## 原子修改與人生分支
`scenarios.ts`接完整Project及`{scenarioId,revision}`；forkScenario／changeState／changeEvents／changeProfile校驗來源與候選全部current/history及全期間數字。回傳獨立Project，不改來源或DB。

有效變更revision+1、保存完整前一版；初始資料／造型變更另增profile.version。失敗、相同參數與事件陣列置換不增歷史。1000筆歷史或2MB不足就拒絕，不刪紀錄。引用重新指定一次驗證最終候選，沒有中間狀態。

fork深拷貝初始資料、外觀與全部排程，設定parentId、forkMonth、revision=1、history=[]；分支不能早於來源已鎖定的forkMonth，90歲終點不可分支。子方案初始資料固定，<=forkMonth全部事件payload與集合鎖定。父子後續修改互不影響。

預覽確認還需核對完整Project簽章，單一 scenario counter 不能當跨工作身份；實測見[驗證紀錄](VALIDATION.md)。

## 投資工作室與完整預覽
InvestmentEventEditor 以穩定事件／資產 ID、明確選項、整數分及精確有號 ppm 解析八類卡牌；不預選來源、方向或個人報酬。多選支出與依賴保留原始順序，欄位改動立即取消預覽；每次預覽建立新檢視，不沿用舊月份。確認核對整個 Project，取消／失敗／無變更不增加歷史。

createStateEditSession 提供 getInvestmentImpact 與 changedInvestmentMonths／firstInvestmentChangedMonth；只讀取既有前後快照，依指定月複製資產、支出、貸款、假設、重估與交易流，不建立第二套計算或保存全部月份大型明細。零比例或零持有值新增來源仍有狀態差異。九項財務與完整期間現金／淨值沿用既有 session。

InvestmentWorkspace 從目前人生／月份快照呈現持有值、本金轉換／費用、非現金重估、支出基準／實際流、利率／月付／剩餘期數，以及有效／結束假設與來源定位。新增投資／環境時間軸軌道，移月先預覽；共享 SVG 圖層與熱點疊於 Pixi 或 SVG 底圖，文字狀態及回顧共用同一來源名稱。完整持續演出仍由 #51 承接。

## 現行選型與後續擴充
Studio目前以React state與共用月份管理工作，財務engine依明確階段處理事件，尚非原提案的完整Registry／Handler外掛接口。這不影響目前單一模型的已驗證數字；#92加入週期能力時按階段抽出對應純handler／共用處理，保持同月順序、原始參數與固定算例，不建立第二套引擎或為套件名稱重寫。播放目前沒有完整逐事件暫停佇列，#50／#51的控制層須從快照與事件來源讀取，不能在演出中重算或寫財務。

## 危機候選（#50）
`gap-decision.ts` 以完整事件清單接既有 changeEvents／forkScenario／parseProject／simulate，不複製財務公式。expenseChange 沿用既有基準月額變更階段、來源追蹤與通膨覆寫規則，和租金／退休預算共用同月目標互斥。工作室草稿可組合各既有編輯器，最後只向真實 Project 提交一次完整候選；中途不寫 DB。播放只讀月末快照的非負→負邊界。完整語意見[危機契約](CASH_GAP_CONTRACT.md)。

## #91 呈現層草稿與時間
`setup-draft.ts`只保存頁面原始字串／ID／展開／來源，經既有ProfileSchema、createLifeProject及parseProject生成候選，沒有新Project格式或金融公式。`age-month.ts`只換算歲月與既有月索引，MonthInput供全部主月份表單與時間軸共用；提交仍接原始全期間session。三模式／DB／history／revision與鎖定均不變。

## 事件到達與唯讀回看
presentation/event-arrival從完整orderEvents排序及當月Snapshot建立深複製投影，eventArrivals只接受同範圍／速度連續播放前進一月；eventsAtMonth供明確手動回看。播放器到達卡牌月先停鐘，再由EventArrival逐張呈現參數與當月全部金流，無中間財務過帳。比較保留scenarioId，不以eventId跨人生去重。首次缺口優先沿用既有入口，不疊模態；後續可手動回看。回看身份綁定Project、範圍與月份，狀態不入Project、revision或history；編輯、匯入與切換使舊狀態失效。此批尚不包含完整逐事件動畫、拖入或真正週期功能。

事件區域由presentation/event-scene對全部LifeEvent型別投影；EventScene用原始Snapshot與明確來源金流繪製圈選及方向，不import或調用變更manager。卡牌直接流保留全表索引與金額，sourceKind=event及sourceId需同時符合；負現金、資產重估與非直接流不另行估計。逐筆／重播僅React視覺索引，有限CSS動畫與reduce不影響月份或保存。

新卡拖放盤共用eventCatalog，編輯時間軸以目前手勢token及Scenario物件身份辨識來源，切換／變更後舊手勢失效。timeline-drop只換算與驗證目標月；page.add以current=目標月-1重用原工廠，仍進入原編輯器及完整候選session。鍵盤選卡／年齡月份走同一路徑，不直接提交事件。收合盤不建立內部表單，避免影響既有時間定位與鍵盤；焦點進入新卡參數時暫停播放。

## #92週期核心與日期排程

[週期契約](RECURRING_CONTRACT.md)定義三類卡牌、原始重複參數、引用／實際到期有效期、容量與同月階段。cycle-schedule只驗原始日期並產生有界月份／原次序索引：單月查詢O(1)，列表至多864筆，不展開events或寫金流。三類strict週期事件與cycle／flow定義、建立依賴、實際最後到期的來源期間及明確終止已接resolveState與simulate。C01–C08全部由生產adapter跑原expected；快照recurringPlans只列已建立／已過帳及當月已生效終止，完整未來排程另由cycles投影。investmentMovement共用單次與定期本金轉換，fee沿用同一engine處理，舊35類結果保持。三張表單、逐月預覽、來源總覽與到期回看已接；可視月份週期／長約軌道及聯合驗收仍待續，不宣稱完整產品完成。


週期操作層由recurring-form解析明確參數／組合候選，RecurringEventEditor使用原event-preview session；getRecurringImpact及recurringSchedules返回隔離的快照與排程投影，不另算財務。RecurringWorkspace只讀當月recurringPlans，未來終止另外標記。危機共用同一表單且只套入外層候選；最終提交仍由完整危機session驗證。source-names只建立財務定義名稱，來源事件名稱獨立查詢。

event-arrival與event-scene只在當月快照確認真實到期時接受建立月不同的原卡，顯示postedCount為原次序；建立＋首次同月去重。原始事件資料不改寫，回看不增history。38類目錄、拖入與鍵盤入口共用編輯分派。
