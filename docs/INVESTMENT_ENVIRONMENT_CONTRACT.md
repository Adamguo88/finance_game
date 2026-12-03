# 投資與環境假設契約（#49）
2026-12-03。依[PC事件契約](PC_EVENT_CONTRACT.md) C17–C21及[NEXT_PHASE](NEXT_PHASE.md)，接續已發布的#48。八類事件核心已由 `949c1a3` 實作，八卡／總覽／完整預覽與三桌面聯合產品流程已接入；發布結果見[投資驗收](INVESTMENT_PC_ACCEPTANCE.md)。單一模型／引擎／工作室，無行情、隨機市場、稅制、保證收益或自動借款。

## 原始輸入與精度
金額仍為整數TWD分，0..MAX_MONEY；ID／名稱／共同封套、全期間驗證、2MB／20人生／100事件／1000歷史及各類120定義上限沿用現有規則。不建立單位數、股價、匯率或第二份資產總值；投資以明確持有價值記帳。比例為整數ppm，1%=10000ppm，月比例範圍−1000000..1000000（−100%..+100%）；這是本模型輸入界限，不代表市場預測。名目年利率沿用0..300000ppm。

下表七類事件及後述 assumptionEnd 皆含id、month、sequence、dependsOn及strict payload；未知欄位拒絕。month=1..H，區間[start,end)，endMonth=null表示H+1，月0只記期初。

| type | payload | 語意 |
|---|---|---|
| investmentStart | assetId,name | 建立零持有值、kind=investment的新資產來源；金流須另外明確投入，不自動給定本金 |
| investmentTransfer | assetId,direction:in/out,amount,fee | amount>0，fee可明確0；只指定當月有效investment，投入／贖回資產價值及現金反向移動 |
| investmentReturn | assetId,monthlyRatePpm,endMonth | 指定investment的月報酬假設；只重估月初已有的持有值 |
| expenseInflation | expenseIds,monthlyRatePpm,endMonth | 1..120個不重複明確支出ID，只調整指定有效來源，不按名稱自動加入其他支出 |
| loanRateChange | liabilityId,annualRatePpm | 僅指定既有variable amortizing貸款；生效後持續至下一設定或結清，不改固定利率／static負債 |
| assetRevalue | assetId,value | 指定既有非investment資產的單次新價，可明確0；不產生現金流 |
| assetGrowth | assetId,monthlyRatePpm,endMonth | 指定既有非investment資產的月價值假設；投資資產統一使用investmentReturn，避免兩條報酬路徑 |

初始投資可用現有AssetSchema的investment與openingValue。新投資帳戶用investmentStart，在同月以明確依賴的investmentTransfer投入；零持有與全額贖回不刪來源，後續可再投入。資產出售仍用sellAsset，且停止後的來源不可再投入／贖回；費用另列，不從贖回amount中偷偷減少資產扣減。

## 月度順序與公式
1. 階段0建立來源、設定比例／新價／可變利率及既有明確預算。以當月全部明確設定的expenseId集合判定優先序，不受陣列位置或sequence先後影響。
2. 在階段1利息之前，對當月有效且月初已持有的資產套當月有效報酬／成長；僅重估期初持有值，之後階段2的新投入不享當月報酬，贖回可使用本次已重估持有值。單次assetRevalue亦於此處生效。
3. 月通膨以目前正常基準月額乘因子，逐月取分後成為下一月基準。當月有rentChange、退休／再就業budgetChanges，或當月明確建立來源的原始金額時，該來源本月不再乘因子；下月繼續從新基準套用。不自動改未選租金、家庭分段、保費或收入；明確選定的家庭分段／保費可被調整，快照與實際flow須一致。
4. 可變利率先更新，以當月期初未償本金、含本月的實際剩餘期數，沿原loanPayment精確公式重算月付。尚未到第一付款月不累息；新率保存到首次付款再用，期數不提前消耗。已自然清償／結清貸款拒絕；同月新借／再融資不能再改率。部分提前還本仍在常規款之後，使用新率及明選模式；同月全清的到期利息按新率算一次，不再扣常規款。
5. investmentTransfer在階段2的資產／投資轉換類執行，ready依賴優先，其次原sequence；投入與贖回同類，可明確依序多筆，但每筆贖回須<=當時持有值，不能依後一筆投入補足先前超額贖回。現金不足仍記缺口，不自動融資。其餘收支與貸款階段不變。

所有比例以BigInt有理數計算：newValue=roundHalfUp(oldValue*(1000000+rate)/1000000)，valuationGain=newValue−oldValue。先取非負新價再求差額，不對負delta另行取整；1分×0.5仍1分，收益差0。通膨亦逐月取非負基準新額。−100%可將持有／月額歸0，之後乘因子不自動恢復；明確投入／新價／預算可重新建立非零值。每次中間金額及彙總都驗safe integer，溢出拒絕整份候選。

