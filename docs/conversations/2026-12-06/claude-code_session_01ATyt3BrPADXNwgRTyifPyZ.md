# 作品集改走行銷取向（Claude Code，session_01ATyt3BrPADXNwgRTyifPyZ）

日期：2026-12-06　分支：redesign-presentation（未 commit、未部署）

## 決策（使用者選定）
- 範圍：首頁＋全部 25 個案例頁；`/reports/ads/` 不動。
- 技術內容：網站頁面拿掉，README 保留原文。
- 誇大程度：語氣放大、數字照實，不新增或放大任何數字與事實。

## 變更
- 25 個 `case.json`：summary、role、stage、beforeAfter、圖說改白話；`keep` 拿掉技術段落（多數設為 `[]`）；01 刪除 `flow`。metrics 的 value/kind/period/source 未動（腳本比對過）。17–25 的檔案被重新格式化（2 空格縮排、LF），diff 行數因此變多。
- `scripts/build-cases.mjs`：頁首不再顯示「技術」標籤；示範影片說明去掉術語。
- `src/App.tsx`：Hero 標題與副標、三大專長、廣告與官網區塊、關於、工作方法、聯絡標題改寫。
- `src/data/projects.ts`：各案 proof 改白話；標題「Meta 廣告戰情室」→「廣告成效戰情室」、「ERP Spider 數據整合」→「ERP 報表自動抓取」、「POS Autoclicker」→「POS 自動操作小幫手」。
- `src/OutputStats.tsx`：「筆程式提交」→「次程式更新」。
- 子代理標出的誇大句已收回：21「反而變快」「絕不空白」、17「一次通過」「不用再對帳」、20「最有效」、16「一鍵還原」、14「角落」、08「完全不用動」、03「各說各話」、23「不怕吵架」；12 的定位說法依示範影片說明改成「即時算出離景點多遠」。

## 驗收
`pnpm build`、`pnpm test:ui`、`pnpm test:analytics` PASS；本機預覽 http://localhost:4173/。

## 未解
- 尚未 commit、未部署，等使用者看過預覽。
- 案例頁標題取自 README 第一行（例如「ERP Spider」「POS-Autoclicker」「先確認剪接單，再渲染」），README 依決策沒改，所以頁面標題仍偏技術。13 號保留的「系統策略」段仍有一處 n8n。
- `index.html` 的 title「MarTech Engineer」與搜尋描述未改（影響搜尋結果，待決定）。
- 01 匯款確認「1 小時內」仍待使用者決定（沿用前次未解）。

## 追加：案例排序（同日，使用者選「廣告優先，全站統一」）
- `src/data/projects.ts` 的 `importanceOrder` 改為廣告與成效案在前（15、20、21、16、14、01…），開發中的放最後；`showcase.json` featured 同步為前 6 案。
- 案例頁原本照資料夾編號 01→25，現在 `build-cases.mjs` 從 `entry-server` 讀同一份 `importanceOrder`，頁首 CASE 編號與上一個／下一個都照首頁順序（`entry-server.tsx` 多匯出 importanceOrder）。
- 驗收：build、test:ui、test:analytics PASS；從第 1 案沿「下一個案例」走完 25 頁，順序與首頁一致。

## 追加：標題、分享卡、夏令營與部署（同日，使用者：「部屬 2都處理」）
- 案例頁標題：`case.json` 新增 `title` 欄位覆寫 README 第一行（README 不動），8 案改白話（03、06、07、08、15、18、22、25）。
- 網站標題與描述：`index.html` 與案例頁的 site_name、頁首小字由「MarTech Engineer」改為「廣告代操與營運系統」；搜尋描述、JSON-LD jobTitle 同步。
- 社群分享卡改用新標語，另存 `og-cover-v3.jpg`（換網址才會讓 LINE／FB 重抓），所有引用改到 v3；v2 檔案保留。
- 夏令營：使用者選「不寫數字」，刪除「1 小時內」匯款確認指標，對照表改為「財務照著對，不用再一筆一筆翻」。根目錄 README.md 第 33 行仍有「1 小時內」與「100+ 小時」（不在網站上）。
- 稽核（/verify）：無嚴重／高／中問題；metrics 數值與 links 與改版前相同（夏令營刪除的那項除外）。
