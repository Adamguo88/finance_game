# #51 第一批：事件到達操作驗收

## 已實作範圍
連續播放到達卡牌月停鐘、完整生產排序後的同月逐張參數、各人生當月世界與原序資金、略過留在本月、最後一張明按繼續、手動回看、危機優先、終點不可再播放。導覽不提交財務修改或history。

| 檢查 | 自動證據 |
|---|---|
| 同月收入／消費順序、全部金流非單張貢獻 | event-arrival單元、生產orderEvents及event-arrival E2E |
| 前月依賴不被取月投影誤判 | event-arrival單元 |
| 比較同名卡牌不去重／來源隔離 | event-arrival單元及比較回看E2E |
| 三桌面參數→生活與資金→下一張→繼續 | event-arrival E2E 1280×800、1440×900、1920×1080 |
| 跳月不補播、手動查看、Escape與焦點返回 | event-arrival E2E；切換時標題獲焦，關閉回播放列 |
| 減少動畫／無WebGL可操作 | event-arrival E2E透過系統reduce及停用canvas驗SVG |
| 同月缺口只開危機，關閉後可回看 | event-arrival及gap-decision E2E |
| 終點可回看且不能超期播放 | event-arrival終點E2E |
| 導覽不修改歷史或資料 | 各流程JSON前後相等；既有保存／分支回歸 |

執行結果與SHA以[VALIDATION](VALIDATION.md)為準。本表不代替真人操作／硬體效能或跨瀏覽器驗收。完整逐事件區域與資金動畫、新卡拖入、#92週期與長約整合仍待續，#51維持開啟。