## 現金、來源及快照
投入：cash−amount−fee、asset+amount；贖回：cash+amount−fee、asset−amount。本金使用investmentTransfer flow，fee使用fee flow，兩者保留event.id及assetId；本金不增加income／expenses；交易費用沿用既有fee規則計入總支出，並以fee flow獨立辨識，不與持續生活費混合。報酬／重估只改asset及netWorth，沒有cash flow。netWorth=cash+assets−debt，sum(flows.amount)=cashFlow持續成立。

Snapshot沿用effects，新增kind=investmentReturn／assetGrowth／assetRevalue（sourceId為假設或重估event.id、entityId為assetId、amount為當月delta）；新增assumptions索引，以假設event.id為key，值為{type,targets:string[],monthlyRatePpm,startMonth,endMonth,active,endedByEventId}，type僅investmentReturn／expenseInflation／assetGrowth。索引只放截至當月已建立的假設，結束後保留inactive及來源；未生效不預先顯示。月0assumptions為空。不把未實現收益變成收入或可用現金，不把假設寫回Profile。來源資產的value、有效支出的基準／實際flow、貸款的annualRatePpm／月付／剩餘期數均由同一simulate提供；世界／回顧／比較只消費快照。零報酬假設仍可辨識來源，過期假設不繼續套因子。

## 有效期、衝突與引用
- 報酬／成長／通膨期間的開始與每個有效月均須落在指定來源有效期內。來源未建立、已售出、已終止或假設跨越其終點均拒絕；未來出售／終止時須在完整候選明確縮短或移除相關假設，不靜默截斷。null終點按目前H+1驗證。
- 同資產的報酬／成長區間不得重疊；單次新價月不得與成長區間重疊，即使0比例／相同值也拒絕。新建／新購資產的同月不得重估或套報酬，次月才可。同資產同月兩次assetRevalue拒絕；同資產出售當月不可再重估；假設有效終點須不晚於出售月，出售本身仍按明確售價計金流。
- 同支出被不同通膨事件選取時，其期間不得重疊；不重疊的後一假設從當時基準接續。單一通膨事件若重指定產生重複ID則拒絕。同貸同月兩次loanRateChange拒絕，不能靠依賴覆寫；未選貸款不變。
- 同月使用investmentStart新來源須明確依賴，仍驗不存在／未來／循環／階段依賴；不因選了來源自動插入依賴。
- getReferences逐項列出assetId、liabilityId及expenseIds的欄位／索引。刪除來源、改期間、重新指定引用須一次驗完整Project及所有history；不自動連鎖刪卡、丟棄依賴或把未知來源換成第一項。
- 分支深拷貝全部排程；初始與<=forkMonth payload（含假設endMonth）鎖定。子方案要改已鎖定且仍有效的假設，不能覆寫過去卡牌；第一批提供獨立未來終止既有假設的操作（見下節），原方案及原始假設不變。

## 未來終止既有假設
新增獨立assumptionEnd事件，payload={assumptionEventId}，只可指向investmentReturn／expenseInflation／assetGrowth事件。終止月必須晚於建立月且早於自然有效終點，最多一次；當月起不再套因子，已發生重估及基準不回復、不退款。它是第八類事件，phase0，保留明確依賴／來源；後續新假設可從終止月起相接。指向整張expenseInflation時同時終止該卡明確選定的所有來源，不假裝可部分終止；部分改動須預先拆成獨立假設卡。分支可新增>forkMonth的終止，再新增相接假設，保持原卡及父方案不變。刪除假設但仍有assumptionEnd／dependsOn引用時須明確處理。

## 固定數值與驗收閘門
保留[原八組JSON expected](fixtures/pc-event-contract.json)，逐項接真正simulate adapter：投入期初報酬、贖回非收入、−10%、−100%、1分負報酬取整、明確預算優先的通膨、可變利率重算及資產單次重估。不能用參考runner或更改expected代替生產實作。

新增邊界含新帳戶同月投入與缺依賴拒絕、零費用、超額贖回／順序、−100%後再投入、比例／整數／期間／容量／溢出、重疊假設／新購同月拒絕、固定／清償／尚未首付貸款、家庭分段／保費通膨與明確預算、assumptionEnd同月相接及分支鎖定。確認取消／失敗／過期／no-op不改工作或DB，成功一筆history，JSON／IndexedDB完整還原。

交付順序：同一模型／引用／精確核心及生產adapter → 八類卡牌與完整期間預覽、投資／假設總覽及來源世界／回顧 → 三桌面初始化／投入贖回／假設／終止／播放回溯／分支比較／保存聯測與一次發布。未通過本地必要驗證及同SHA CI／Pages，不結案#49或接#50；真人、多瀏覽器及硬體證據分列，#24／#6保持開啟。


## 生產與產品驗收
八類 strict 事件由同一 resolveState／simulate 計算，原八組固定 expected 的生產轉接與原二十六事件回歸保留。#89 八卡及完整工作室流程、#90 三桌面聯測使用真實表單，不以 JSON 匯入代替產品建立。固定數字、取消／錯誤保護、分支及發布結果見[投資 PC 驗收](INVESTMENT_PC_ACCEPTANCE.md)；真人、多瀏覽器與硬體仍未因此完成。
