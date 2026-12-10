# 視覺改版：溫暖插畫自然風（Claude Code，session_01ATyt3EYvGUDUYy4URYyQsz）

日期：2026-12-09　分支：redesign-presentation（未 commit、未部署）

## 決策
- 參考 Pinterest「網頁」搜尋結果（台灣觀光／品牌站：彰濱水樂園、夢想果園等插畫風）。
- 使用者選「溫暖插畫自然風」，並決定在 12/08 未提交的結構調整之上改版。
- 只改視覺、不動 JSX 結構；裝飾全用 CSS data URI，符合 `_headers` CSP（不載外部字型，故未換字體）。

## 變更
- `src/styles.css` `:root` 改色票（米白 #fbf6ea、草綠 #2f6b3f），案例頁、/cases/、/services/、/resume/ 跟著換色。
- `src/portfolio.css` 檔尾追加「2026-12-09 改版」整段覆寫：點狀紙紋底、小太陽字標、位移陰影按鈕與貼紙卡片、hero 丘陵、作品區草地漸層、葉子／雲朵裝飾、波浪分隔、深綠聯絡區、熱力圖改草綠階。
- 順手修：「看全部 25 個案例」按鈕箭頭折行（`.featured-strip a` 的 grid 蓋過 `.featured-all`）。

## 驗收
- `pnpm build`、`pnpm test:ui`、`pnpm test:analytics` PASS。
- Playwright 截圖：首頁 390px、案例 15、/cases/、/services/ 390px 皆無水平溢位。

## 回退
- 刪除 `portfolio.css` 檔尾「2026-12-09 改版」整段，並還原 `styles.css` `:root` 色票。

## 未解
- 12/08 未提交改動與本次改版都還沒 commit，待使用者決定。
- 案例頁內文（public/case.css）只換色票，沒加插畫裝飾。

## 追加：參考 Pinterest「求職作品集」（同日）
- 「網頁」那組只實地看了彰濱水樂園（水滴形照片遮罩、手繪海豚、弧形標語）。使用者改給「求職作品集」搜尋，裡面多是 A4 履歷和投影片範本：都有本人照片、名字當主標、直線時間軸、技能做成圖示或標籤。
- 使用者核准照建議做：照片欄位、/resume/ 套自然風、專長改工具標籤；夢想果園、天祐食品等站不再看。
- `scripts/build-cases.mjs`：履歷頁開頭改為照片＋姓名（有 `public/images/profile.jpg` 就顯示照片，沒有就用字母 T 頭像）；專長以「、」拆成標籤；case.css 版本改為 `?v=20261209-nature`。
- `public/case.css`：履歷頁的照片、虛線時間軸配陽光黃節點、經歷卡片、標籤，列印樣式另外收斂。
- `src/App.tsx`：「關於」區塊加頭像與姓名（`profilePhoto` 常數，目前是 null，顯示佔位頭像）；`portfolio.css` 補對應樣式。
- 驗收：build、test:ui、test:analytics 通過；履歷頁 1366／390 寬截圖都沒有水平溢位。
- 未解：真照片待使用者提供；PDF 履歷檔不存在，所以下載按鈕不會出現（原本就是這樣）；全部變更都還沒 commit。

## 追加：頭像與替代版本（同日）
- 頭像由 `images/hero_banner.png` 右側人像裁成 400×400 → `public/images/profile.jpg`；`App.tsx` 的 `profilePhoto` 指向它。履歷頁偵測到檔案自動顯示。
- 使用者問有沒有別的版本：另做 B 復古編輯風、C 黃色求職履歷風，只在 scratchpad 以注入 CSS 截圖比較（`variants/compare.html`），沒寫進專案。待使用者選定。

## 追加：v2 整個重做（同日，分支 redesign-v2）
- 使用者要求「整個破壞重做」，選「以 C 黃色履歷風為基礎重排」、範圍「首頁＋履歷頁」，並要參考先前給的兩組 Pinterest。
- 動手前：`git switch -c redesign-v2`（帶著未提交變更），工作區 diff 備份到 scratchpad `backup-before-v2.patch`。
- `src/App.tsx` 全部重寫：照片＋姓名開場、三個事實數字、01 代表成果（15／20／21）、其他精選（13／14／01）、02 經歷時間軸＋專長（讀 `src/data/resume.json`，首頁不放案例連結）、03 產出節奏（OutputStats）、04 做事方法、05 聯絡。首頁仍只連 6 個精選案例，GA 事件與入口名稱不變。
- 新增 `src/home.css`（取代 `portfolio.css` 的 import；舊檔保留未刪）；`styles.css` 色票改白／黑／黃；`case.css` 履歷段落改黃色名片＋黑色時間軸，版本 `?v=20261209-v2`；`index.html` preload 改大頭照。
- 中途誤下 `git rm --cached src/portfolio.css`，已用 `git reset` 還原，檔案內容未受影響。
- 驗收：build、test:ui、test:analytics PASS；首頁 1366／390、履歷 1366／390、案例頁截圖皆無水平溢位。
- 未解：未 commit（含 12/08 他人改動，等使用者決定）；`portfolio.css` 已不再使用，要刪待確認；未部署。

