# 溪谷小鎮開發規範

- 正式版為純前端的單人劇情 RPG。沒有後端、登入或存檔；重新整理會開始新局。不要讀取或清除舊遊戲的本機資料。
- 保持領域規則與 DOM 分離。修改財務、任務或尋路規則時，加入可重現的測試。不改預期值掩蓋錯誤。
- 提交訊息與 GitHub Actions 使用繁體中文。直接在 main 按批次交付，不強制推送，不覆蓋其他人的變更。
- 使用 Node.js 24 與 npm ci。發布前執行 npm test、npm run typecheck、npm run build 並驗證正式子路徑。
- release.yml 僅手動執行，預設只驗證。發布時部署同一份已驗證的靜態產物，不提交 node_modules、dist、金鑰或個資。
