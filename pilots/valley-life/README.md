# 溪谷小鎮｜24H 理財養成試玩

目前快照：**VALLEY-LIFE-PILOT-09（收攤通知與系統試玩）**。

這是獨立的開放式財務沙盒，與 [finance_game 正式劇情版](../../README.md) 分開。主畫面、既有故事玩法與 GitHub Pages 發布設定未被替換。遊戲是單一離線 HTML，不需登入、網路、後端或存檔。

- 24H 時鐘：打工、販售、施工與租金可並行。
- 早餐、午餐、晚餐、宵夜的商品和進貨時段；售出才入帳，報廢不退費。
- 背包像素道具格、小地圖、可重跑的七天營運週。
- 收攤時彈出遊戲內通知，左上角可再查；七天營運週原有報表保留。
- [遊戲規格](GAME_SPEC.md) · [完整測試報告與已知問題](PLAYTEST_REPORT.md)

## 本機重建

需要 Python 3；若要跑規則驗收，另需 Node.js 24。從本目錄執行：

```sh
python3 build.py
npm test
```

Windows 若只有 `py` 指令，使用 `py -3 build.py`。用 Chrome 或 Edge 開啟 `dist/溪谷小鎮-收攤通知與系統試玩-離線試玩.html`。輸出不提交 Git。本次產物 SHA-256：`df4bdd7d16181e74f386c006a921970c16a929f2542fa871963ba8993f2e699d`。

若要跑瀏覽器驗收，可以在這個目錄安裝 Playwright（測試用，遊戲無相依），並將 `CHROMIUM` 設成 Chromium 執行檔路徑。實際流程從 `qa/receipt-browser.cjs`、`qa/week-browser.cjs`、`qa/routes-audit.cjs` 和 `qa/estate-browser-audit.cjs` 開始；更多驗收情境見規格書。長期稽核會刻意重現報告列出的兩個已知問題，不表示問題已修正。
