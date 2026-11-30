# 當前開發佇列：家庭、生養與教育

更新：2026-11-30（Asia/Taipei），基準main `a17c767`。完整短／中／長期目標以[ROADMAP.md](ROADMAP.md)為準，逐項責任與完成證據見[PC_SCOPE.md](PC_SCOPE.md)；即時狀態須回讀GitHub，不把下表當已完成宣告。

## 下一個執行項目

**#27／#42–#44短期底座已交付，正在#69家庭模型與schema6底座；#23報表仍在中期功能群之後。** #28／#29的角色與初始化明細已交付，分項引擎另由#42–#44擴充；四張現有卡片不能代表完整事件庫。已合併#27契約交付（PR #57）：[完整事件清單及參考算例](PC_EVENT_CONTRACT.md)。分項模型／引擎與遷移domain已交付；PR #65已交付的讀取／保存見[ITEMIZED_WORKSPACE.md](ITEMIZED_WORKSPACE.md)，#43完整遷移精靈由PR #67交付；PR #66修改管理與命名分支已合併，見[ITEMIZED_MUTATIONS.md](ITEMIZED_MUTATIONS.md)。

| 順序 | Issue | 交付 | 啟動前置 |
|---|---|---|---|
| 1／已完成 | [#27](https://github.com/Adamguo88/finance_game/issues/27) | 原始PC需求、事件清單及數值／關聯契約盤點 | #15已完成，回讀main及原討論 |
| 2／已交付契約 | [#42](https://github.com/Adamguo88/finance_game/issues/42) | 分項實體、穩定ID、生命週期、事件目標與版本契約；[分項契約](ITEMIZED_FINANCIAL_CONTRACT.md) | #27完成 |
| 3／已完成 | [#43](https://github.com/Adamguo88/finance_game/issues/43) | 新引擎／存檔與顯式遷移 | #42完成且契約可測 |
| 4／已完成 | [#44](https://github.com/Adamguo88/finance_game/issues/44) | 既有事件可指定財務項目 | #43完成 |

PR #68（#44）已合併 main `8758c0c`：head CI 46338140857、main CI 46338497068、Pages 46338497066 均 success，371單元／完整80 E2E通過。指定事件、初始分項及引用重新指定／一次提交已交付，使用方式見[ITEMIZED_EVENTS](ITEMIZED_EVENTS.md)。真人／全PC閘門仍保留。

## #45 可執行切片

[家庭教育契約](FAMILY_EDUCATION_CONTRACT.md)定義C05–C08、engine4／schema6候選、生命週期／終止／同月順序、非遞迴封存、數值例及PC流程。契約由PR #75合併main `315ab3f`，head CI 46340558665、main CI 46340886666、Pages 46340886671均success（393單元／80 E2E）。#69前置已解除；[V4模型與引用驗證](V4_MODEL.md)已由PR #76交付main `a17c767`，head CI 46342617279、main CI 46343049243、Pages 46343049289均success（461單元／80 E2E）。[schema6封存與候選](SCHEMA6_ARCHIVE.md)為第二切片；原子manager／分支／確認協定仍待續作。契約及domain切片不註冊新格式，#69/#45仍未完成。

| 順序 | 子issue | 交付／前置 |
|---|---|---|
| A | [#69](https://github.com/Adamguo88/finance_game/issues/69) | 進行中：V4模型已交付；schema6封存／升級候選第二切片；原子manager待續 |
| B | [#70](https://github.com/Adamguo88/finance_game/issues/70) | V4金流引擎與production算例adapter；#69後 |
| C | [#71](https://github.com/Adamguo88/finance_game/issues/71) | 真實下載／顯式升級、混合工作室與schema6產品入口；#69/#70後 |
| D | [#72](https://github.com/Adamguo88/finance_game/issues/72) | 家庭關係、一次收支與來源啟閉、家庭區域／回顧；#71後 |
| E | [#73](https://github.com/Adamguo88/finance_game/issues/73) | 扶養教育分段計畫／明確終止、教育區域／回顧；#72後 |
| F | [#74](https://github.com/Adamguo88/finance_game/issues/74) | PC聯合驗收／#24證據；#69–#73全部完成後 |

先核心數值與舊版不變，再產品入口及完整垂直流程；#45須等全部已納入子功能，不能因本契約或子issue已建立就結案。最高風險為#69/#71跨版baseline／封存、#70同月金流及#73鎖定計畫的未來取消；各切片完成以驗收而非日期承諾判定。

短期已交付的數值驗收包括：薪資5萬＋兼職1萬，只中斷指定收入；調薪僅改目標；兩筆債務各自還款；租金、生活費與本金不重複。確認前不改工作，原始備份、歷史、角色、分支隔離與舊版結果完整保留。

## 後續佇列與拆分

#44完成後依序：#45家庭教育 → #46交通／資產負債 → #47退休 → #48醫療保險 → #49投資環境 → #50危機應對 → #51演出／世界／時間軸 → #52分支／比較 → #53目標指標 → #54圖像回顧 → #55多存檔 → #23報表。每群先契約，再建立去重且可驗收的子實作issues；主追蹤項須等已納入子功能全部完成才結案。

#6真人清單可依實際操作記錄；#24須對所有新增功能及最終版本整體驗收，不能只沿用舊版本結果。#24完成後才啟動#25行動端；其他長期方向只在ROADMAP待決策。

## 每次開發的固定步驟

1. 核對ROADMAP、PC_SCOPE與GitHub前置，確認任務範圍與契約。
2. 先數值／資料不變量，再表單／預覽、場景與端到端流程；新公式按版本及顯式遷移交付。
3. 執行適當回歸與既有CI，記錄未測項；核對PR最新head，不以功能分支push代替檢查。
4. 依既有授權通過後合併，main CI與Pages另行核對，再更新issue與下一個可執行項目。

已收到後續開發指令，沿本佇列持續執行。PR #57已合併，head CI 45772121540、main CI 45772426844及Pages 45772426835均success，#42前置已解除；不以參考算例代替新引擎驗收。

#42契約由PR #58合併main `7a2a035`，head CI 45773218715 success。#43模型／引擎／codec、讀取保存、修改分支與完整遷移精靈皆已交付，匯入經完整容器及全期間數值驗證；#43已結案。

#43產品遷移精靈見[ITEMIZED_MIGRATION_UI.md](ITEMIZED_MIGRATION_UI.md)：實際原始備份下載、整樹選擇、逐版配對、全月差異及確認後另存；PR #67 head CI 45957364419、main CI 45957655449、Pages 45957655517均success，338單元及完整72 E2E通過；正式站額外HTTP抽查受環境網路限制，未代替真人驗收。#44四事件、初始分項與原子引用修改已由PR #68交付，最新證據見本頁前段及VALIDATION。
