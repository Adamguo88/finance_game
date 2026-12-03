# 現行驗證與發布證據
更新：2026-12-03（Asia/Taipei）。下列產品結果為既有實測紀錄，本次文件整理未重跑產品套件。歷史切片與完整命令輸出可由 Git 歷史查閱；參考算例不等同完整產品驗收。

## 最新本地：投資／環境核心
Codex Cloud Linux本地：27檔／554項單元測試、typecheck及NEXT_PUBLIC_BASE_PATH=/finance_game production build通過。八類strict事件接同一resolveState／simulate，原C17–C21八組JSON expected以真正生產adapter全數核對，未改expected；新增28項核心測試含期初報酬、投入／贖回與費用、負報酬取整、明確預算優先、保費實際成本、可變利率首付前保存／全清利息、重估互斥、超額贖回、溢出、完整引用重指定、未來終止假設、分支鎖定／隔離及history／JSON往返。首輪三項失敗為測試訊息斷言、sequence碰撞及共用測試物件被修改，修正測試資料隔離及斷言後完整554項通過，未改固定數值expected掩蓋錯誤。

同一正式/finance_game/靜態out、scripts/serve-static.mjs（3121）與/usr/bin/chromium：新增投資核心JSON重播／回溯／回顧／保存1／1 E2E通過（4.6秒），既有完整85／85通過（4.6分鐘），合計86項。既有家庭、交通、退休、醫療三桌面聯合流程及390響應式回歸維持通過；新投資尚無卡牌／專屬總覽／完整視覺預覽，不能用此JSON入口測試冒稱完整投資產品驗收。

投資核心 `949c1a3` 已提交上傳，產品自動開發目標維持暫停；本批核心未發布。#49／全 PC 仍未完成，恢復時依 NEXT_PHASE 接卡牌及總覽。

## 已交付產品與發布
| 能力 | 本地紀錄 | 已驗證／部署 SHA | Actions 與驗收矩陣 |
|---|---|---|---|
| 家庭教育 | 334 單元、44 E2E、型別與正式建置 | `7a0e17e` | [發布 46837970891](https://github.com/Adamguo88/finance_game/actions/runs/46837970891) · [驗收](FAMILY_PC_ACCEPTANCE.md) |
| 交通／負債 | 405 單元、61 E2E、型別與正式建置 | `25c7573` | [發布 46896028657](https://github.com/Adamguo88/finance_game/actions/runs/46896028657) · [驗收](TRANSPORT_PC_ACCEPTANCE.md) |
| 退休／再就業 | 459 單元、71 E2E、型別與正式建置 | `1709f0c` | [發布 46903196061](https://github.com/Adamguo88/finance_game/actions/runs/46903196061) · [驗收](RETIREMENT_PC_ACCEPTANCE.md) |
| 醫療保障 | 526 單元、85 E2E、型別與正式建置 | `5566350` | [發布 46911558606](https://github.com/Adamguo88/finance_game/actions/runs/46911558606) · [驗收](MEDICAL_PC_ACCEPTANCE.md) |

以上 Actions 均已有同 SHA 驗證與部署成功紀錄。最新已記錄正式產物為醫療批次 `5566350`；投資核心 `949c1a3` 尚未發布。各群三桌面矩陣保留固定數字及來源／分支／保存流程，不以已結案比例代替全 PC 驗收。

## 未驗收與限制
- 投資八卡／專屬總覽／完整預覽及三桌面聯合產品流程尚未完成，#49／#89／#90 保留。
- #50–#55、#23 與持續世界／完整事件演出待續；Pixi 短轉場不代表 SVG 或持續動畫已完成。
- 真人核心流程、Windows／macOS 目標瀏覽器、硬體效能／長期記憶體與最大資料互動延遲未完成。Linux Chromium 自動化不能代替上述證據，#6／#24 保留，#25 不提前。
- 先前正式 Pages HTTP 抽查遭環境代理 CONNECT 403，未取得頁面內容；Actions 部署成功不等於正式站人工驗收。

## 查核命令
產品批次的必要命令與同份正式產物 E2E 方法見 [CI](CI.md)。文件整理僅檢查內容、相對連結、Git 差異與工作流程結構，不單獨觸發完整驗證／部署。

## 2026-12-03 文件與議題整理
以 main `949c1a3` 為產品基準。#88 核心完成結案；保留 #6、#23、#24、#25、#49–#55、#89、#90，共 13 項現行及未來議題，重寫過時責任，歷史議題／PR／commit 不改寫。

合併後刪除 6 份重複文件：ITEMIZED_WORKSPACE、INITIAL_DETAILS → PC_UX；ITEMIZED_EVENTS → EVENT_WORKFLOW；ITEMIZED_FINANCIAL_CONTRACT、ITEMIZED_MUTATIONS → ARCHITECTURE；AVATAR_PRESENTATION → PRESENTATION。保留全部財務契約、兩份固定 JSON 算例及四群驗收矩陣；開發路線、接續佇列與驗證總表移除過時流水帳，新增文件索引。

本次執行相對文件連結檢查（91 個）、刪除文件引用掃描、固定算例無變更檢查及 git diff --check。YAML 解析及前後結構比對通過：只改 workflow／run／輸入說明與 job／step 顯示名稱，命令、觸發、權限、識別字、依賴、部署環境及產物設定維持一致。現行與後續議題／PR／commit／Actions 繁體中文規則加入 AGENTS。

本次不改產品程式、API、資料格式或財務公式，未重跑單元／E2E／建置，未觸發 Actions 或 Pages 發布；產品自動開發仍暫停。繁體中文的新 Actions 顯示名稱將在下次正常發布出現，既有執行紀錄保持原樣。
