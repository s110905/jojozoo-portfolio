# 2026-12-09 104 履歷改寫、LinkedIn 草稿、/resume/ 頁

工具：Claude Code｜Session：01ATyt3E8tuDqpgZJdYqrRA7

## 決策
- 對外履歷（104、LinkedIn、/resume/）的數字一律以作品集 `src/data/projects.ts` 為準；104 原本的「1 小時內、100+、200+、182 小時」全部移除（與 commit 47052cb、989f99c 一致）。
- 104 專案經歷只留有可引用成果的 8 項，O2O 領券、購票試算器、小小畫家、POS 小幫手移出（作品集仍有）。
- LinkedIn 只給草稿由使用者自貼；不寫「正在找工作」，建議用 Open to Work 僅限招募人員。

## 變更
- 新增 `src/data/resume.json`，`/resume/` 頁可產生（原本因缺檔而 404）；`npm run build` 通過，5 個案例連結都存在。未 commit。PDF 履歷（`public/resume/toyo-chang-resume.pdf`）仍未提供。
- 104 履歷「咖啡」（vno=75efud1df，經使用者確認後寫入）：個人簡介、個人格言、個人網站連結（改為 toyo-chang.pages.dev）、九九峰工作內容、擅長工具說明與標籤（移除 Apache SOAP、DHTML、Dreamweaver、FrontPage、XHTML、Internet Explorer）、自傳＋專案經歷＋作品集連結。已讀回預覽頁核對，無舊數字、無 jojozoo-portfolio 連結。

## 未解
- 104 擅長工具標籤只剩 4 組，自動化點「猜你擁有」建議標籤兩次失敗，需使用者手動補（Node.js、ReactJS、CSS、MySQL 等）。
- 104 希望職類為「AI工程師」，與希望職稱「科技行銷與數位轉型」不一致，未改。
- 104 另外兩份履歷（我的履歷表、網頁履歷）未改。
