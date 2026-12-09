# 溪谷小鎮開發規範

- 此 repo 的 main 為單人純前端「24H 理財養成」；無登入、後端或存檔。不要讀取或清除舊版遊戲的本機資料。
- 開發時保持遊戲規則與 DOM 分離。用 Node.js 24 及 Python 3；發布前跑 npm ci、npm test、npm run typecheck、npm run build，並驗證正式子路徑。
- 修改玩法、資金收付、NPC／任務或勝敗條件時，同一提交同步更新 docs/GAME_SPEC.md 的穩定 ID 和驗收方式，新增可重現測試。已移除 ID 不重用。
- 提交訊息用繁體中文。不依賴外部遊戲素材，不提交 node_modules、dist、驗收截圖、個資或金鑰。不強制推送，不覆蓋他人的變更。
- GitHub Actions 的 release.yml 僅手動執行，預設只驗證；確認可以發布時才能上傳同一份已驗證的 dist。GitHub Pages 部署不由 push 自動觸發。
