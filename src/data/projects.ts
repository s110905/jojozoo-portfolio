export type Category = 'operations' | 'marketing' | 'automation'
export type ProjectFilter = 'all' | Category

export type Project = {
  slug: string
  title: string
  category: Category
  status: string
  proof: string
  problem: string
  solution: string
  result: string
  image?: { src: string; width: number; height: number }
  featured?: boolean
  visual?: 'ai-review' | 'qr-event'
  metrics?: { value: string; label: string }[]
}

export const categoryLabels: Record<Category, string> = {
  operations: '營運系統',
  marketing: '行銷活動',
  automation: '自動化與 AI',
}

// 分類本身看不出差別時，案例清單就只是一長串名字。每一類補一句它在解決什麼。
export const categoryNotes: Record<Category, string> = {
  operations: '報名、售票、核銷與後台——第一線每天都要用的系統。',
  marketing: '檔期活動、集點抽獎，以及投放與流量的成效判讀。',
  automation: '把每天重複的人工作業交給排程、爬蟲與模型處理。',
}

// 清單的顯示順序：從每天在用的系統，到活動，再到背後的自動化。
export const categoryOrder: Category[] = ['operations', 'marketing', 'automation']

export const filterOptions: { value: ProjectFilter; label: string }[] = [
  { value: 'all', label: '全部' },
  { value: 'operations', label: '營運系統' },
  { value: 'marketing', label: '行銷活動' },
  { value: 'automation', label: '自動化與 AI' },
]

