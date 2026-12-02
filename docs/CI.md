# 批次驗證與手動發布
更新：2026-12-02，依使用者確認的新流程。舊逐PR、main push重跑與Pages重複建置已移除。

## 發布授權
使用者2026-12-02已授權代理完成一批功能及必要驗證後，自行判斷並觸發workflow_dispatch、核對結果、繼續開發，不逐次詢問。GH_TOKEN由執行環境Secret提供，僅用於此repo的Actions操作，不印出或寫入檔案／Git。無新版產品時不為測試權限觸發重複CI；純文件契約併入下一產品批次。既有工作流程仍是明確觸發，每次push不自動發布。

## 日常開發
直接main開發，小commit可推送備份，不自動執行CI或部署。先讀本機規格及Git；GitHub外掛只在缺必要資訊、批次狀態同步或發布時使用。修改期間跑相關單元測試；型別／介面改動補型別或E2E。純文件檢查內容／連結／diff，不重跑整套。

批次完成：`npm test`、`npm run typecheck`、`NEXT_PUBLIC_BASE_PATH=/finance_game npm run build`，再對同一靜態產物執行E2E。開發測試及發布驗證分工，沒有新變更／失敗／未決疑慮就不反覆重跑。

## 單一workflow
`.github/workflows/release.yml`僅workflow_dispatch；只能main。Node24與npm cache、npm ci、完整單元、typecheck、一次正式basePath build、Chromium E2E，成功才將該份out上傳Pages。deploy job不重新安裝、測試或建置。可用deploy=false只驗證、不部署。

先用Actions頁面或可用CLI手動觸發一次，確認SHA；同SHA已有成功發布且沒有新需求，不再重跑。等待時繼續獨立工作或回報稍後查結果，不頻繁輪詢；有失敗才讀失敗步驟與必要日誌。發布結果集中查一次，進行中就只記錄已觸發，不假裝已部署。

## 本機正式產物驗證
```sh
NEXT_PUBLIC_BASE_PATH=/finance_game npm run build
NEXT_PUBLIC_BASE_PATH=/finance_game PORT=3121 node scripts/serve-static.mjs
```
另開終端：
```sh
PLAYWRIGHT_BASE_URL=http://127.0.0.1:3121 PLAYWRIGHT_ENTRY_PATH=/finance_game/ npm run test:e2e
```
可用PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH指定已安裝Chromium；Actions使用Playwright管理的瀏覽器。預覽伺服器只供本機驗證，不是產品後端。

網站：https://adamguo88.github.io/finance_game/ 。本地成功不代表遠端發布或真人驗收成功，結果需分列。
