# 溪谷小鎮開發規範

- 正式版為純前端的單人劇情 RPG。沒有後端、登入或存檔；重新整理會開始新局。不要讀取或清除舊遊戲的本機資料。
- 保持領域規則與 DOM 分離。修改財務、任務或尋路規則時，加入可重現的測試。不改預期值掩蓋錯誤。
- 提交訊息與 GitHub Actions 使用繁體中文。直接在 main 按批次交付，不強制推送，不覆蓋其他人的變更。
- 新增、更動或移除模式、任務、勝敗條件時，在同一筆提交更新 docs/GAME_SPEC.md 的穩定 ID、收付時點、狀態和驗收方式。移除時標為已退役，不重用舊 ID。
- 新增或修改 NPC 時依街區維護 `src/content/npcs/` 的角色資料、在 `src/content/dialogue/` 的對應路線撰寫台詞、在 `src/view/character-looks.js` 設定外觀。沿用角色與站點 ID，不在畫面硬編重複名冊；解鎖、確認、付款與狀態仍由領域規則處理。
- 使用 Node.js 24 與 npm ci。發布前執行 npm test、npm run typecheck、npm run build 並驗證正式子路徑。
- release.yml 僅手動執行，預設只驗證。發布時部署同一份已驗證的靜態產物，不提交 node_modules、dist、金鑰或個資。