export const projects: Project[] = [
  {
    slug: '14-anniversary-find-four',
    title: '4 周年尋4大作戰',
    category: 'marketing',
    status: '活動結案',
    proof: '4,190 次領獎紀錄，2,416 份體驗問卷',
    problem: '大型園區尋寶活動需要防止 QR 重複計點、保存遊客進度，也要讓現場能安全核銷。',
    solution: '建置免登入集點、50 組唯一 QR、恢復碼、分級成就、來源問答與工作人員核銷。',
    result: '9 月活動結案；87.0% 問卷填答者表示逛到更多園區，並以操作回饋整理下一檔改善項目。',
    featured: true,
    visual: 'qr-event',
    metrics: [
      { value: '4,190', label: '次領獎紀錄' },
      { value: '2,416', label: '份體驗問卷' },
    ],
  },
  {
    slug: '15-meta-ads-warroom',
    title: '廣告成效戰情室',
    category: 'marketing',
    status: '成效驗證',
    proof: '花費、到站、購票入口點擊每天並排看',
    problem: '活動素材、受眾、預算與追蹤分散，檔期中難以快速判讀成效，且活動頁延遲易導致高跳出浪費。',
    solution: '整合 Meta、GA4、氣象與 LINE 活動登記彙總，透過每小時本機排程更新，分開判讀來源與成本。',
    result: '9 月周年慶依檔期配預算、週末排程停投，每天對照到站與官網互動；11 月雙 11 檔期以先暫停、讀回再啟用的流程上線，戰情室分開追蹤檔期花費與 GA4 活動流量，並加入 YouTube 常態曝光、地區報表與每日檢查排程；未接營收，不計 ROAS。',
    metrics: [
      { value: '22.7%', label: '現場自陳來源' },
    ],
  },
  {
    slug: '20-campaign-measurement',
    title: '活動成效量測機制',
    category: 'marketing',
    status: '兩檔實測',
    proof: '客人從哪來看得一清二楚，三分之一登記來自廣告',
    problem: '第三方售票平台不回傳訂單，廣告只看得到點擊與進站，無法回答有沒有把人帶進園區。',
    solution: '做成兩套可重複使用的量測：現場來源問答，以及來源參數隨 LINE 登記寫入邀請券、現場報到後由戰情室依來源彙總。',
    result: '9 月周年慶以現場問答取得來源占比，回答率 72.6%；10 月萬聖的登記可依入口拆解，並由現場人員核實到場人數。不含訂單營收，不宣稱增量。',
    metrics: [
      { value: '33.3%', label: '登記來自廣告入口' },
      { value: '22.7%', label: '現場自陳廣告來源' },
      { value: '72.6%', label: '來源問答回答率' },
    ],
  },
  {
    slug: '21-homepage-hero-video',
    title: '官網首頁影片大圖改版',
    category: 'marketing',
    status: '已上線',
    proof: '首頁換上影片，手機慢速網路約 2.4 秒就出畫面',
    problem: '官網首頁第一屏只有一張空拍圖，看不出鳥園特色；換成影片又怕拖慢載入，或讓影片出狀況時首頁空著。',
    solution: '以 AI 生成大嘴鳥飛入的短影片，桌機與手機各一支，播一次停在最後一格，標題與優惠卡等鳥停穩才淡入；影片晚於頁面載入，並為播放失敗、減少動態與省流量做保底。',
    result: '2026 年 11 月上線。修正大圖滿版被 Chrome 排除在 LCP 外的問題後，手機慢速 4G 從 9.9 秒降到約 2.4 秒，桌機 0.57 秒，CLS 0。',
    metrics: [
      { value: '2.4 秒', label: '手機慢速 4G LCP' },
      { value: '0.57 秒', label: '桌機 LCP' },
      { value: '0', label: 'CLS' },
    ],
  },
  {
    slug: '16-seo-analytics',
    title: '官網 SEO 與 GA4 成效分析',
    category: 'marketing',
    status: '持續優化',
    proof: 'Google 搜尋常見問題格式 0 錯誤，首頁出畫面時間約減半',
    problem: '搜尋能見度、票價口徑與活動頁成效缺少固定稽核方式，優化容易只靠感覺。',
    solution: '結合技術 SEO、GSC、GA4 與內容驗收；LINE 活動僅對新建成功登記嘗試送出事件，排除已知測試帳號。',
    result: '10 月完成官網與通路指定驗收並啟用登記事件；11 月上線問答頁 FAQ 結構化資料、繁中字型堆疊與分類合併，月中完成 39 頁健檢、圖片改 WebP 與首頁延後載入追蹤碼，每項皆可回退；下旬常見問題擴為 32 題、攻略頁版面位移從 0.228 降到 0.034，並啟用每週官網週報信。',
  },
  {
    slug: '13-customer-service-automation',
    title: 'Google 評論 AI 回覆系統',
    category: 'automation',
    status: '運作中',
    proof: 'AI 先寫好評論回覆，客服按核准就自動發出',
    problem: '大量歷史評論難以逐一撰稿，也必須避免錯誤資訊或高風險內容直接發布。',
    solution: '新評論與更新過的評論自動收進審核表，OpenAI 產生草稿並經獨立安全閘門檢查；客服在 Google Sheet 核准後，每小時發布一次。',
    result: '目前自動收錄新評論、每小時發布人工核准的回覆。11 月起依原文語言回覆並附中文對照，1–2 星負評改為逐點回應、一律人工核准；流程停擺時會自動重啟，約 1 分鐘恢復。上線前以 100 則分層樣本複核，高風險漏判與需大改均為 0/100。',
    featured: true,
    visual: 'ai-review',
    metrics: [
      { value: '每小時', label: '發布人工核准的回覆' },
      { value: '1 分鐘', label: '停擺後自動恢復' },
    ],
  },
  {
    slug: '17-linegate-ticketing',
    title: 'LineGate LINE 電子票券與核銷',
    category: 'operations',
    status: '已發布',
    proof: '年票、領券、核銷全在 LINE，入口掃碼自助報到',
    problem: '票券發放、會員查票與現場核銷分散，工作人員難以查明來源與使用狀態。',
    solution: '整合 LINE 票夾、核銷與活動來源統計，新增兩日活動登記與同券同日不重複計數的自助報到。',
    result: '10 月完成活動登記與自助報到正式發布，分開呈現自助申報與員工核實；萬聖兩個活動日已實際使用，登記與到場可依來源拆解。',
  },
  {
    slug: '18-tourism-data-analysis',
    title: '觀光資料比較與品質分析',
    category: 'marketing',
    status: '分析交付',
    proof: '多年觀光統計，整理成一看就懂的趨勢報告',
    problem: '不同據點的名稱、統計方法與資料月份不一致，直接比較成長率容易產生誤判。',
    solution: '整理公開觀光統計，處理名稱對應、缺月與同期基期，將可比較範圍和限制呈現在報表中。',
    result: '完成互動報表、CSV 與兩種閱讀版本的 PDF 交付；作品集以匿名方法說明呈現。',
  },
  {
    slug: '19-virtual-park-3d',
    title: '線上 3D 園區',
    category: 'marketing',
    status: '開發中',
    proof: '1:1 地形與約 4.5 公里步道，23 個展區可逛、可集章',
    problem: '沒來過的遊客難以從靜態地圖想像園區大小與動線，官網也缺少讓人多停留的行前體驗。',
    solution: '以公開地形、步道與正射影像建出瀏覽器 3D 園區，搭配配置編輯器修正館舍位置，內容全走設定檔。',
    result: '本機版本已完成行走、展區介紹、集章冊、每日幸運卡與購票入口；尚未部署，手機效能與內容校對待完成。',
  },
  {
    slug: '01-summer-camp',
    title: '夏令營一站式報名系統',
    category: 'operations',
    status: '已上線',
    proof: '23 個梯次線上報名，送出就扣名額不超賣',
    problem: '熱門梯次容易超賣，報名資料與匯款確認分散。',
    solution: '把選梯次、即時名額、報名與財務對帳整合在同一流程。',
    result: '23 個梯次的報名與匯款回報都在線上完成，送出當下就扣名額，沒有再發生超賣或重複收費。',
    image: { src: '/images/cases/01-summer-camp/result.webp', width: 1400, height: 788 },
    featured: true,
    metrics: [
      { value: '23', label: '個梯次' },
      { value: '0', label: '超賣與重複收費' },
    ],
  },
  {
    slug: '06-erp-automation-spider',
    title: 'ERP 報表自動抓取',
    category: 'automation',
    status: '穩定運行',
    proof: '自動跑了 1,900 多次任務，2026 年整理 35,000 多筆資料',
    problem: '營收資料散落在不同平台，每月都要重複登入、下載與整理。',
    solution: '透過排程爬取、清洗資料並自動同步至管理報表。',
    result: '2026 年 3 月底起自動執行 1,900+ 次任務、成功率 98.6%，2026 年整理 35,000+ 筆營收資料；10 月加上月報頁產生器，1–10 月與原表逐格比對 0 差異。',
    image: { src: '/images/cases/06-erp-automation-spider/result.webp', width: 1400, height: 686 },
    metrics: [
      { value: '1,900+', label: '次任務' },
      { value: '35,000+', label: '筆資料' },
    ],
  },
  {
    slug: '22-workflow-monitoring',
    title: '排程健康檢查與備份防護',
    category: 'automation',
    status: '運作中',
    proof: '每天巡 50 多個排程，備份時擋下機密資料',
    problem: '本機排程越來越多，排程器顯示成功不代表工作真的做完；曾有一支監控排程 41 天沒有實際執行卻沒人發現。',
    solution: '每天早上寄出排程健康報告；夜間備份前加上敏感檔案關卡；另做本機 AI 用量儀表板掌握各工具額度。',
    result: '健康報告第一次就從 28 個啟用中的排程找出 3 個失敗；首次建立備份庫時攔下兩起外洩風險。',
  },
  {
    slug: '09-jojozoocart',
    title: '遊園車租用與核銷系統',
    category: 'operations',
    status: '已上線',
    proof: '租車、計費、核銷一次到位，營收自動同步',
    problem: '紙本登記、人工計時與計費讓現場容易出錯，也不利於查帳。',
    solution: '整合租借、交車、歸還、程式化計費與營收同步。',
    result: '租借紀錄可追蹤、可查帳；11 月起客人換瀏覽器也能掃 QR 接回計時頁，117 項自動測試通過後部署。',
    image: { src: '/images/cases/09-jojozoocart/result.webp', width: 1176, height: 819 },
  },
  {
    slug: '03-hotel-partner-system',
    title: '飯店夥伴 QR 核銷系統',
    category: 'operations',
    status: '已上線',
    proof: '一張券多人分次用，每一筆都查得到',
    problem: '紙本核銷難辨真偽，多人分次入園與月底對帳容易產生爭議。',
    solution: '設計飯店產券、園區即時 QR 核銷、原子扣額與權限紀錄。',
    result: '支援多人分次使用，逐筆核銷可追蹤。',
    image: { src: '/images/cases/03-hotel-partner-system/result.webp', width: 1400, height: 656 },
  },
  {
    slug: '02-payment-system',
    title: '企業內部管理平台',
    category: 'operations',
    status: '上線測試',
    proof: '請款、公文、人資、採購，一個平台搞定',
    problem: '款項、公文、人資與採購資料各自分散，流程難以追蹤。',
    solution: '以共用權限、稽核與模組化架構承接跨部門作業。',
    result: '15 個模組持續在測試環境驗證。',
  },
  {
    slug: '04-children-drawing-contest',
    title: '小小畫家活動平台',
    category: 'marketing',
    status: '已上線',
    proof: '投稿、藝廊、投票都在線上完成',
    problem: '紙本報名、收件與評選流程耗時，作品也缺少分享出口。',
    solution: '整合數位報名、審核與線上藝廊。',
    result: '降低 80% 文書處理時間。',
  },
  {
    slug: '08-pos-autoclicker',
    title: 'POS 自動操作小幫手',
    category: 'automation',
    status: '現場使用',
    proof: '門市每天重放固定點擊流程，免手動操作',
    problem: 'POS 現場有大量高頻、低價值的重複點擊。',
    solution: '建立不侵入既有系統的桌面自動化工具。',
    result: '歷經 44 次版本迭代持續貼合現場。',
  },
  {
    slug: '12-webar-park-guide',
    title: 'WebAR 園區導航',
    category: 'operations',
    status: '開發中',
    proof: '免下載 App，手機打開就能邊走邊導覽',
    problem: '戶外園區沒有街景覆蓋，遊客也不想先下載 App。',
    solution: '以手繪地圖、GPS 與裝置方位建立掃碼即用導覽。',
    result: '地圖與場館資料可由設定檔自主維運。',
  },
  {
    slug: '23-nextcuppass',
    title: 'NextCup Pass 數位寄杯',
    category: 'operations',
    status: '開發中',
    proof: 'QR 每 60 秒換一次，寄杯紀錄改不了也賴不掉',
    problem: '咖啡館與手搖飲的寄杯多靠紙卡或店員記憶，容易遺失、重複兌換，跨店也查不到餘額。',
    solution: '顧客卡包與動態 QR、店員加杯與掃碼核銷，所有異動寫進不可修改的帳本，更正一律走反向分錄並由店長核准。',
    result: 'MVP 測試站已部署，含 LINE 登入、跨店兌換規則與月結用量；金流與自動扣款尚未啟用，目前沒有店家使用數據。',
  },
  {
    slug: '24-patrolcat',
    title: 'PatrolCat Threads 回覆草稿外掛',
    category: 'automation',
    status: '開發中',
    proof: 'AI 先擬好回覆，用不用你決定，費用設上限',
    problem: '經營 Threads 要逐則回覆留言很花時間，但全自動回覆有平台規範與品牌風險。',
    solution: 'Chrome 外掛在 Threads 貼文旁提供 AI 草稿，由人決定用不用；公開 Beta 後端不存貼文與草稿，並設每月生成量與 token 上限。',
    result: '0.10.1 自用版穩定使用中；0.11.0 公開 Beta 已完成本機驗收，尚未送審上架。',
  },
  {
    slug: '25-video-pipeline',
    title: '宣傳影片製作流程',
    category: 'marketing',
    status: '開發中',
    proof: '剪接確認了才出片，壞檔自動擋下',
    problem: '影片常在渲染完才發現剪錯段落、跳接突兀或輸出檔有問題，來回重做很耗時。',
    solution: '以程式產生影片：先出剪接單給人確認，核准後才渲染；跳接處自動加縮放遮蓋，輸出後檢查截斷、黑畫面與無聲。',
    result: '工具鏈已完成，重構前後抽樣 6 個畫面完全相同，截斷檔與全黑無聲片都會被擋下；第一支影片的完整渲染還沒跑完。',
  },
  {
    slug: '10-line-lucky-draw',
    title: 'LINE 好友抽抽樂',
    category: 'marketing',
    status: '已上線',
    proof: '加 LINE 好友才能抽，抽完到現場核銷',
    problem: '一次性活動流量難以留下，也容易重複領獎。',
    solution: '以 LINE 好友身分作為抽獎與防重複機制。',
    result: '線上曝光可導向現場消費與後續再行銷。',
  },
  {
    slug: '05-ticket-price-calculator',
    title: '票價最優解試算器',
    category: 'operations',
    status: '已上線',
    proof: '依日期、身分與活動規則自動產出最省組合',
    problem: '平假日、身分優惠與活動票價同時存在，現場人工試算容易耗時或套錯規則。',
    solution: '改版為手機優先的選日、填寫同行人數、確認最優解三步流程，並集中處理期間優惠與停車費。',
    result: '售票員與遊客可直接查看票種、優惠、數量與總價拆解；10–11 月隨檔期上線國慶、萬聖、雙 11 同行與身障票種規則，皆附回歸測試。',
  },
  {
    slug: '07-kuangsan-collaboration',
    title: '廣三 SOGO 數位領券',
    category: 'marketing',
    status: '檔期結束',
    proof: '領券、產生 QR、現場核銷一條龍',
    problem: '異業領券難追蹤轉換，也需避免重複領取。',
    solution: '建立一機一券的數位領券與換票流程。',
    result: '百貨客群的導客結果可被追蹤。',
  },
  {
    slug: '11-mothersday-lottery',
    title: '母親節抽抽樂',
    category: 'marketing',
    status: '檔期結束',
    proof: '依加權機率把中獎客人導到指定櫃位',
    problem: '檔期抽獎需要同時控制獎項成本與櫃位導流。',
    solution: '以加權機率分配獎項，並綁定指定櫃位核銷。',
    result: '活動人潮能導向指定消費點並量化核銷。',
  },
]

