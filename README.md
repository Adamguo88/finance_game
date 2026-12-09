# 溪谷小鎮｜24H 理財養成

目前版本：**VALLEY-LIFE-PILOT-16（市場設備行／離線驗收）**。

在滿版像素小鎮裡打工、經營攤位、買地建屋，並用有限的現金和時間應付雨損、租金與庫存。單人純前端，不需網路、帳號或後端，重新整理不保留進度。

- 24H 時鐘，以及打工、工讀營業、施工和租金並行。
- 早餐、午餐、晚餐、宵夜，售出才入帳，剩貨到期報廢。
- 道具格背包、小地圖、可重跑的七天營運週。
- 收攤時跳出遊戲內提醒，左上「通知」可重看明細。
- 左上「跑單」保留獨立供貨試玩。
- 自由探索到「中古車行」看車，去「獨立檢測所」查車況；可買、整備、寄售，或不買離開。
- 房東可請房仲代管或自行點交。整備後未寄售的車可協助搬料；聘員工營業仍可以同時進行。

- 從獨立檢測所到志偉修車廠，可全買、合夥或只做代修；零件帳期與客戶回款仍從同一局現金過帳。
- 有履約紀錄可在兩週回顧後接社區單：派車、點交共用一台自用車，改期會改變下一張合約。
- 二級商辦或大樓的企業租約可比較先收小租與先墊裝修、晚收大租；舊工單準時交付後還能談早收部分租金。
- 批發市場旁可做一次二手冰櫃交易：代售、買修轉賣、短期出租或裝到自己的攤位。

[遊戲規格](docs/GAME_SPEC.md) · [修車廠接手試玩報告](docs/WORKSHOP_PLAYTEST.md) · [住進小鎮試玩報告](docs/SYNERGY_PLAYTEST.md) · [中古車與百萬資金驗收報告](docs/CARS_PLAYTEST.md) · [跑單試玩報告](docs/DELIVERY_PLAYTEST.md) · [前版全路線稽核](docs/PLAYTEST_REPORT.md)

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

本包僅為離線驗收，未更新 GitHub 或 GitHub Pages。既有自由探索與七天營運週保留。
