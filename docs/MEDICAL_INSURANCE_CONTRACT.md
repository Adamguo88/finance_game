# 醫療、意外與保險契約
2026-12-02，#48；前置#47已發布1709f0c。依C14–C16，直接main、單一模型／引擎／工作室、保留人生分支。此文件先於實作定義規則，不能代替產品交付。

## 四類strict事件
皆有既有id／month／sequence／dependsOn。
- policyStart：policyId、name、endMonth（不含終止月，null至H+1）、coveredKinds（medical／accident，1–2個不重複）、deductible（每筆損失免賠）、shareBps（0–10000）、cap（全期間總額度）、premium {expenseId,name,amount}（明確每月保費，0為使用者明示假設）。本事件月起有效並開始付費。
- policyEnd：policyId，從本月起停止保障與其保費；不改原payload，不退已付／未給付核定額，不重置額度。不可同月起保又終止。
- medicalLoss：lossId、name、kind（medical／accident）、amount（全額損失）、excluded（明確排除額，0至amount）、policyId（明確無保障用null）。每筆只指定一份保障，不自動協調多保單。amount=0可表達明確零損失；無隨機事故、法規／核保或未填條款推論。
- claimPayment：flowId、name、lossId、amount（正值），指定已發生損失的實際入現金；每次給付有獨立ID，可分期，但累積不得超過核定額。相同flowId／事件ID重複拒絕。

金額皆整數TWD分，不修改現有貸款公式。新policy／loss／premium expense／payment flow各有穩定實體ID，跨種類不得重複；每類含巢狀定義最多120，事件100／人生、history1000、完整JSON2MB等既有上限保留。沒有新增初始保單欄位、版本分派或遷移。

## 期間、引用及同月順序
月0只記期初，所有新事件月1至H=(90-age)*12；endMonth若非null須>start且<=H+1。同月起保先有效、終止月無效；指定不存在、尚未生效、已終止的policy拒絕（可明選無保障來安排未保損失）。保障存在且有效但不涵蓋kind時，損失仍全額支出、核定0，明示不涵蓋類型。

policyStart／policyEnd在階段0。medicalLoss／claimPayment在階段2與原一次支出同類優先序4：依賴優先，ready事件按sequence／ID；同月新policy的損失須明確依賴policy建立事件，同月給付須明確依賴loss事件。先核定並保留額度，才可給付；較低sequence的獨立ready損失優先保留，依賴不以UUID猜測。原二十二事件的相對順序與數字保留。

保費是獨立premium支出來源，在階段3按有效月份付一次，保障結束自動停止此明確連結保費，不停其他保費／生活費；不能用獨立expenseEnd提前結束連結保費，請終止保障。既有退休預算可明確調整該支出金額（包含0），不暗改保障／額度；總覽須分列宣告保費、當月實際保費及已付保費。沒有連結的其他premium支出不視為保障。給付可晚於保障結束，只要原損失在保障有效時核定且在人生期間內。

getReferences列policyEnd／medicalLoss的policy及claimPayment的loss；reassignReferences可逐筆明選替代，但不能改policyId／lossId等定義身份。刪除仍被引用的保障／損失拒絕，不連鎖刪除給付。current及history、完整候選／數值、封存預覽／來源身份、取消／失敗／no-op、原子重指定與分支鎖定共用現有管理器；<=forkMonth事件與初始資料不能改寫。

## 核定、額度及現金
有效且涵蓋類型時：eligible=max(0,amount−excluded−deductible)；scaled=round-half-up(eligible×shareBps／10000)，BigInt正值有理數取整；approved=min(remainingCap,scaled)。無保障或類型不涵蓋時approved=0。核定當下remainingCap扣approved，reserved累積approved；之後給付不再次扣額度、不釋回未付核定，不按年自動重置，不新增應收資產。

損失月以category=expense記全額amount，expenses包含此損失；excluded／免賠不從實際損失支出扣除。給付category=claim、source=給付事件、entity=flowId，增加當月總收入及cash（不是薪資，不影響employed），不沖減原月損失。保費按expense來源記錄。無自動給付／融資，負現金保留顯示缺口。每筆及運算中現金均驗安全範圍，未給付approved只顯示待收核定，不算assets／cash／netWorth。

