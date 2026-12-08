# Life Studio

同一套財務引擎，搭配《財富旅團》任務卷軸與牌桌。玩家可以自行定義目標、金額和期限，也能不設目標自由推演。詳見[整合與驗收契約](docs/WEALTH_GUILD_INTEGRATION.md)。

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

驗證：`npm test`、`npm run typecheck`、`npm run build`、`npm run test:e2e`。E2E已全面改為一次性遊戲的實際UI操作，不再需要檔案匯入或保存入口；[遷移責任表](docs/SESSION_E2E_MIGRATION.md)列出保留與取消的驗收責任。完整檢查結果與尚未驗收項見[驗證紀錄](docs/VALIDATION.md)。

## 文件

[開發目標](docs/SESSION_GAME_GOAL.md) · [產品規格](docs/PRD.md) · [架構](docs/ARCHITECTURE.md) · [路線](docs/ROADMAP.md) · [PC範圍](docs/PC_SCOPE.md) · [驗證](docs/VALIDATION.md) · [開發規範](AGENTS.md)

[正式網站](https://adamguo88.github.io/finance_game/)已由[發布47965223694](https://github.com/Adamguo88/finance_game/actions/runs/47965223694)完成一次性遊戲效能版`63eaea6`的同SHA驗證與部署。後續本地驗收及未完成項見VALIDATION；[26至90歲固定故事](docs/LIFETIME_STORY_ACCEPTANCE.md)另列完整金額加總。

手動瀏覽器互動量測：`PLAYWRIGHT_BASE_URL=http://127.0.0.1:3121 PLAYWRIGHT_ENTRY_PATH=/finance_game/ npx playwright test --config scripts/browser-performance.config.ts --repeat-each=5`（先啟動正式子路徑靜態伺服器；透過可見UI建立資料，獨立於一般E2E；結果不代表實機FPS）。

手動領域負載量測：`npx vitest run --config scripts/performance.config.ts`（獨立於一般測試；結果不代表畫面互動延遲或 FPS）。

CPU診斷：在上述瀏覽器量測命令加上`LIFE_BROWSER_CPU_PREFIX=/tmp/life-studio-fork-cpu`，輸出每輪`.cpuprofile`與取樣摘要。這會增加開銷，不能與未開啟CPU取樣的延遲直接比較；只量測既有UI命令，不注入本局資料。
