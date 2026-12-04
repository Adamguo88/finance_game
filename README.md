# Life Studio

## R02 基線與獨立模擬（已驗證發布）

工作室「財務基線」可空白建立、明確複製起始輸入、修訂及回看來源，並從指定修訂建立獨立模擬。五步新建可明選保留真實基線，預設不勾選；確認後仍須明確儲存。既有模擬與父子分支不受基線後續修訂影響。

規格見[產品需求](docs/PRD.md)、[R02契約](docs/BASELINE_CONTRACT.md)；進度見[接續佇列](docs/NEXT_PHASE.md)，測試與發布見[驗證紀錄](docs/VALIDATION.md)。下一批為R03體驗出牌，尚未開始。


## 2026-12-04 改版狀態

已比對[設計前端卡牌架構](chatgpt-conversation://6b121987-1fb4-83ec-a5dd-1d766c60ed94)：核心架構大致符合，UI／UX仍有差異。保留Next.js、單一財務引擎及既有事件，改版目標為深色策略牌桌、體驗內出牌、獨立真實基線與模擬、撤銷及完整分支管理。R01已接深色工作室、頂部HUD、角色狀態、搜尋手牌及右側詳情；本批驗證／發布狀態見驗證紀錄，獨立基線由R02交付，撤銷與完整分支管理仍待續。

見[最新差異對照](docs/PRODUCT_ALIGNMENT.md)、[UI／UX改版目標](docs/PC_UX.md)及[改版任務R01–R05](docs/ROADMAP.md)。38類目錄含週期三卡，週期核心／表單／軌道與長約已接，92503d4已通過同SHA驗證與發布；已完成能力與正式站發布狀態分開記錄。

人生，沒有唯一的劇本。從真實的收入、支出、資產與負債出發，自行安排卡牌，體驗與比較另一種未來。

## 使用與架構
一個工作室、單一財務模型、真實資料／人生牌桌／平行人生三區，共用世界與月份。純前端Next.js＋TypeScript、2D／2.5D世界、IndexedDB與JSON備份。金額為新臺幣分，不隨機觸發事件、不自動借款。PC優先。

新建直接建立多筆分項資料；住宅／收入／租金、家庭教育、交通／負債、退休／再就業、醫療保障卡牌已接共用工作室。投資與環境八卡、專屬總覽、完整預覽與三桌面聯合流程已接同一工作室，發布狀態見驗證紀錄；其餘功能與全 PC 驗收見開發路線。

新資料庫life-studio-current；舊life-studio資料庫不修改。新版不支援舊JSON，請重新建立人生。沒有舊版入口或升級精靈。

## 開發
Node.js24。
```sh
npm ci
npm run dev
```
日常直接main開發，相關測試隨修改執行；每批完成集中驗證與同步。main push不跑CI，不逐項開PR。手動發布由單一workflow完整驗證、建置並部署同份產物，詳見[CI](docs/CI.md)。

## 規格入口
[原討論與現況對照](docs/PRODUCT_ALIGNMENT.md) · [文件索引](docs/README.md) ·
[產品規格](docs/PRD.md) · [架構與公式](docs/ARCHITECTURE.md) · [開發路線](docs/ROADMAP.md) · [下一批](docs/NEXT_PHASE.md) · [PC驗收矩陣](docs/PC_SCOPE.md) · [實測證據](docs/VALIDATION.md) · [開發規範](AGENTS.md)

[正式網站](https://adamguo88.github.io/finance_game/) · [GitHub議題](https://github.com/Adamguo88/finance_game/issues)。歷史版本、PR與驗證記錄由Git歷史查閱；新的發布結果以VALIDATION為準。

週期功能進度與未完成項目見[週期PC驗收矩陣](docs/RECURRING_PC_ACCEPTANCE.md)。

核心旅程UI已替換，38類卡牌共用可展開決策區。範圍與後續差距見[UI交付契約](docs/UX_IMPLEMENTATION_CONTRACT.md)，發布與實測以[驗證紀錄](docs/VALIDATION.md)為準。
