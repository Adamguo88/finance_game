# schema6封存與升級候選（#69第二切片）

依據：[家庭教育契約](FAMILY_EDUCATION_CONTRACT.md)。本頁為獨立domain codec及純候選建構；workspace／storage仍拒絕schema6。V4只有[模型驗證](V4_MODEL.md)，#70才交財務運算／全期間溢出與逐月結果比較，#71再接真正下載、確認與保存。#69原子manager尚待續作。

## 格式與全域順序

`project-v6.ts`提供ProjectV6Schema、parseProjectV6及domain JSON import/export。容器為 `{schemaVersion:6,scenarios,migration:{legacy,itemized,family}}`；scenarios含V1/V2/V3/V4獨立樹，同樹不得混版，父節點缺失、ID重複與循環拒絕。未知欄位／版本strict拒絕；原始與正規化容器的完整UTF-8 JSON皆不得超過2,000,000 bytes，來源、映射及全部歷史同算。

legacy保留既有物件；itemized(version1)原封保留為既有前綴。新itemized(version2)沿用原來源／映射欄位，固定sourceSchema=6，增加archiveSequence與`sourceEnvelope:{schemaVersion:6,itemizedRecordIndexes,familyRecordIndexes}`。family(version1)保存archiveSequence、sourceSchema=5|6、sourceScenarioIds、完整V3 sourceScenarios及相同索引封套（schemaVersion=sourceSchema），不內嵌Project或遞迴紀錄。

新itemized(version2)與family共用無缺號的1..N序號，每個陣列各自遞增；原itemized(version1)先於所有新序號。每筆只能引用全部較早紀錄的完整索引前綴，不能漏項、重排、重複、引用自身或未來；先驗全域順序再驗來源，不沿不可信引用遞迴。schema5來源的family記錄只能是第一次新封存。相同人生分項／家庭各只能升級一次，且有version2分項紀錄時必須先於該人生的家庭升級。

## 來源與baseline重驗

每筆family來源都是完整封閉V3樹，current與全部history使用原V3引擎重播，保留原始資料。對應live V4必須同ID／parentId／forkMonth；由current或history查回原revision，逐欄核對profile（只能加空members）、完整事件、profile.version、角色及所有來源history，不能只比較現金或目前月。

同一revision的方案名稱亦須相同；後續較高revision可重新命名，封存仍保存原名稱。後續V4修改必須把舊baseline留在history；少一個來源revision、加入未明示的成員／新事件、改寫參數／角色或錯版本均拒絕。此檢查證明來源參數對應，不假裝已執行尚未實作的V4引擎。

舊itemized映射仍用原validateV3SourceMappings驗證。live目標已變V4時，從family封存取原V3資料再查其對應revision，不跳過既有legacy來源／排程／事件配對或舊schema5索引規則。version2沿用同一映射規則；V3 live、封存current與每筆history皆驗完整期間數值，不能用V4結構相符掩蓋舊V3未來溢出。V4本身目前只驗strict模型／引用，未做新金流與衍生溢出驗收，不能當作正式匯入器。

## 純升級候選

`migration-v4-candidate.ts`的createV4UpgradeCandidate接schema5或已驗證的staged schema6及明確V3 IDs。選取必須是完整分支樹，不能重複、選未存在ID、已V4或V1/V2。只深拷貝V3原資料、每個current／history加空members及改engineVersion為4.0.0，revision／profile.version／事件／造型／父子關係全部保留；其他樹及既有紀錄不改。附加一筆正確來源／前綴／序號紀錄後再次驗證完整候選。

createV3UpgradeCandidateInV6保留schema6內舊樹的後續分項升級能力：使用者明確提供既有V3提案／映射，原#43的完整樹、逐版本配對與數值差異比較先驗，追加version2分項紀錄，保留其他V3／V4及family封存，再驗完整schema6。其comparison只描述這輪舊樹，**不是完整原始schema6備份或工作身分**；後續確認協定必須另外核對整份原工作並下載完整JSON。

兩個方法都只回傳可丟棄的候選，不更新工作、DB或history，不聲稱已下載／保存原始檔，也沒有acceptDifferences／preserveResults確認入口。後續#69／#71須加封存預覽與過期來源保護，#70須證明V3→V4所有月份逐分相同後才可啟用保留結果升級；不能把參數相等當新引擎已驗收。

## 驗證界線與後續

52項新增測試涵蓋current／history／造型／版本、完整樹、交錯family→itemized→family及native schema6的itemized→family、三筆舊version1前綴、baseline遺失／改寫、交叉循環／順序／索引／來源錯誤、改版逆序、V3 current／history溢出、UTF-8及來源合計2MB上限、JSON round trip與正式入口拒絕。真實通過總數及CI／Pages另列VALIDATION／PR；不代填V4財務、產品、真人或硬體驗收。

#69接續原子修改／分支／鎖定及確認協定；#70實際V4數值驗收；#71完整產品升級與mixed workspace。schema1–5、V1/V2/V3及現有UI／DB行為保留。
