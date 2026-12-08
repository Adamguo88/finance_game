# Firefox 與正式站驗收（2026-12-08）

使用者更新來源白名單後，重新套用並核對 restricted 實際生效設定，保留原有效授權。三個已核准網域均已可用：cdn.playwright.dev、playwright.download.prss.microsoft.com、adamguo88.github.io。正式站 HTTP 200；Firefox 159（Playwright build 1572）與 WebKit 27.2（build 2388）下載成功。

## 正式站

產品來源為 `63eaea6d35f46a9dedea1ba7a242e68c62fdce3d`，網址 https://adamguo88.github.io/finance_game/ 。Cloud Linux／Firefox 159.0／1440×900 實際操作通過：

- 一次性遊戲說明、啟動範例人生。
- 搜尋加薪、選牌、設定月收入 60,000 元、完整期間預覽、確認。
- 第 1 月顯示本月收入 60,000 元。
- 建立分支，顯示兩個人生世界比較。
- 重整後不再提供返回原局；本局結束。
- 全流程未收到 pageerror。

Firefox 起初不信任 Cloud 代理憑證；將機器既有 `environment-proxy-ca.crt` 匯入獨立暫存測試 profile 後通過，沒有關閉 TLS 驗證或使用 ignoreHTTPSErrors。檔案系統隔離內 Firefox 無法讀取 profile；經工具核准在正常 Cloud 執行環境執行，沒有修改 sandbox 設定。

## 測試執行紀錄

先跑 13 項核心／長人生／提示測試，12 通過，1 項 trace 關閉失敗。原因為第二輪測試過早開始並共用預設 test-results，清掉第一輪仍在使用的 trace；第二輪首項退休測試也受到影響。改用獨立輸出目錄重跑退休 1280 與提示 1920，2 項均通過（29.9 秒）。不把該次 12/13 寫為全通過，也不調整產品或測試斷言掩蓋錯誤。

完整套件原始執行：194 項，189 通過、5 未通過、0 跳過，耗時 814.1 秒。原始失敗保留於[精簡逐項證據](fixtures/firefox-full-acceptance.json)，不能寫成單輪全通過。

- 退休 1280：共用 trace 目錄衝突，獨立重跑通過。
- 鍵盤焦點：獨立重現後，發現 Firefox 原生 Tab 順序包含可捲動的 form。測試補上 form→月份欄位及反向路徑的明確斷言，保留首尾循環、Escape 還原、財務與 history 不變檢查；Firefox 與 Chromium 各 1 項重驗通過，typecheck 通過。產品程式未改。
- 兩項非靜音到期音效：預期振盪器 2 次、實際 0 次。獨立原生 Web Audio 按鈕檢查顯示 AudioContext suspended，1.5 秒後 resume 仍 pending；此環境未完成音訊啟用，尚不能斷定其他 Firefox 平台也會失敗。仍列未通過，不注入假的 AudioContext 取代發聲驗收。
- WebGL 世界連續性：原測試用 Chromium SwiftShader 旗標強制要求 Pixi，Firefox 此環境實際採 SVG，因此失敗。強制 SVG 的世界連續性案例已在同輪通過；不以它替代 Firefox WebGL 證據，也不跳過原測試取得全綠。

合併原始結果與獨立重驗，已有 191/194 項 Firefox 案例通過證據；其餘 3 項為上述音效及 WebGL 待驗收。沒有宣稱完整 Firefox 或完整 PC 全部完成。[正式站核心流程證據](fixtures/firefox-production-acceptance.json)與本地完整套件分列。

## WebKit 暫緩

WebKit 缺少 libgtk-4、libgraphene、libharfbuzz-icu、libmanette、libhyphen、libGLESv2。既有 Debian 套件來源 snapshot.debian.org 回傳代理 403，套件索引未取得，沒有完成函式庫安裝。使用者明確選擇「先完成 Firefox，WebKit 暫緩」，因此不新增該網域、不再嘗試安裝或執行 WebKit。

本批 Linux Firefox 自動化與正式站檢查不代表 Windows／Firefox 實機、Edge、macOS Safari、硬體 FPS 或完整 PC／Mobile 已驗收。先前 Windows／Chrome「流程可以理解」回饋仍依原範圍分列。