Snapshot.insurance分列逐保單name／有效期／類型／免賠／分攤／cap／remainingCap／reserved／宣告及當月保費／已付保費／來源，逐損失gross／excluded／核定原因／approved／paid／outstanding及最後給付事件；月0與之前月份不洩漏未來損失／終止／給付。預覽需涵蓋零金額的保障／核定狀態差異。

## 先定固定數字（全部為分）
| 例 | 明確輸入 | 生產expected |
|---|---|---|
| 原loss-deferred-claim | 月1 loss10000000、excluded2000000、deductible1000000、share8000、cap5000000、premium100000，月2給5000000 | approved5000000；cashFlow[−10100000,4900000]；remainingCap0；月1不新增資產 |
| 原reserve-cap-before-payment | cap5000000，兩筆eligible3000000／4000000，share10000，未給付 | approved[3000000,2000000]；remaining0；outstanding合計5000000；cash不先加核定額 |
| 分期與終止後給付 | 上例第一筆核定3000000，月2保單終止，月2給1000000、月3給2000000，premium100000 | 月1cashFlow−3100000；月2+1000000；月3+2000000，月2／3不付保費；paid3000000／outstanding0 |
| 無保障損失 | amount10000000、excluded2000000、policy=null | cashFlow−10000000、approved0、assets0、debt0；不自動給付／借款 |
| 類型不涵蓋 | policy只medical，loss.kind=accident、amount100、premium1 | approved0，當月cashFlow−101，仍全額記損失 |
| 半分取整 | amount1、excluded0、deductible0、share5000、cap1、premium0 | approved1、給付前cashFlow−1；同月明確給1後cashFlow0；不變浮點近似 |
| 有效終點 | policy月1起end3、premium100；月2損失1000、cap1000、share10000 | 月1−100、月2−1100；月3保費0，月3新損失不可引用已結束policy，既有核定仍可給付 |
| 明確零保費／損失 | premium0、amount0、excluded0 | 財務無差異，保障／loss快照仍存在；0核定不可給正給付 |

必驗同月依賴／順序與多損失額度、重複／超額／過早給付、終止月／最後月H、沒有保障及類型排除、排除大於損失、0／100%／1分取整、非整數／上限／溢出、錯類／不存在／跨種ID、引用原子重指定、history獨立驗證及分支／JSON／IndexedDB不覆寫。

## 交付順序及產品完成閘門
A（#85）：四類模型／生命週期／引用、同一引擎核定／保留／實際金流與原兩組JSON expected的真正simulate adapter；保留原二十二類回歸。B（#86）：四卡及醫療／保障總覽，共用工作室、完整期間九項財務／選定月保障與核定前後差異、取消／確認、時間軸移月預覽、來源回顧／場景入口及保存。C（#87）：三桌面真實初始化→保障→明確損失→延後／分期給付→預覽取消／套用→播放回溯→分支比較→JSON／IndexedDB、鍵鼠與錯誤／上限，集中一次發布核對同SHA validate／deploy，回填#24。

A的模型／計算與JSON可用不代表B／C產品交付，不單獨發布未完成介面。全部已納入能力及發布完成才結案#48接#49；真人、其他瀏覽器、硬體／效能及正式站人工流程分列，#24／#6保持開啟，#25不提前。無後端、AI或3D；完整持續世界演出仍屬#51。

## #85核心交付邊界
四類strict事件、保障／保費期間及原子引用、同一simulate核定／額度保留／損失／實際給付已實作。原兩組JSON expected由真正生產adapter核對；507單元／74 E2E、typecheck及正式build通過，見[VALIDATION](VALIDATION.md)。#86四卡／醫療保障總覽及#87三桌面表單聯合驗收亦已完成；核心批次未單獨發布，累積完整產品一次發布5566350。

## #86／#87產品流程
四卡、醫療保障總覽／世界入口、完整預覽／時間軸／來源與保存已接同一工作室；三桌面真實初始化／保障／損失／分期給付分支／還原聯測通過，見[MEDICAL_PC_ACCEPTANCE](MEDICAL_PC_ACCEPTANCE.md)。526單元／85 E2E、typecheck及正式build通過，[release 46911558606](https://github.com/Adamguo88/finance_game/actions/runs/46911558606)對main `55663502e7917fe85e4ac0cb901085f7f0bed3c2`的validate（143568108408）及deploy（143570909107）均completed/success，#48結案接#49。
