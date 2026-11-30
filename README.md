# Life Studio
人生，沒有唯一的劇本。從真實的收入、支出、資產與負債出發，自行安排卡牌，體驗與比較另一種未來。

## 使用與架構
一個工作室、單一財務模型、編輯／體驗／平行人生共用世界與月份。純前端Next.js＋TypeScript、2D／2.5D世界、IndexedDB與JSON備份。金額為新臺幣分，不隨機觸發事件、不自動借款。PC優先。

新建直接建立多筆分項資料；既有四卡包含指定收入調整／暫停、指定租金調整、購屋與明確費用／貸款。家庭、交通、退休、保險等依路線接續，尚未全PC完成。

新資料庫life-studio-current；舊life-studio資料庫不修改。新版不支援舊JSON，請重新建立人生。沒有舊版入口或升級精靈。

## 開發
Node.js24。
```sh
npm ci
npm run dev
```
日常直接main開發，相關測試隨修改執行；每批完成集中驗證與同步。main push不跑CI，不逐項開PR。手動發布由單一workflow完整驗證、建置並部署同份產物，詳見[CI](docs/CI.md)。

## 規格入口
[產品規格](docs/PRD.md) · [架構與公式](docs/ARCHITECTURE.md) · [開發路線](docs/ROADMAP.md) · [下一批](docs/NEXT_PHASE.md) · [PC驗收矩陣](docs/PC_SCOPE.md) · [實測證據](docs/VALIDATION.md) · [開發規範](AGENTS.md)

[正式網站](https://adamguo88.github.io/finance_game/) · [GitHub議題](https://github.com/Adamguo88/finance_game/issues)。歷史版本、PR與驗證記錄由Git歷史查閱；新的發布結果以VALIDATION為準。
