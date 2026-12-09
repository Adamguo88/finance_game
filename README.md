# 溪谷小鎮｜24H 理財養成

目前版本：**VALLEY-LIFE-PILOT-09（收攤通知與系統試玩）**。

在滿版像素小鎮裡打工、經營攤位、買地建屋，並用有限的現金和時間應付雨損、租金與庫存。單人純前端，不需網路、帳號或後端，重新整理不保留進度。

- 24H 時鐘，以及打工、工讀營業、施工和租金並行。
- 早餐、午餐、晚餐、宵夜，售出才入帳，剩貨到期報廢。
- 道具格背包、小地圖、可重跑的七天營運週。
- 收攤時跳出遊戲內提醒，左上「通知」可重看明細。

[遊戲規格](docs/GAME_SPEC.md) · [全路線測試報告與已知問題](docs/PLAYTEST_REPORT.md)

## 本機試玩

需要 Python 3。直接執行：

```sh
python3 build.py
```

Windows 若沒有 `python3`，可用 `py -3 build.py`。用 Chrome 或 Edge 開啟 `dist/index.html`；同一資料夾也有同內容的具名離線版。下載和啟動後均可離線遊玩。

## 驗收

需要 Node.js 24。規則測試沒有第三方依賴。

```sh
npm ci
npm test
npm run typecheck
npm run build
```

`typecheck` 是既有發布工作流程使用的指令，現用來檢查 JavaScript 語法。瀏覽器驗收另需 Playwright；以 `CHROMIUM` 指定 Chromium，從 `qa/receipt-browser.cjs`、`qa/week-browser.cjs` 或 `qa/routes-audit.cjs` 重跑。更完整的測試清單見規格。

現有 GitHub Pages 仍是上次部署的內容。版本切換須手動執行「溪谷小鎮驗證與發布」工作流程；預設只驗證，不部署。