## v3 單頁履歷（使用者回「沒啥改阿==」後，選我推薦的方向）

- 決策：首頁改成單頁履歷。左欄 sticky（照片、聯絡 CTA、兩個身分入口、專長、學歷與證照、LinkedIn／GitHub），右欄是摘要＋經歷時間軸，九九峰那段拆成 A 廣告／B 官網改版／C 營運系統，案例縮圖直接嵌在各段下面；手機版左欄變成頁首名片。
- 文案只用 resume.json、projects.ts 與舊版 App 既有事實；觀點素材庫查無求職相關筆記。
- 首頁 /case/ 連結維持 6 個（15、20、21、01、13、14）；15 的卡片連 /reports/ads/，另加文字連結到 /case/15。
- 改動：`src/App.tsx` 重寫、`src/home.css` 重寫（v2 版備份在 scratchpad `home-v2.css`）。/resume/ 保留為列印版。
- 驗收：pnpm build、test:ui、test:analytics 全通過；1366／390 截圖無水平溢位。
- 未決：commit、刪除 `src/portfolio.css`、部署、淺色背景照片。

## v4 單欄（使用者問「為什麼要兩個欄位」後要求改單欄）

- 結構：頂端 sticky 導覽（Toyo Chang＋經歷／專長／工作紀錄／服務／聯絡）→ 黃色名片帶（照片、姓名、主張大標、摘要、CTA＋兩個身分入口、三格事實）→ 經歷時間軸（嵌案例）→ 專長與學歷（新區塊 #skills）→ 產出節奏 → 做事方法 → 聯絡。內容寬 1040px。
- 兩欄版備份：scratchpad `App-v3-twocol.tsx`、`home-v3-twocol.css`。
- 驗收：build、test:ui、test:analytics 通過；1366／390 無水平溢位。

## 前版預覽與 v1 履歷頁重排

- 前版重建供比較：v1（worktree `scratchpad/wt-v1`，HEAD＋backup-before-v2.patch）:4181、v2（App 由對話紀錄還原）:4182、v3:4183、v4（工作區）:4180。
- 使用者要求「改整個排版」v1 的 /resume/：改成頁首名片卡（照片、姓名、簡介、寄信／LinkedIn／GitHub 按鈕）＋兩欄（左經歷卡片、日期改成卡片內標籤；右欄專長／學歷／證照，桌機 sticky），手機與列印收成一欄。只改 worktree 的 `scripts/build-cases.mjs`、`public/case.css`（case.css?v=20261209-nature-b），工作區未動。

## 選定 v2、配色比較、首頁拿掉經歷

- 使用者：「用v2好了 顏色改看看」→ 工作區 App.tsx／home.css 換回 v2（v4 備份 scratchpad `App-v4.tsx`、`home-v4.css`）。寫死的顏色改成變數（home.css `--accent-deep`、`--heat-1`、`--heat-3`；case.css v2 區塊 #111 → var(--ink)）。
- 三組配色 build 在 scratchpad `builds/`：green（墨綠＋芥末黃）:4184、navy（海軍藍＋珊瑚）:4185、mint（黑＋薄荷）:4186；原黃色 :4180。配色尚未選定，工作區仍為黃色。
- 使用者：「履歷內容不要放首頁 放在履歷頁就好」→ 刪除首頁 Experience 區塊（經歷時間軸＋專長），導覽「經歷」改連 /resume/，區塊編號改為 01 代表成果／02 產出節奏／03 做事方法／04 聯絡。順手修正不存在的 PDF 文案（「可下載 PDF」「經歷與 PDF 履歷」）。
- 驗收：build、test:ui、test:analytics 通過。
- v1（worktree）首頁也拿掉「懂現場，也動手做」自介段（照片＋三段文字），保留廣告投放經歷與做事方法；補 CSS 去掉多餘的上方虛線；修正不存在的 PDF 文案。

## 定案：採用 v1

- 使用者：「好 用這個版本」→ 以 worktree `wt-v1` 為準套回工作區。實際不同的 6 檔（index.html、public/case.css、scripts/build-cases.mjs、src/App.tsx、src/portfolio.css、src/styles.css）以 LF 覆蓋；其餘差異僅換行字元。刪除 v2 專用的 `src/home.css`（本 session 產生）。
- 套用前的 v2 狀態備份在 scratchpad `backup-v2-final/`。
- 驗收：build、test:ui、test:analytics 通過；4180 首頁為 v1 且無「懂現場」段，/resume/ 為名片卡＋兩欄。
- 未決：commit、部署、照片背景、清理 scratchpad worktree 與 4181–4186 預覽。
- /verify 稽核：無 Critical／High／Medium；4 項 Low 已修正（刪除 portfolio.css 的 about-layout／intro／text／name／portrait 死樣式、case.css 的 resume-hero／resume-actions／resume-link 死樣式；build-cases.mjs 註解移除 PDF 說法；.rv-side 改為寬度大於 900px 且高度至少 900px 才 sticky），case.css?v=20261209-nature-c。build、test:ui、test:analytics 通過後 commit 到 redesign-v2。

