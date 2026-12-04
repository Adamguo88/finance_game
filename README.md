# Life Studio
人生，沒有唯一的劇本。從真實的收入、支出、資產與負債出發，自行安排卡牌，體驗與比較另一種未來。

## 使用與架構
一個工作室、單一財務模型、編輯／體驗／平行人生共用世界與月份。純前端Next.js＋TypeScript、2D／2.5D世界、IndexedDB與JSON備份。金額為新臺幣分，不隨機觸發事件、不自動借款。PC優先。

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
