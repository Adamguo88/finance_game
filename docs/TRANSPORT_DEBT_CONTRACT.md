# 交通、資產處分與負債事件契約
更新：2026-12-02（Asia/Taipei）。#46，承接PC_EVENT_CONTRACT的C01車輛及C09–C12；家庭#45已由main 7a0e17e成功發布。六類生產金流已於#79接入同一simulate；卡牌／車庫與聯合驗收仍依#80／#81。

## 範圍與資料
在現有單一EventSchema／simulate／工作室擴充六類事件，不建立版本路由、遷移或另一個存檔。原十四類合法輸入的固定數字保留。Profile.version／Scenario.revision仍只是修訂計數。TWD整數分，利率沿用annualRatePpm，Schedule、loanPayment及half-up取整沿用現行公式；既有2MB／20人生／100事件／1000歷史及每種實體含嵌套120筆上限保留。

所有事件沿用`id,month,sequence,dependsOn`。新實體ID由草稿建立時產生，編輯保留ID；名稱不可當引用鍵。下表money為0..MAX_MONEY整數，positiveMoney為正值；Schedule沿用現有欄位，firstPaymentMonth不得早於建立月。

| 事件 | 明確payload | 行為 |
|---|---|---|
| buyVehicle | assetId,name,price:positiveMoney,downPayment:money,fee:money,loan:null或`{liabilityId,name,annualRatePpm,rateMode,firstPaymentMonth,termMonths}`,holdingExpense:null或`{expenseId,name,amount,endMonth}` | 資產kind=vehicle，帳面值=price；本金=price-downPayment，不能包含費用或因缺口多借。全額自付時loan須null，否則須明確提供貸款；持有費從購買月起、endMonth不含。可買多輛不同ID；不自動停租、推測油費或折舊 |
| sellAsset | assetId,price:money,fee:money,settlements:`[{liabilityId,fee}]`,stopExpenseIds | 出售已持有資產，移除當月起帳面值，售價不當收入。settlements必須精確涵蓋該資產全部仍有餘額的擔保負債，每筆本金／應付利息／費用明確結清，不可混入無關負債。只停明選且有效的holding支出，不由名稱猜關聯；未選者繼續，生活／租金不由本卡停止 |
| borrow | liabilityId,name,principal:positiveMoney,securedAssetId:null或既有assetId,schedule:Schedule | 明確新增分期借款，現金及負債各+本金，淨資產不增加。擔保資產須存在且當月持有；同月建立須明確依賴。首付前不累息。新借款必有分期排程，初始static負債仍保留 |
| loanPayoff | liabilityId,fee:money | 常規付款前支付全部本金+當月應付利息+費用；零餘額／已結清拒絕。初始static負債可全清，利息為0。首付款月之前全清亦無利息 |
| loanPrepay | liabilityId,principal:positiveMoney,fee:money,mode:`keepPayment/recast/balanceOnly` | 常規款後額外還本金，不可超過當時剩餘本金。分期貸只能keepPayment或recast；static只能balanceOnly。不改其他貸款。額外本金等於餘額時可結清，但不得當月再另全清 |
| refinance | liabilityId,newLoan:`{liabilityId,name,principal:positiveMoney,annualRatePpm,rateMode,firstPaymentMonth,termMonths}`,fee:money | 常規款前結清舊本金及當月利息，新貸明確借入；新首付最早下月，費用獨立支付、不默默併入本金。新本金可與舊本金不同，差額為明確現金流。新貸承接原擔保資產，本卡不變更擔保；舊貸可為static |

settlements與stopExpenseIds各最多120筆且不得重複。holdingExpense endMonth為null或購買月之後至H+1；不自動停已存在的其他支出。資產出售可處理初始other/property/vehicle/investment及事件建立資產，不只車輛；售價可為0，保留真實缺口。未持有、已售或同月剛購入的資產不可出售；不隱式銷毀擔保負債。車輛重估、折舊假設依#49，隨機市價、外部車價／銀行服務不納入。

