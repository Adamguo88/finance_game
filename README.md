# 財富旅團｜溪谷小鎮

在滿版像素小鎮移動、和居民交談，在三章主線與街坊支線中做財務取捨。可買地蓋屋、買車代步，或挑戰「不准欠繳的八週」：早上到期的帳單不能靠晚上的入帳抵銷。

[在 GitHub Pages 開玩](https://adamguo88.github.io/finance_game/)

新增「早市翻身」五週挑戰：接貨單、查證邀約、保住房租，再決定自營、聯合擺攤或去麵包坊做固定班。前面有沒有照約或驗貨，會改變後面接得到的邀請。晚款不能補早帳，雨天搬運與短借都有成本。

[遊戲規格與全任務索引](docs/GAME_SPEC.md)收錄模式、主支線、結局條件與驗收方式（有劇透）。

WASD／方向鍵移動、E 交談、V 上下車。也可點選地圖或使用觸控按鈕。單機純前端，重新整理不保留遊戲進度。

## 開發與技術

需要 Node.js 24。

```sh
npm ci
npm run dev
npm test
npm run typecheck
npm run build
```

- Vite + TypeScript；領域規則與視圖分離，原型規則模組維持 JavaScript ESM。
- Canvas 2D 繪地圖和獨立雨滴，SVG 畫角色與建物，原生 CSS 和 DOM 負責 HUD、對話與操作。
- 尋路一次搜索可交互入口；畫面資料沒變時不重寫角色、小地圖或鏡頭狀態。
- `src/domain/`：規則、事件、任務、資產與風險；`src/world/`：尋路；`src/view/`：互動與渲染。

## 發布

Pages 使用 GitHub Actions。在 main 執行「溪谷小鎮驗證與發布」。預設只驗證；勾選 `publish_public_site` 才能將同一份已通過測試的 `dist/` 產物發布至 `/finance_game/`。Vite 使用相對資源路徑。

舊生活模擬器保留在 Git 歷史與原有發布紀錄；這次不刪除 repo，也不重寫提交。