// 首頁完整案例庫上方那條產品縮圖的順序。14 個有示範影片的案例，縮圖由 scripts/build-thumbs.mjs
// 從海報圖壓出來（06 與 11 沒錄，不在此列；21 也有影片，同樣由海報圖壓出）。19、20 沒有影片，
// 縮圖是手動從截圖裁的（19 取本機 3D 園區畫面，20 取已打碼的 card.png），重跑 build-thumbs 不會覆蓋。
// 全站共用的排序（2026-12-06 改為行銷取向）：先放可接案的廣告與成效案，再放有實際數字的活動
// 與營運系統，內部工具其次，開發中的放最後。縮圖條、完整案例庫與案例頁的上一個／下一個都照這個順序；
// 前 6 案與 src/data/showcase.json 的 featured 相同，也是首頁唯一出現的 6 案（2026-12-08 起，
// 求職與接案共用：拿掉 16、換上 13）。其餘案例只在 /cases/ 全部案例頁列出。
export const importanceOrder = [
  '15-meta-ads-warroom',
  '20-campaign-measurement',
  '21-homepage-hero-video',
  '13-customer-service-automation',
  '14-anniversary-find-four',
  '01-summer-camp',
  '16-seo-analytics',
  '09-jojozoocart',
  '03-hotel-partner-system',
  '17-linegate-ticketing',
  '10-line-lucky-draw',
  '05-ticket-price-calculator',
  '04-children-drawing-contest',
  '07-kuangsan-collaboration',
  '11-mothersday-lottery',
  '22-workflow-monitoring',
  '06-erp-automation-spider',
  '18-tourism-data-analysis',
  '02-payment-system',
  '08-pos-autoclicker',
  '12-webar-park-guide',
  '19-virtual-park-3d',
  '23-nextcuppass',
  '24-patrolcat',
  '25-video-pipeline',
]

