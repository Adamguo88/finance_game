# 單一核心架構
更新：2026-11-30。實作入口僅一組型別、計算與工作室，歷史多版本及遷移設計已取消。

## 資料流
建立分項Profile → Scenario／事件 → 原子Scenario Manager → 純財務引擎 → 月度Snapshot → 共用播放器／時間軸／Scene Mapper／回顧與比較。React管理工作與介面，財務domain不依賴React、DOM、Dexie或視覺模組。只在劇本改變時重算；播放讀取月份快照。

## 介面
- `model.ts`：Profile、Scenario、LifeEvent strict schemas；四類事件與穩定實體ID。`engine.ts`：simulate、loanPayment、orderEvents及Snapshot。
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
未來家庭／交通／退休等加入同一模型與事件handler，不建立另一套工作室或引擎分派。新規則先定義算例、同月順序及引用／期間驗證，再交產品垂直流程。公式變更必須明示文件與算例差異，不以改expected掩蓋錯誤。現階段不維護舊存檔相容層。