## 同月階段、利息與取整
0. 延續家庭／來源啟閉及明確參數變更；原始引用與完整候選先驗證。
1. 對月初尚有餘額且已達firstPaymentMonth的分期貸，以月初本金計一次完整月利息。未到首付月及static不計息。
2. ready事件的類別順序為一次收入／borrow → sellAsset及連帶結清 → loanPayoff／refinance → buyHouse／buyVehicle → 一次成本。先遵守結構依賴，再按類別、sequence；重複sequence、循環／未來依賴拒絕。refinance在本類操作內明確先清舊再借新，不能靠借款分類重排內部結清。
3. 依有效期間入帳經常收支及家庭分段；已明確停止的持有費當月不再扣。
4. 新借款若本月首付，算一次完整月利息；合併階段1利息，未結清貸款依排程扣常規本息，再處理loanPrepay。同月全清／出售結清／再融資過的舊貸不得再扣常規款。新買／新借貸款不可同月被全清／部分還款／再融資；不同實體可並存。
5. 記錄月末分項／彙總、來源及缺口。現金可負，不自動借款，不推測違約或每日流動性。

同筆貸款同月最多一個處分：出售結清、全清、再融資、部分提前還本互斥。多筆獨立貸款可同月操作。部分還本前該月常規款若已付清餘額，候選拒絕，不吞掉額外付款。未到首付月時regular=0、remainingTerm不減，仍可對既有貸款部分還本；firstPaymentMonth不變，重算後的新月付於下一個排程付款月使用。

keepPayment維持既有排程月付，依新餘額逐期以整數分利息／末期實付模擬求實際剩餘期數，不用浮點對數估計；最多原剩餘期數，最後一期實際清餘額。recast以常規款後剩餘本金及原剩餘期數重算下一付款月月付；不得把本月常規款以新月付重算。零餘額時後續付款為0。balanceOnly只減static本金、不製造排程。

## 摘要、來源與不變量
- sale、principalDraw、principalRepay、assetPurchase與fee分列flows；借款／賣資產不是income，本金不是expenses。fee計expenses一次，interest另列interest及payment；payment含當月所有常規／結清／額外還本的本金與利息，不含fee。現金變化等於flows總和，netWorth=cash+assets-debt。
- 以entityId識別目標，操作flows的sourceId指實際執行事件，originEventId保留原建立事件。清償不改寫舊來源；liability快照補當月剩餘期數／排程月付等派生資訊，以展示縮期／重算，不寫回原Schedule。
- 資產售出及貸款結清保留索引與原始輸入，當月起active=false、餘額／價值為0；ownsHome只看仍持有的property。快照只反映已生效狀態，不能將未來出售／還款洩漏到以前月份。
- getReferences須涵蓋出售資產、每筆結清負債、停止持有費、借款擔保、還款與再融資舊貸、新貸擔保及dependsOn。移除／改期建立事件時，一次候選完整檢查所有下游引用；不自動刪事件、合併同名來源或隱式解除擔保。
- 參照有效期按資產出售、貸款處分及來源終止重驗；未來可變餘額等財務可行性仍須完整simulate，不靠schema猜部分還款金額。事件數／歷史／2MB及數值安全範圍超限拒絕，不裁剪。
- fork深拷貝全部排程；初始資料及<=forkMonth完整payload鎖定，包括新車貸／持有費／出售結清陣列。新增未來操作可處分已鎖定來源；不能修改來源的未來巢狀欄位規避鎖定。預覽取消／過期不寫工作或DB，成功只新增一筆history，確認後仍須另存。

## 固定參考數字（分）
下列前五組沿用pc-event-contract.json，expected不得改以遷就生產實作；annualBps參考輸入轉生產annualRatePpm時乘100。現有獨立reference runner不是生產engine。B階段必須另寫adapter呼叫真正simulate、逐項比對。