// 有縮圖的案例才進縮圖條
const stripSet = new Set([
  '01-summer-camp', '14-anniversary-find-four', '15-meta-ads-warroom', '20-campaign-measurement',
  '13-customer-service-automation', '09-jojozoocart', '21-homepage-hero-video', '03-hotel-partner-system',
  '16-seo-analytics', '10-line-lucky-draw', '04-children-drawing-contest', '05-ticket-price-calculator',
  '07-kuangsan-collaboration', '02-payment-system', '08-pos-autoclicker', '12-webar-park-guide', '19-virtual-park-3d',
])
export const stripSlugs = importanceOrder.filter(slug => stripSet.has(slug))

const bySlug = new Map(projects.map(project => [project.slug, project]))

/** 首頁精選縮圖卡：精選 6 案扣掉已有大卡的 15、20、21。 */
export const homeStripProjects = ['13-customer-service-automation', '14-anniversary-find-four', '01-summer-camp']
  .map(slug => bySlug.get(slug)!)

/** 產品縮圖條要顯示的案例，依 stripSlugs 的順序。 */
export const stripProjects = stripSlugs
  .map(slug => bySlug.get(slug))
  .filter((project): project is Project => Boolean(project))

/** 完整案例庫用的順序；沒列在 importanceOrder 的新案例排在最後。 */
const rank = (slug: string) => { const i = importanceOrder.indexOf(slug); return i === -1 ? importanceOrder.length : i }
export const projectsByImportance = [...projects].sort((x, y) => rank(x.slug) - rank(y.slug))

export const thumbSrc = (slug: string) => `/images/thumbs/${slug}.webp`