## 大頭照換淺色、清理預覽伺服器

- 停止 4181–4186 預覽伺服器（保留 4180 與 5191 dev server）。
- 大頭照：從 `images/hero_banner.png` 重新裁切 (1185,10,1625,450)，用本機已快取的 rembg u2net 去背（未下載任何檔案），只對頭髮區的原圖亮點做 inpaint（形態學補洞會把邊緣撐出去，已放棄），合成到淺綠 #e8efd6 底，400×400，約 24KB。米白版因與名片卡同色而未採用。舊深紫版備份在 scratchpad `photo/profile-old-dark.jpg`。

## 部署

- 使用者：「部屬」。master 快轉合併 redesign-v2 並 push（4320389..47c4ef9，含先前已在分支上的 3bcdc96、bd7b1e1），由 Cloudflare Pages Git 整合部署，約 40 秒上線。GitHub 身分 s110905 與遠端相符。
- 正式站驗收：/、/resume/、/cases/、/services/、/case/01-summer-camp/、/reports/ads/ 皆 200；/resume/ 為名片卡版、case.css?v=20261209-nature-c；profile.jpg 24075 bytes。
- 回退：Cloudflare Pages 後台回退到前一個 production deployment，或 `git revert` 後 push master。
- 部署後停止 4180 預覽與 5191 dev server（使用者要求）。尚缺：獨立 context 審查（本次只有同 context 的 /verify）。

## 補做：獨立審查與清理

- 使用者：「缺的弄一弄」。
- 清理更正：TaskStop 只結束外層 bash，底下約 40 個 vite／node 程序仍在跑，先前兩次「已停」回報錯誤。已用 Get-CimInstance＋Stop-Process 全部結束，確認 4180–4186、5191 無監聽；移除 wt-v1 的 node_modules junction、`git worktree remove`＋`prune`。
- 獨立審查（Code Reviewer agent，獨立 context，唯讀審 4320389..47c4ef9）：無阻斷級，不需回退。
  - 已修：`/reports/ads/` 缺 `</header>` 導致整頁被包進 header；test-ui 的頁面存在檢查被 vite preview SPA fallback 架空（改驗 `.hub-page`／`.rv-page`）；test-analytics 補檢 /services/、/resume/ 的案例連結；刪掉報告頁「比較四個活動成本」這句（比較表已移除）；App.tsx 過時註解。
  - 未修（待使用者決定）：/services/、/resume/ 的寄信按鈕沒有 GA contact_click（ga.js 只收 case_cta），屬量測缺口；頁尾年份跨年後會 hydration mismatch（年底前重建即可）；`public/reports/ads/report.js` 已無引用；portfolio.css 約 30 條舊元件死樣式；首頁 About 標題層級從 h3 開始。
- 驗收：build、test:analytics、test:ui 通過。上述修正已 commit 到 redesign-v2，尚未部署。
- 使用者：「部屬」。`git push origin redesign-v2:master`（47c4ef9..671271a，快轉），約 40 秒上線；正式站 /reports/ads/ 已有 `</header>`、「四個活動」句已移除，6 個主要頁面皆 200。回退：Cloudflare Pages 回到前一個 deployment，或 revert 後 push master。
- 使用者：「GA 補一下」。ga.js 的 contact_click 新增不帶 case_slug 的入口白名單：services_ads_cta、services_system_cta、services_email、resume_cta（case_cta 仍要求 slug）；build-cases 四個寄信連結加 data-ga-*；test-analytics 補契約與「/services/、/resume/ 所有 mailto 都要有白名單入口」。build、兩項測試通過，commit 到 redesign-v2，待部署。
- 使用者：「好」。push redesign-v2:master（671271a..24364c7），約 40 秒上線；正式站 ga.js 含新白名單、/services/ 三個與 /resume/ 一個入口已掛上，主要頁面皆 200。
- 使用者：「清一下」。刪除 public/reports/ads/report.js（無引用）、portfolio.css 48 條舊元件規則（product-strip、index-*、project-index、hero-actions、advertising-metrics）；首頁 About 區補 visually-hidden 的 h2「經歷與做事方法」，.visually-hidden 改成全域。build、兩項測試通過；375／1280 首頁總高與 About 區高度和正式站完全相同。commit 到 redesign-v2，待部署。
- 使用者：「好」。push redesign-v2:master（24364c7..332b60b），約 40 秒上線；首頁已有 about-title、report.js 回 404，主要頁面皆 200。
