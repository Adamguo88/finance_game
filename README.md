# Life Studio

一次性人生卡牌遊戲。從財務起點出發，自主選牌、設定參數、預覽與確認，推進時間看見後果，並在本局建立平行人生比較不同選擇。

**本局進度只存在目前頁面記憶體；重新整理或關閉即結束。沒有存檔、讀檔、匯入匯出或備份。** 同頁返回首頁可繼續本局，重開前須確認結束目前人生。舊瀏覽器資料不讀取、不刪除。

[現行開發目標](docs/SESSION_GAME_GOAL.md)：策略牌桌與體驗內出牌 → 本局起始基線／獨立模擬 → 撤銷與完整分支 → 自訂目標與長期比較 → 多屋／白名單自訂卡牌 → PC與行動端驗收。已接深色HUD、角色、手牌與右側詳情／參數預覽；本局起點可獨立修訂，從最新起點預覽建立另一條人生，舊人生保持原條件並標示來源版本。已提供有預覽的撤銷、分支樹、重新命名／複製／刪除，以及事件前後分支。已提供5種明確財務門檻與共同期間長期比較，可定位不同事件；已支援多屋逐筆貸款與可組合白名單效果的自訂卡牌。完整PC整合、舊E2E替代驗收與行動端仍接續。

純前端Next.js靜態輸出＋TypeScript，PixiJS／SVG生活場景，38類既有事件，整數TWD分與BigInt精算。單一財務引擎，無後端、登入、隨機事件或外部財務服務。金額、修改歷史與分支只在本局保留。

## 開發

Node.js 24。

```sh
npm ci
npm run dev
```

驗證：`npm test`、`npm run typecheck`、`npm run build`。一次性遊戲E2E：`npx playwright test tests/e2e/session-*.spec.ts tests/e2e/*-joint.spec.ts tests/e2e/family-cards.spec.ts tests/e2e/career-cards.spec.ts tests/e2e/insurance-cards.spec.ts tests/e2e/insurance-core.spec.ts tests/e2e/transport-cards.spec.ts tests/e2e/transport-core.spec.ts tests/e2e/investment-cards.spec.ts tests/e2e/investment-core.spec.ts`；[遷移責任表](docs/SESSION_E2E_MIGRATION.md)列出已遷移的五組聯合流程與尚待改寫的舊E2E，不能宣稱完整發布閘門已通過。

## 文件

[開發目標](docs/SESSION_GAME_GOAL.md) · [產品規格](docs/PRD.md) · [架構](docs/ARCHITECTURE.md) · [路線](docs/ROADMAP.md) · [PC範圍](docs/PC_SCOPE.md) · [驗證](docs/VALIDATION.md) · [開發規範](AGENTS.md)

[正式網站](https://adamguo88.github.io/finance_game/)與本地改版進度分開記錄；本批尚未發布。