| 案例 | 輸入 | 固定expected |
|---|---|---|
| vehicle-holding-cost | 現金20000000；價10000000、自付4000000、fee100000；零息60期當月首付，月費200000 | cash15600000、asset10000000、debt5900000、payment100000、netWorth19700000 |
| sale-with-settlement | cash5000000、book20000000、售18000000、fee200000；本金10000000、年12%、已到首付月 | cash12700000、asset0、debt0、interest100000、netWorth12700000；現金淨+7700000，舊常規款0 |
| partial-prepay-keep-payment | 零息本金1000000、10期，當月常規100000後額外300000 | balance600000、cashOut400000、nextPayment100000、remainingTerm6 |
| partial-prepay-recast | 同上，選recast | balance600000、cashOut400000、nextPayment66667、remainingTerm9 |
| refinance-starts-next-month | 舊本金1000000、年12%；新本金1000000，下月首付、fee5000 | cashChange−15000、debt1000000、interest10000、oldRegularPayment0 |
| borrow-before-first | 本月明借10000000、零息10期、下月首付 | cashChange10000000、debt10000000、income0、payment0、interest0、netWorth變化0 |
| full-payoff | cash2000000、舊本金1000000、年12%、本月已到首付、fee5000 | cash985000、debt0、payment1010000、interest10000、expenses5000；舊常規款0 |
| static-partial | cash2000000、static本金1000000、額外300000、fee5000、balanceOnly | cash1695000、debt700000、payment300000、interest0、expenses5000 |
| deficient-sale | cash0、book2000000、售500000、fee10000、static擔保債1000000，明確全清 | cash−510000、asset0、debt0、gap=true；無新借款 |
| pre-first-recast | 舊零息本金1000000、10期、下月首付；本月額外300000、fee0 | payment300000、interest0、balance700000、remainingTerm10、下次月付70000 |

必補邊界：同月購售／新借後處分、未持有／重複出售、漏結清／無關擔保、已自然還清、重複處分、提前本金超額或0、無效模式、固定利率不被改寫、首付前／當月利息、最後一期與1分取整、相依循環／重複sequence、停止費用與expenseEnd衝突、非法快照上限、改期／刪除與父子／history／保存。

## 產品垂直流程與交付
六卡進同一事件庫，明示資產／貸款及獨立名稱／ID；sale逐筆選擔保負債與費用，prepay先選模式，refinance展示舊結清、新借入與費用。預覽完整期間現金／資產／負債／本息及來源，提供取消／確認與未儲存狀態；時間軸移動須走預覽，分支過去鎖定。不得用純JSON匯入代替表單驗收。

車庫顯示當月真正持有車輛、持有成本及相關貸款，出售後保留來源回顧；財務小屋顯示每筆貸款月付／剩餘期數與還款操作，不能因#51後續整合而省略本群畫面。SVG／Pixi同一Snapshot，鍵鼠／Escape／三桌面及既有響應式回歸，音效／動畫不算財務。#50危機決策可引用這些明確操作，不自動產生融資。

執行#78（A）模型／引用與原子管理 → #79（B）同一引擎六事件與生產adapter → #80（C）六卡／車庫／貸款場景／時間軸／回顧／保存 → #81（D）聯合PC驗收與一次批次發布。A先驗模型／引用；B尚未提供handler時，simulate必須明確拒絕新類型，不能默默忽略或讓匯入寫入無法重播資料。全部納入能力通過並發布才結案#46接#47。建立子議題或參考算例通過不能當作產品完成；真人／目標瀏覽器／硬體未測結果分列，#24／#6／#25既有閘門保留。

## #78模型交付邊界
六類strict schema已併入唯一union，資產／負債／持有費定義、明確終點、原子引用重指定、再融資擔保鏈及階段／同月處分約束已實作。validateSaleSettlements檢查傳入的實際餘額集合；完整集合與自然還清必須由#79在實際出售點傳入餘額，不能以原本金或預估排程代替。其他數值可行性（例如常規後剩餘本金）同樣在#79執行。

此為#78交付時的暫時保護：當時simulate拒絕交通新事件，不讓無handler資料進工作或存檔。#79已以通過固定數字的真實handler移除保護，current／history完整重播及JSON／IndexedDB保存接同一核心，原十四類數字保留。新Loan快照提供剩餘期數／排程月付／擔保及最後操作；世界不將車貸當房貸。累積至#80可用卡牌／場景與#81聯合驗收的完整產品批次才發布一次。

## #80／#81產品驗收
六卡、車庫／逐貸操作、完整預覽／時間軸／回顧與保存已接同一工作室。405單元、61 E2E、typecheck及正式build通過；三桌面逐一從精靈以真實六卡完成售車分支與再融資／全清往返，見[聯合驗收](TRANSPORT_PC_ACCEPTANCE.md)。本批[release 46896028657](https://github.com/Adamguo88/finance_game/actions/runs/46896028657)對main `25c7573c78ca53c761f417b5e5046093658d1d17`的validate（143512542349）及deploy（143517025865）均completed/success，#46交付後接#47；真人／跨瀏覽器／硬體仍分列。
