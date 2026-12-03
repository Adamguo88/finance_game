# 最新驗證紀錄
更新：2026-12-02（Asia/Taipei），Codex Cloud Linux shell。

## 本批：醫療四卡／總覽及PC聯合驗收（#86／#87）
- 526單元（26檔）、typecheck及正式build通過；新增19表單測試、8介面E2E及3三桌面聯合E2E。四卡接同一工作室，明確條款／保費、全額損失與實際給付，不代填；新增／無修改編輯／移除、原順序／穩定ID保留，無保障與真實ID「none」分開，取消／錯誤／過期不覆寫。
- 保障總覽、醫療世界入口與共享圖層、完整期間九項財務／指定月保障與核定前後比較、時間軸移月預覽、來源回顧及保存已接。已檢視1280世界／總覽；三桌面各自從五步初始化以真實四卡完成保障→損失→預覽取消／套用→播放回溯→分支終止保障／分期給付→比較→JSON／IndexedDB還原，無pageerror及頁面橫向溢位。
- 固定現金（元）：月1 119,000、損失月2 38,000（核定50,000仍待收，資產不加）；分支月3收20,000並終止保障→78,000、月4再收30,000→128,000。原人生月4 76,000、2事件／2歷史保留，分支5事件／3歷史及過去鎖定。超額／重複／同月缺依賴／非法history、保障結束後收款、原子來源／取消／no-op及期末禁用回歸。
- 同份正式out完整85／85 Chromium E2E通過（5.5分鐘），矩陣見[MEDICAL_PC_ACCEPTANCE](MEDICAL_PC_ACCEPTANCE.md)。原數值及公式未變。
- 完整產品本批集中同步，以GH_TOKEN自主dispatch一次（204）；[release 46911558606](https://github.com/Adamguo88/finance_game/actions/runs/46911558606)對main `55663502e7917fe85e4ac0cb901085f7f0bed3c2`的validate（143568108408）及deploy（143570909107）均completed/success，#48／#86／#87已交付，接#49。正式Pages HTTP抽查仍遭代理CONNECT 403，未取得頁面內容。後續純文件證據不另跑發布。真人／其他瀏覽器／作業系統、硬體效能與正式站人工流程仍未測，#24／#6開啟、#25不提前。

## 先前：醫療保障契約與生產核心（#85）
- 507單元（25檔）、typecheck及正式build通過；新增48真實生產／邊界測試，原loss-deferred-claim及reserve-cap-before-payment的JSON expected由真正simulate adapter逐項核對，未修改原expected或以reference runner代替。
- 單一EventSchema加入四strict事件及policy／loss／連結premium／claim flow身份；保障有效期、同月建立依賴、原子引用重指定及history獨立驗證共用原管理器。核定依ready sequence保留額度，分期／延後給付不釋回cap，未給付不當cash／assets，原二十二事件回歸保留。
- 固定數字（分）：月1全額損失10000000＋保費100000→cashFlow−10100000；核定5000000仍不入現金／資產，月2實際給5000000−保費100000→4900000；總額度5000000分配兩筆3000000／4000000為3000000／2000000。另驗終止後分期−3100000／+1000000／+2000000、無保障全額損失、類型不涵蓋、1分half-up、H終點／零金額狀態、額度用盡不恢復、其他保費不被停止及長期間運算溢出拒絕。
- 明確退休預算可調整連結保費至0，宣告保費／真正當月保費／累積已付分列，保障cap不被默改。超額／重複／過早給付、錯類／重複／未知欄位／缺欄位／無效history、取消／過期／no-op、父子鎖定及JSON往返通過。
- 同份正式out完整Playwright：74／74通過（4.7分鐘），保留原71流程並新增3項真實醫療核心重播／來源／回溯／IndexedDB、延後給付分支及超額／重複／缺保障／非法history匯入不覆寫。命令：PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium PLAYWRIGHT_BASE_URL=http://127.0.0.1:3121 PLAYWRIGHT_ENTRY_PATH=/finance_game/ npx playwright test --max-failures=1。
- #85核心與JSON／IndexedDB可用不代表#86四卡／醫療保障總覽及#87三桌面表單聯合驗收完成；#48／#24／#6保持開啟。本批核心不單獨跑遠端CI／發布，累積完整產品後一次發布；正式站仍為1709f0c。真人／其他瀏覽器／硬體及正式站人工流程未測。

## 先前：退休兩卡／總覽與PC聯合驗收（#83／#84）
- 459單元（24檔）、typecheck及正式build通過。新增14表單測試及5介面E2E，兩卡以真實表單新增／無修改編輯／移除，逐筆明確停薪、新收入／分類／金額／終點及預算；空陣列只改狀態，空列不代填金額／分類。刪除前列不重置後列輸入或穩定ID，取消／失敗／no-op不寫history或存檔。
- 三桌面1280×800／1440×900／1920×1080各自從五步初始化以真實兩卡完成預覽取消／套用→播放回溯→退休分支再就業→同步比較→來源回顧→JSON及IndexedDB重整還原。固定現金：月2退休115000元、月3為110000元、月4原人生105000元／再就業分支140000元；原1事件／1歷史不變，分支2事件／1歷史及過去鎖定，無pageerror。
- 上方、公園與工作入口共用當月退休總覽，明示狀態／逐來源實際收支及來源定位；兩卡時間軸鍵盤移月先預覽，取消不改工作。新收入選單補明確可及名稱；移除前置退休若遺留再就業則拒絕。三桌面總覽及1280分支畫面已檢視，無頁面橫向溢位，Escape及焦點還原通過。
- 71／71 Chromium E2E通過（4.3分鐘），使用同份正式out；矩陣及命令見[RETIREMENT_PC_ACCEPTANCE](RETIREMENT_PC_ACCEPTANCE.md)。原C13 expected與既有財務／家庭／交通數字保留，未修改公式或引擎分派。
- 本批完整產品集中同步並以GH_TOKEN自主dispatch一次（204）；[release 46903196061](https://github.com/Adamguo88/finance_game/actions/runs/46903196061)對main `1709f0cdab8fe81c6a2048ca68ec872fbf539829`的validate（143538153296）及deploy（143542470137）均completed/success，#47／#83／#84已交付，接#48。正式Pages HTTP抽查仍遭代理CONNECT 403，未取得頁面內容。後續純文件證據提交不另跑發布。真人、其他瀏覽器／作業系統、硬體效能及正式站人工流程仍未測，#24／#6開啟，#25不提前。

## 先前：退休／再就業契約及生產核心（#82）
- 唯一EventSchema增加retirement／reemployment，明確停止收入、新增收入與逐項預算，career狀態不靠年齡或employed推測；原二十事件仍由同一引擎計算，無新公式／版本分派。
- 最終npm test：23檔445項通過，其中40項新增核心測試；原C13 reference JSON expected由真正simulate adapter逐項通過，不改expected或以reference runner代替。契約八組固定數字包括月0–4 cash10000000→12000000→11500000→11000000→14000000分、兼職／退休收入保留、有限期間、失業截斷、最後月／明確0、後續租金設定及負現金不自動借款。
- npm run typecheck及NEXT_PUBLIC_BASE_PATH=/finance_game npm run build通過。同月停薪與調薪／失業衝突、重複終止／預算、錯類／跨類ID、缺欄位／未知欄位、沒有前退休的再就業、上限與無效history拒絕；初始來源／預算原子重指定、取消／過期／no-op、父子鎖定及JSON往返通過。careerMonths另呈現無金額變動的狀態差異。
- 跨功能檢查補正：退休預算調整家庭分段時，最新financial source變成退休事件，家庭月成本原本按origin event篩選會漏計；改為按計畫expenseId／flowId彙總，測試斷言原planId／originEventId保留、當月2100000及次月100000、累積2200000分正確。之後的租金／終止操作也更新已有的lastStateEventId，不洩漏到之前快照。
- 同份正式out完整Playwright：63／63通過（3.7分鐘），保留原61流程並新增2項退休／再就業數字、來源／回顧／回溯與IndexedDB重整還原、人生分支比較及非法current／history匯入不覆寫。命令：PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH=/usr/bin/chromium PLAYWRIGHT_BASE_URL=http://127.0.0.1:3121 PLAYWRIGHT_ENTRY_PATH=/finance_game/ npx playwright test --max-failures=1。
- #82核心與JSON重播可用，#83兩卡／退休總覽、#84三桌面表單聯合驗收及發布尚未完成；#47／#24／#6保持開啟。此批累積至完整產品後一次遠端驗證／發布，沒有單獨觸發CI；正式站仍為已成功部署25c7573。真人、其他瀏覽器、硬體與正式站人工流程不列已測。

## 先前：六卡／車庫與交通PC聯合驗收（#80／#81）
405單元（22檔）、61／61 Chromium E2E（3.4分鐘）、typecheck與正式build通過。新增六卡表單與車庫／逐貸操作、指定月逐貸差異、完整期間預覽；三桌面逐一從精靈以全部六卡完成售車分支／再融資／全清與JSON／IndexedDB還原，固定數字及矩陣見[TRANSPORT_PC_ACCEPTANCE](TRANSPORT_PC_ACCEPTANCE.md)。初始資產移除原子重指定涵蓋交通直接引用；多選原順序保留，無修改不新增history。世界車庫及逐貸畫面已檢視；未宣稱真人、其他瀏覽器、硬體效能或#51完整動畫。本批[release 46896028657](https://github.com/Adamguo88/finance_game/actions/runs/46896028657)對main `25c7573c78ca53c761f417b5e5046093658d1d17`的validate（143512542349）及deploy（143517025865）均completed/success；GH_TOKEN首次自主dispatch返回204，已核對同SHA成功，無重複觸發。正式Pages直接HTTP抽查仍遭代理CONNECT 403，未宣稱正式站人工驗收。後續僅文件證據提交不另跑發布。

## 先前：交通／負債生產金流（#79）
- 最終npm test：21個檔案、388項通過；新增26項真實simulate adapter與數值／邊界測試。原5組C01／C09–C12 fixed expected由生產事件逐項通過，沒有修改JSON expected或使用獨立reference runner代替；契約補充的借款首付前、全清、static部分還本、缺口出售及首付前recast亦有固定斷言。
- typecheck與NEXT_PUBLIC_BASE_PATH=/finance_game正式build通過；同份out完整Playwright：47／47通過（2.7分鐘）。保留原44產品流程，將原1項「未啟用handler拒絕」測試替換成3項真實六類JSON重播／保存、錯誤金額不覆蓋、售車分支隔離與來源、recast下月月付／回溯及IndexedDB還原，不把原暫時保護當永久產品限制。
- 五組原參考adapter逐項比對：車輛cash15600000／debt5900000、出售結清cash12700000、keepPayment剩600000／月付100000／期數6、recast剩600000／下月66667／期數9、再融資cashChange−15000／舊常規款0。全部金額為分；多筆擔保全清／各筆fee只一次、非零利息重算、末期與1分零月付排程、當月／首付前利息、自然還清、常規後超額本金及依賴優先亦通過。
- Snapshot提供每貸securedAssetId、當月loan.remainingTerm／scheduledPayment與最後操作，保留原Schedule／originEventId。借款／售價不當收入，本金不當支出；fee計expenses、利息計interest及payment，flows總和與現金一致。未來處分不改過去metadata；完整候選失敗不改來源，分支及history／JSON往返通過。
- 回歸檢視發現場景將事件建立的車貸／無擔保借款當房貸；已改為有效住宅擔保才顯示房貸，並補單元斷言。該修正後388完整單元、typecheck／正式build及3項交通E2E再通過（10.3秒），含車貸不顯示房貸的畫面可替代文字斷言。來源名稱、持有費選項及真實交通回顧同步接目前資料。
- #79計算及JSON／IndexedDB重播可用，不代表#80六卡／車庫／逐貸場景與#81聯合驗收完成。本批累積至可用產品與聯合驗收後批次發布，不單獨再跑遠端CI。正式站仍為成功發布7a0e17e；真人／多瀏覽器／硬體未驗收，#46／#24保持開啟。

## 先前：交通／負債模型與引用底座（#78）
- npm test最終20個檔案、362項通過，含新增28項六類strict schema、整數金額／容量／巢狀ID、首付款／期間、同月新借處分與重複結清、錯類／已終止目標、static／amortizing模式、擔保鏈、明確終點／持有費衝突、引用重指定、真正當下餘額的完整結清集合及未啟用handler／history拒絕。
- npm run typecheck及NEXT_PUBLIC_BASE_PATH=/finance_game npm run build通過；對正式子路徑out執行完整Playwright：45／45通過（2.5分鐘），保留原44流程及新增六類未啟用事件匯入均拒絕、工作／已儲存IndexedDB不覆寫與重整還原。最後加入獨立實際餘額集合驗證器後，362完整單元、typecheck／正式build及同一匯入保護E2E再通過（4.3秒）。
- EventSchema為唯一二十類union，原十四類數值／預覽／history／分支及保存回歸保留；新六類只是結構底座。simulate明確拒絕交通新事件，parseProject對current／history亦拒絕，不將未知handler默默當作零金流；沒有新增引擎版本／存檔分派。
- 新增transportCollateral及validateTransportState，依穩定ID解析再融資擔保鏈與處分互斥；reassignReferences一次改選出售資產／結清陣列／持有費／借款擔保，派生擔保不能直接改欄位。validateSaleSettlements要求生產引擎傳入當下餘額，精確比較完整擔保集合，零餘額不必再清；自然餘額與超額本金等計算接#79，尚未宣稱已完成金流或成功交通候選保存。
- git diff --check及相對文件連結核對通過；依賴及workflow未變。#78不單獨觸發部署，累積#79金流／#80卡牌可用產品批次再發布；正式站仍是已成功發布的7a0e17e。#46／#24保持開啟，真人／多瀏覽器／硬體與完整交通產品未驗收。

## 先前：發布核對與交通契約（2026-12-02）
- 環境GH_TOKEN已配置，透過GitHub Actions API讀取發布結果，未輸出或保存Token。使用者已授權代理每批自行判斷發布／核對，不逐次詢問；AGENTS及CI規範已更新。沒有為測試寫入權限重複觸發同SHA的CI。
- [release 46837970891](https://github.com/Adamguo88/finance_game/actions/runs/46837970891)：head_sha=`7a0e17efcd6188ccee88cd618c3ae4885d93e750`、event=workflow_dispatch、completed/success；validate job 143311052581及deploy job 143312238448均completed/success。本地334單元／44 E2E等沿用下段既有證據，本次不無故重跑。遠端以工作結果記錄，未憑推測填遠端測試數量。
- 正式Pages網址直接HTTP抽查遭環境代理CONNECT 403，沒有取得頁面或比對資產，未宣稱正式站真人／多瀏覽器通過。Actions同SHA驗證／部署成功已核對，#74／#45發布閘門解除，接#46。
- 新增TRANSPORT_DEBT_CONTRACT：六事件精確payload、生命週期／引用／同月順序、出售結清、首付／利息、兩種分期提前還本模式及static balanceOnly、再融資、金流分類、十組固定數值及完整PC流程。既有5組C01／C09–C12 golden expected不改，另明定5組補充expected；這些只是契約，不是新增生產引擎。
- GitHub去重後建立#78–#81，依序模型／引用→生產金流adapter→六卡／場景／保存→聯合驗收發布。未新增runtime或依賴；本批只檢查文件、數字、連結及diff，純文件不單獨跑CI／部署。

## 先前：家庭聯合PC本地驗收（#74）
- npm test：19個檔案、334項通過；新增2項計畫時間軸原區間／有效終點、明確終止／指定expenseEnd、取消一次成本、三種縮放及排版不改payload測試。公式／引擎不變。
- typecheck、NEXT_PUBLIC_BASE_PATH=/finance_game npm run build與正式子路徑靜態out完整Playwright：44／44通過（2.3分鐘）。新增三種桌面各自從五步初始化、明確家庭與計畫、預覽取消／套用、播放回溯、世界／來源、分支終止比較、回顧到JSON／IndexedDB還原的聯合流程，另驗家庭鍵盤移月須預覽後確認、只產生一筆歷史。原40流程均保留。
- 聯合固定斷言：第3月收入60000元／支出56000元／現金844000元；第4月原人生858000元／終止分支864000元，差6000元、不退款；分支原排程與來源人生保留。三桌面無頁面水平溢出、無pageerror，既有390響應式／SVG／減少動畫與鍵鼠回歸保留。
- 契約核對找到並修正：計畫原分段／一次點／終止後區間沒有呈現在時間軸，以及家庭卡牌移動月份繞過預覽。現在時間軸讀取resolveState有效終點，保留原區間並標示取消；分段按鈕只定位，家庭卡牌移動進入完整預覽，不直接寫工作。新增單元與聯合E2E覆蓋此差異。
- 截圖檢視後補上不會被省略文字遮蔽的「第4月起停止／已取消」標記；顯示修正後typecheck、正式build及1280完整聯合流程再通過（9.9秒），包含可見取消文字斷言。時間軸與分支比較截圖已檢視。
- 逐項能力、數值推導及外部閘門見[家庭PC驗收](FAMILY_PC_ACCEPTANCE.md)。git diff --check及33個相對文件連結通過。沒有重裝依賴、變更workflow或觸發遠端CI／部署。
- 本地驗收完成，但依家庭契約，#74／#45保留開啟等待手動發布及Pages SHA核對，再接#46。真人、多瀏覽器／硬體與全PC驗收不因此通過，#24／#6維持開啟。

## 先前：分段扶養教育計畫與明確終止（#73）
- npm test：19個檔案、332項通過。新增10項無預設草稿、嵌套ID與整數分往返、相接／重疊分段、格式／成員／容量拒絕及明確終止解析。domain與公式未改；計畫候選仍走同一完整期間驗證。
- typecheck與正式NEXT_PUBLIC_BASE_PATH=/finance_game靜態build通過；對同份out以系統Chromium執行完整Playwright，40／40通過（1.9分鐘），含原37流程及3項計畫垂直整合。原家庭核心測試更新為可開啟計畫表單後取消，沒有移除原數值與保存斷言。
- 新增分段與一次成本→完整家庭／金額預覽→取消／套用→無變更編輯→移除／歷史→播放回溯→教育區域／時間軸／回顧→分支與JSON／IndexedDB另存還原均有實測。固定每月6000元及一次20000元於第3月只扣26000元，相接第6月切成1000.25元；分支第4月終止保留第3月已付26000元、取消未來一次費用且不退款，原人生／鎖定payload不改。
- 另外驗分段重疊、金額格式及超出成員期間的成本拒絕；修改欄位使預覽失效，失敗與取消不覆蓋工作。三種PC尺寸無水平溢出，教育熱點Escape焦點還原、既有響應式及SVG備援回歸保留；檢視教育世界與計畫預覽截圖。
- 預覽摘要補顯示綁定成員／用途，終止回顧顯示計畫名稱；該顯示修正後25項相關單元、typecheck／正式build及8項家庭核心／入口／計畫E2E通過（28.4秒），含綁定成員／用途及終止回顧名稱斷言。
- #73表單與教育區域交付，#74聯合PC驗收仍待續；真人、多瀏覽器、硬體效能與完整持續演出未驗收。不新建Git分支／PR、不觸發遠端CI或部署。

## 先前：家庭卡牌、來源與家庭場景（#72）
- npm test：18個檔案、322項通過，新增16項八類草稿／明確選項、整數分精度、月份格式、穩定ID、未綁定成員、事件建立來源、容量及分支鎖定邊界。公式與核心固定expected未改。
- npm run typecheck與NEXT_PUBLIC_BASE_PATH=/finance_game npm run build通過。對正式basePath的同一out以系統Chromium執行完整Playwright：37／37通過（1.6分鐘），含原27流程與10項家庭卡牌整合。
- 八類卡各驗新增→完整家庭／金額預覽→確認→不變參數編輯no-op→移除，保留單一revision／完整歷史；固定數字驗一次成本100.25元只扣一次、明示來源開始／停止，其他收支不變。另驗同月建立依賴、格式拒絕／改欄位失效／Escape取消、原四卡選取新來源、家庭熱點焦點、時間軸可定位、分支未來終止隔離／回溯／回顧及IndexedDB／JSON還原。
- 1280／1440／1920桌面與鍵盤圈限通過，既有390響應式及SVG備援回歸保留。檢視家庭世界及卡牌預覽截圖，調整家庭熱點避免覆蓋成員圖像；此位置調整後typecheck／build及相關入口與分支保存2項E2E再通過。
- 家庭場景共用當月Snapshot的有效成員圖像，不推測親屬、原因或費用；家庭／教育軌道呈現既有事件。教育計畫／終止表單與教育專屬場景仍待#73，聯合驗收待#74；持續動畫與完整資金演出仍待#51，不宣稱家庭Epic或PC總驗收完成。
- 直接main、沒有Git功能分支／PR；本批不觸發CI或部署。真人、多瀏覽器與硬體效能未驗收。

## 先前：統一工作室家庭入口與保存（#71）
- npm test：17個檔案、306項通過，新增13項初始成員解析、引用分組／原子重指定、無設定no-op、有效期間／容量／分支鎖定與整體Project過期預覽測試。
- npm run typecheck與正式NEXT_PUBLIC_BASE_PATH=/finance_game npm run build通過；對同份out以系統/usr/bin/chromium執行Playwright，27／27通過（1.2分鐘）。保留原24流程，新增家庭入口取消／焦點還原、明確關係與無隱含金流、完整預覽、歷史／修訂、IndexedDB另存還原、計畫嵌套引用一次重指定、來源月份定位、改欄位使預覽失效、無效生命週期不覆蓋、分支鎖定。
- 1280／1440／1920桌面無頁面或對話框水平溢出；既有390響應式回歸保留。檢視家庭預覽截圖確認前後家庭與金額比較可讀，長內容在面板內捲動。git diff --check與28個相對文件連結通過。
- 工作室共用家庭／教育總覽及初始成員管理完成；八類關係／一次收支／來源卡牌、兩類計畫卡牌與家庭／教育世界區域仍待#72／#73，不宣稱家庭Epic完成。
- 針對使用者動畫回饋檢視程式：Pixi仍有短暫播放轉場，SVG備援目前靜態，未實作持續環境動畫。本批沒有變更renderer；#51需補完整演出，一般／備援／減少動畫分列驗收。本次未以headless測試冒稱使用者環境動畫正常。
- 直接main，未新建Git分支／PR、未觸發遠端CI或部署；真人、多瀏覽器與硬體效能未驗收。

## 先前：家庭模型／原子管理與生產金流（#69／#70）
- npm test：16個檔案、293項通過。既有固定財務expected保留；新增家庭生命週期／同月建立依賴／嵌套容量／引用與原子重指定、歷史與分支過去快照、JSON往返及全期間數值檢查。
- 8組固定家庭參考expected由真實simulate production adapter逐月通過；原參考runner另保留作獨立比對，expected值未改。fixture status只更新為fixed-reference-with-production-adapter，該22項參考測試已另行通過。
- npm run typecheck：通過（加入新E2E後亦已核對）。NEXT_PUBLIC_BASE_PATH=/finance_game npm run build：通過，靜態輸出成功。
- 對上述out產物啟動scripts/serve-static.mjs，使用/usr/bin/chromium及正式/finance_game/路徑執行Playwright：24／24通過（59.1秒），含原22流程及2項家庭JSON／來源／回顧／保存、分支未來取消的整合驗證。
- git diff --check、36個相對文件連結通過。依賴與workflow未變更，沿用可用node_modules，未重裝依賴；未為發布再跑遠端CI。

## 行為與限制
十四類事件在同一model／engine中驗證及運算，不新增模型版本或另一個工作室。成員終止不自動停費；原子候選必須明確處理所有引用。來源／計畫終止在生效月才改快照，未來取消不洩漏到分支點以前的期間資料。實測曾找到並修正此時間資料問題，再通過完整回歸。

依家庭契約明示放寬收入中斷duration：可超過自然或明確來源終點，只在有效月份入帳，來源結束不復活。原拒絕超期duration測試以實際裁切數值測試取代，結束月開始中斷仍拒絕。貸款公式與原合法輸入的fixed expected維持。

家庭專屬表單與互動世界／教育區域仍依#71–#74。現有工作室可讀家庭輸入與數字／來源／回顧，家庭事件參數表單尚未提供，顯示唯讀提示；不以核心保存或兩個整合測試宣稱完整家庭產品或PC總驗收。

本批直接main交付，發布仍由使用者手動觸發release.yml；未觸發部署、不宣稱正式站已更新。真人、多瀏覽器與硬體／PC效能仍未驗收。

---
# 先前重構驗證（2026-11-30）
更新：2026-11-30（Asia/Taipei），Codex Cloud Linux shell。此批依使用者確認整併單一模型／工作室；歷史版本與PR證據保留於Git，不再作為目前相容性承諾。

## 已執行
- npm ci（/tmp/life-studio-npm-cache）：成功，未變更依賴。
- npm test：13個檔案、200項通過。既有分項引擎固定expected、模型／引用／期間／同月邊界、預覽與整體工作身份、原子歷史／分支隔離、表單精度、格式拒絕／全期間／容量與JSON往返。包含未實作家庭事件的獨立參考算例，不把參考runner算作家庭生產引擎。
- 最終介面修正後npm run typecheck與NEXT_PUBLIC_BASE_PATH=/finance_game npm run build均通過。
- 瀏覽器：對正式basePath的同一份out，以scripts/serve-static.mjs及系統/usr/bin/chromium執行Playwright。最終22／22通過（54.9秒）：四卡與初始引用重指定／取消／歷史／保存、五步多項目與獨立貸款、三模式月份／播放終點／回溯、舊檔／壞檔／壞DB保護、世界入口與焦點／回顧、時間軸鍵盤與拖曳、缺口分支、角色／偏好、SVG fallback、模態鍵盤圈限；1280／1440／1920桌面與390既有響應式回歸。
- 人工檢視1440×900工作室截圖：世界、財務與播放可讀，側欄輸入寬度修正；自動桌面矩陣見E2E。

- git diff --check、35個相對文件連結與手動workflow YAML檢查通過。

## 回歸範圍調整
多版本、顯式遷移、混合樹與來源封存依使用者要求取消；相應程式與測試移除。原分項引擎的運算主體只更名，公式／四捨五入／階段不變。適用的分項數值、事件／初始資料、預覽與分支測試保留並接統一核心；原遊戲流程另以統一資料重驗，不沿用舊版通過數量。

新資料庫life-studio-current。E2E驗證舊life-studio中合成哨兵資料不被修改、舊JSON拒絕、壞JSON／壞IndexedDB不替換工作，以及新格式分開保存／重整讀取。

## Git與發布
已清理6個本機及7個遠端舊分支，只保留main；兩個未合併遠端提交先保留於archive/2026-11-30/Adamguo88-patch-1及archive/2026-11-30/chore-optimize-ci-triggers標籤。沒有改寫main歷史。

只有手動release.yml會執行完整遠端驗證／部署，main push不額外跑CI。程式提交3fc7b59與紀錄提交4e30ce4已成功推送main；使用者已關閉強制PR及validate要求，先前GH006阻擋解除。此次僅交付提交與同步紀錄，沿用上述實測結果，沒有重跑程式測試或自動觸發部署。GitHub #45／#69–#74／#24同步交付狀態，後續功能與PC總驗收保持開啟。

CLI workflow API先前回Forbidden；尚未手動觸發release.yml，不能以推送成功宣稱正式站已更新。

## 未驗收
家庭等後續PC功能、完整圖像故事書／危機策略／多槽／報表、真人及Windows／macOS／Firefox／Safari、實機效能尚未完成。本批非全PC總驗收，不結案#24或#45。

## 2026-12-03 工作區對齊與#49契約
本次fetch發現遠端main已至4662312，與本地家庭八個提交不同歷史；本地全部提交及新增聯測先保存為ecb674d及本機標籤archive/2026-12-03/local-family-validation，再將工作main對齊origin/main，沒有覆蓋或推送遠端。標籤內保留本地336單元／正式路徑40項E2E的證據，不能當作目前遠端實作的新增驗收。本次另以GitHub API實查醫療批次Actions 46911558606：head=55663502e7917fe85e4ac0cb901085f7f0bed3c2、completed/success，與既有發布紀錄一致；不重跑該SHA發布。

對齊後依#49新增投資／環境契約，明定八類事件、ppm精度、月初持有值重估、明確預算優先、可變利率、未來終止假設、完整引用／分支及固定expected生產驗收順序。此次在目前main只改文件，檢查相對連結及git diff --check；未重跑遠端既有526單元／85 E2E，也未宣稱投資核心、卡牌、真人或硬體完成。

## 2026-12-03 #49 投資／環境核心
Codex Cloud Linux本地：27檔／554項單元測試、typecheck及NEXT_PUBLIC_BASE_PATH=/finance_game production build通過。八類strict事件接同一resolveState／simulate，原C17–C21八組JSON expected以真正生產adapter全數核對，未改expected；新增28項核心測試含期初報酬、投入／贖回與費用、負報酬取整、明確預算優先、保費實際成本、可變利率首付前保存／全清利息、重估互斥、超額贖回、溢出、完整引用重指定、未來終止假設、分支鎖定／隔離及history／JSON往返。首輪三項失敗為測試訊息斷言、sequence碰撞及共用測試物件被修改，修正測試資料隔離及斷言後完整554項通過，未改固定數值expected掩蓋錯誤。

同一正式/finance_game/靜態out、scripts/serve-static.mjs（3121）與/usr/bin/chromium：新增投資核心JSON重播／回溯／回顧／保存1／1 E2E通過（4.6秒），既有完整85／85通過（4.6分鐘），合計86項。既有家庭、交通、退休、醫療三桌面聯合流程及390響應式回歸維持通過；新投資尚無卡牌／專屬總覽／完整視覺預覽，不能用此JSON入口測試冒稱完整投資產品驗收。

修改文件相對連結及git diff --check通過。依使用者本日要求，完成本批後提交並上傳GitHub main，再暫停目標；本批不觸發Pages發布，不將本地成功當作遠端CI／正式站或真人、多瀏覽器、硬體驗收。#49／全PC仍未完成，恢復時依NEXT_PHASE接卡牌及總覽。
