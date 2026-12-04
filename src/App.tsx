import { ArrowRight, ArrowUpRight, Menu, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { categoryLabels, filterOptions, projects, projectsByImportance, stripProjects, thumbSrc, type ProjectFilter } from './data/projects'
import './portfolio.css'
import OutputStats from './OutputStats'

// 首屏輪播三個代表案例：桌機框輪流播報名系統與 AI 客服，手機框播掃碼集點。
// 短片放在 public/videos/hero/，由各案例示範影片剪出（報名系統只取前 14.8 秒，
// 原片第 15.75 秒起會出現匯款帳號）。先顯示第一格，網頁載入完才開始下載影片。
const heroClipBase = '/videos/hero'
const heroClips = [
  { slug: '01-summer-camp', src: `${heroClipBase}/signup`, toolbar: 'jojozoopark.com/camp', label: '夏令營報名系統：從活動介紹捲到選梯次的報名表' },
  { slug: '13-customer-service-automation', src: `${heroClipBase}/ai-service`, toolbar: 'Google 評論客服中控表', label: 'Google 評論審核表：AI 擬好草稿與風險等級，人工核准後整點發布，高風險評論被擋下' },
]
const heroPhoneClip = { slug: '14-anniversary-find-four', src: `${heroClipBase}/stamp-phone` }
const projectBySlug = (slug: string) => projects.find(project => project.slug === slug)!

// 官網首頁改版（21 號案例）的桌機與手機影片，放在作品區的官網案例裡。
// 減少動態效果的人改看最後一格（標題已進場）的靜態圖。
const heroFirstFrame = '/images/cases/21-homepage-hero-video/hero-first.webp'
const heroEndFrame = '/images/cases/21-homepage-hero-video/hero-end.webp'
// 手機框放同一個首頁的手機直式版（390×844 錄製），規則與桌機框相同。
const heroMobileFirstFrame = '/images/cases/21-homepage-hero-video/hero-mobile-first.webp'
const heroMobileEndFrame = '/images/cases/21-homepage-hero-video/hero-mobile-end.webp'
// 三張精選大卡放廣告投放相關案例。戰情室與量測機制的畫面都是打碼後的實際截圖
//（量測機制那張由 scripts/capture-warroom-masked.mjs 產生）。
// 官網首頁改版的示範影片與 21 號案例頁共用同一支，海報是最後一格（標題已進場）。
const heroVideoBase = '/videos/%E8%A1%8C%E9%8A%B7%E6%B4%BB%E5%8B%95/21-homepage-hero-video'
const caseUrl = (slug: string) => `/case/${slug}/`
const contactHref = 'mailto:s110905toyo@gmail.com?subject=%E4%BD%9C%E5%93%81%E9%9B%86%E5%90%88%E4%BD%9C%E8%AB%AE%E8%A9%A2'

// GA4 的 page_view 只回答「有多少人來」，回答不了作品集真正的問題：他們看了哪個案例、
// 從哪個入口進去的。首頁有四個入口（hero 裝置圖、精選大卡、縮圖條、清單列），
// 各自標記後才知道哪一種呈現方式真的有效。
//
// 送出後頁面就要跳走，靠 gtag 預設的 sendBeacon 傳輸；ga.js 沒載入（本機開發、
// 被擋掉）時 window.gtag 是 undefined，optional call 直接跳過。
type EntryPoint = 'hero_mockup' | 'featured_card' | 'thumb_strip' | 'index_list'
type ContactEntryPoint = 'hero_cta' | 'contact_section'
type AnalyticsEvent = 'case_click' | 'contact_click' | 'filter_used'

const trackEvent = (eventName: AnalyticsEvent, params: Record<string, string | number>) => {
  window.gtag?.('event', eventName, params)
}

const trackCaseClick = (slug: string, entry: EntryPoint) => {
  trackEvent('case_click', { case_slug: slug, entry_point: entry })
}

const trackContactClick = (entryPoint: ContactEntryPoint) => {
  trackEvent('contact_click', { entry_point: entryPoint, transport_type: 'beacon' })
}

const steps = [
  ['看見問題', '先到現場看誰在等、哪一步要人工對。'],
  ['整理流程', '把角色、資料和例外情況寫清楚再動工。'],
  ['協作建置', 'AI 加速寫程式，規則與架構由我決定。'],
  ['持續驗證', '上線後看數字和現場回報，不對就改。'],
]

// 「關於」區塊的廣告經歷。只放平台、檔期、分工與判讀方式；金額與成效數字只引用
// 9 月已公開的報告，進行中的檔期與帳戶識別資訊不寫在這裡。
const adExperience = [
  ['平台', 'Meta（Facebook／Instagram）與 Google Ads（YouTube 影片）。'],
  ['檔期', '2026 年 9 月周年慶、10 月國慶與萬聖、11 月雙 11，以及每月常態曝光。'],
  ['負責範圍', '文案、靜態圖與直式影片素材，受眾與預算配置，GTM／GA4／Pixel 追蹤設定，上線前檢查與每日成效判讀。'],
  ['做法', '廣告先以暫停狀態建立，讀回設定無誤才啟用；花費、到站與官網行為集中在自建的戰情室判讀。沒有訂單資料時不報 ROAS。'],
]

function Header() {
  const [open, setOpen] = useState(false)
  const trigger = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && open) {
        setOpen(false)
        trigger.current?.focus()
      }
    }
    const close = () => setOpen(false)
    const desktop = window.matchMedia('(min-width: 701px)')
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('hashchange', close)
    desktop.addEventListener('change', close)
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('hashchange', close)
      desktop.removeEventListener('change', close)
    }
  }, [open])
  return (
    <header className="portfolio-header page-width">
      <a className="wordmark" href="#top" aria-label="Toyo Chang 首頁">Toyo Chang</a>
      <button ref={trigger} className="portfolio-menu" type="button" aria-expanded={open} aria-controls="portfolio-nav" aria-label={open ? '關閉選單' : '開啟選單'} onClick={() => setOpen(!open)}>
        {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
      </button>
      <nav id="portfolio-nav" className={open ? 'portfolio-nav is-open' : 'portfolio-nav'} aria-label="主要導覽" onClick={() => setOpen(false)}>
        <a href="#work">作品</a><a href="#about">關於</a><a href="#contact">聯絡 <ArrowUpRight size={17} aria-hidden="true" /></a>
      </nav>
    </header>
  )
}

// 完整案例庫上方那條產品縮圖，接在三張精選大卡之後、分類篩選列之前，
// 當作從「精選」轉到「全部」的視覺銜接。原本 hero 頂端的 211px 字標已移除。
function ProductStrip() {
  return (
    <div className="product-strip">
      <ul aria-label="案例作品縮圖">
        {stripProjects.map(project => (
          <li key={project.slug}>
            <a href={caseUrl(project.slug)} onClick={() => trackCaseClick(project.slug, 'thumb_strip')}>
              <img src={thumbSrc(project.slug)} alt="" width="480" height="270" loading="lazy" decoding="async" />
              <span>{project.title}</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

type HeroVideoProps = { src: string; firstFrame: string; endFrame: string; width: number; height: number; label: string; whenVisible?: boolean }

// 等網頁載入完才開始下載；但 load 可能被卡住的第三方資源（例如擴充功能注入的字型）
// 無限延後，所以最多等 2 秒就開始。回傳清除函式。
const afterPageLoad = (start: () => void) => {
  let started = false
  const once = () => {
    if (started) return
    started = true
    start()
  }
  const timer = window.setTimeout(once, 2000)
  if (document.readyState === 'complete') once()
  else window.addEventListener('load', once, { once: true })
  return () => {
    window.clearTimeout(timer)
    window.removeEventListener('load', once)
  }
}

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// whenVisible：不在首屏的影片只在捲到附近時載入並播放，離開畫面就暫停。
function HeroVideo({ src, firstFrame, endFrame, width, height, label, whenVisible = false }: HeroVideoProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    const video = videoRef.current
    if (!video) return
    if (prefersReducedMotion()) {
      video.poster = endFrame
      return
    }
    if (whenVisible && 'IntersectionObserver' in window) {
      const observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
          video.preload = 'auto'
          video.play().catch(() => {})
        } else video.pause()
      }, { threshold: 0.3 })
      observer.observe(video)
      return () => observer.disconnect()
    }
    return afterPageLoad(() => {
      video.preload = 'auto'
      video.play().catch(() => {})
    })
  }, [endFrame, whenVisible])
  return (
    <video ref={videoRef} muted playsInline loop preload="none" poster={firstFrame} width={width} height={height} aria-label={label}>
      <source src={`${src}.webm`} type="video/webm" />
      <source src={`${src}.mp4`} type="video/mp4" />
    </video>
  )
}

// 首屏的產品展示：桌機框一次只掛一支影片，播完換下一支（key 變動會重建 video，
// 只下載正在播的那支）；下方說明列顯示目前案例與成果，圓點可手動切換。
function HeroShowcase() {
  const [index, setIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  useEffect(() => {
    if (prefersReducedMotion()) return
    return afterPageLoad(() => setPlaying(true))
  }, [])
  useEffect(() => {
    if (playing) videoRef.current?.play().catch(() => {})
  }, [playing, index])
  const clip = heroClips[index]
  const project = projectBySlug(clip.slug)
  const phone = projectBySlug(heroPhoneClip.slug)
  return (
    <div className="hero-visual">
      <div className="project-composition" aria-label="代表案例的實際操作畫面">
        <a className="desktop-mockup" href={caseUrl(clip.slug)} onClick={() => trackCaseClick(clip.slug, 'hero_mockup')} aria-label={`查看案例：${project.title}`}>
          <div className="device-toolbar" aria-hidden="true"><i /><i /><i /><span>{clip.toolbar}</span></div>
          <video key={clip.src} ref={videoRef} muted playsInline preload={playing ? 'auto' : 'none'} poster={`${clip.src}-first.webp`} width={960} height={540} aria-label={clip.label} onEnded={() => setIndex((index + 1) % heroClips.length)}>
            <source src={`${clip.src}.webm`} type="video/webm" />
            <source src={`${clip.src}.mp4`} type="video/mp4" />
          </video>
        </a>
        <a className="phone-mockup" href={caseUrl(phone.slug)} onClick={() => trackCaseClick(phone.slug, 'hero_mockup')} aria-label={`查看案例：${phone.title}`}>
          <HeroVideo src={heroPhoneClip.src} firstFrame={`${heroPhoneClip.src}-first.webp`} endFrame={`${heroPhoneClip.src}-first.webp`} width={336} height={720} label="周年慶掃碼集點：掃 QR 收集成功，進度即時更新" />
        </a>
        <span className="phone-tag" aria-hidden="true">掃碼集點</span>
      </div>
      <div className="hero-caption">
        <a href={caseUrl(clip.slug)} onClick={() => trackCaseClick(clip.slug, 'hero_mockup')}>
          <strong>{project.title}</strong>
          <span>{project.proof}</span>
        </a>
        <div className="hero-dots" role="group" aria-label="切換桌機畫面的案例">
          {heroClips.map((item, i) => (
            <button key={item.slug} type="button" aria-pressed={i === index} aria-label={projectBySlug(item.slug).title} onClick={() => setIndex(i)} />
          ))}
        </div>
      </div>
    </div>
  )
}

function Hero() {
  return (
    <section className="portfolio-hero page-width" id="top" aria-labelledby="intro-title">
      <div className="hero-stage">
        <div className="intro-copy">
          <h1 id="intro-title">把想法，<br />做成真的能用的產品。</h1>
          <p>行銷企劃出身，把廣告量測和現場營運做成系統：<br />自己做、自己投、自己驗收。</p>
          <div className="hero-actions">
            <a className="portfolio-button" href="#work">探索我的作品 <ArrowRight size={19} aria-hidden="true" /></a>
            <a className="portfolio-button portfolio-button-secondary" href={contactHref} onClick={() => trackContactClick('hero_cta')}>聊聊你的需求 <ArrowUpRight size={19} aria-hidden="true" /></a>
          </div>
        </div>
        <HeroShowcase />
      </div>
      <div className="expertise-strip">
        <div><h2>行銷科技</h2><p>廣告追蹤、活動來源量測、GA4 判讀。</p></div>
        <div><h2>營運系統</h2><p>報名、核銷、租借、請款，上線給現場每天用。</p></div>
        <div><h2>自動化與 AI</h2><p>AI 客服草稿、排程監控，最後決定留給人。</p></div>
      </div>
    </section>
  )
}

function AdvertisingCase() {
  return (
    <section className="advertising-case" aria-labelledby="advertising-case-title">
      <div className="advertising-copy">
        <p className="advertising-eyebrow">廣告投放實績 · Meta 與 Google Ads</p>
        <h3 id="advertising-case-title">廣告代操</h3>
        <p className="advertising-description">為九九峰動物樂園規劃 Facebook／Instagram 活動廣告與 YouTube 影片廣告，從文案與素材整理、受眾與預算配置，到網站追蹤與成效判讀。</p>
        <p className="advertising-description"><a className="advertising-contact" href="/reports/meta-ads-2026-09/#services">廣告代操｜月費合作・短期活動檔期 <ArrowRight size={18} aria-hidden="true" /></a></p>
        <div className="advertising-actions">
          <a className="portfolio-button" href="/reports/meta-ads-2026-09/" onClick={() => trackCaseClick('15-meta-ads-warroom', 'featured_card')}>查看 9 月完整案例 <ArrowUpRight size={18} aria-hidden="true" /></a>
          <a className="advertising-contact" href="mailto:s110905toyo@gmail.com?subject=Meta%20%E5%BB%A3%E5%91%8A%E5%90%88%E4%BD%9C%E8%AB%AE%E8%A9%A2">洽談廣告合作 <ArrowRight size={18} aria-hidden="true" /></a>
        </div>
      </div>
      <div className="advertising-results">
        <p className="advertising-period">整月成果｜2026/09/01–09/30</p>
        <dl className="advertising-metrics">
          <div><dt>廣告花費</dt><dd><span>NT$</span> 18,788</dd></div>
          <div><dt>到站次數</dt><dd>7,451 <span>次</span></dd></div>
          <div><dt>平均每次到站成本</dt><dd><span>約 NT$</span> 2.52</dd></div>
        </dl>
        <p className="advertising-note">到站為 Meta 記錄的連結頁面瀏覽次數，非不重複人數。本案例未含訂單與營收資料。</p>
      </div>
      <div className="advertising-measure">
        <div className="advertising-measure-copy">
          <p className="advertising-eyebrow">成效量測機制</p>
          <h4>沒有訂單資料，也看得出人從哪個入口來</h4>
          <p>來源跟著 LINE 登記走到現場報到，或在現場直接問來源。兩檔活動實測。</p>
        </div>
        <dl className="advertising-measure-stats">
          <div><dt>活動登記來自廣告入口</dt><dd>33.3%</dd></div>
          <div><dt>現場問答自陳廣告來源</dt><dd>22.7%</dd></div>
        </dl>
        <a className="portfolio-button portfolio-button-secondary" href={caseUrl('20-campaign-measurement')} onClick={() => trackCaseClick('20-campaign-measurement', 'featured_card')}>看成效怎麼算 <ArrowRight size={18} aria-hidden="true" /></a>
      </div>
      {/* YouTube 常態曝光仍在投放中，只寫做法與判讀規則，不放花費與成效數字。 */}
      <div className="advertising-measure">
        <div className="advertising-measure-copy">
          <p className="advertising-eyebrow">Google Ads · YouTube 影片廣告 · 2026 年 11 月起</p>
          <h4>觸及型影片，看曝光與觀看，不拿轉換數當成效</h4>
          <p>直式影片分 6 秒與 24 秒兩版做常態曝光，花費與觀看資料接進同一個戰情室判讀。</p>
        </div>
        <ul className="advertising-points">
          <li><strong>兩版分開評估、放在同一個活動</strong>6 秒版看千次曝光成本與觸及，24 秒版看觀看率；日預算小，拆開會分散系統學習。</li>
          <li><strong>地區報表先訂門檻再縮範圍</strong>各行政區的觀看率對照 GA4 進站城市；第一次跑完沒有地區達到排除門檻，先不縮小投放範圍。</li>
        </ul>
        <a className="portfolio-button portfolio-button-secondary" href={caseUrl('15-meta-ads-warroom')} onClick={() => trackCaseClick('15-meta-ads-warroom', 'featured_card')}>看戰情室怎麼判讀 <ArrowRight size={18} aria-hidden="true" /></a>
      </div>
    </section>
  )
}

// 桌機框與手機框同時播官網首頁的兩種版本；捲到附近才載入，離開畫面就暫停。
function WebsiteCase() {
  return (
    <section className="website-case" aria-labelledby="website-case-title">
      <div className="website-media">
        <div className="project-composition is-website" aria-label="官網首頁影片大圖的桌機與手機實際畫面">
          <a className="desktop-mockup" href={caseUrl('21-homepage-hero-video')} onClick={() => trackCaseClick('21-homepage-hero-video', 'featured_card')} aria-label="查看官網首頁影片大圖改版案例">
            <div className="device-toolbar" aria-hidden="true"><i /><i /><i /><span>jojozoopark.com</span></div>
            <HeroVideo whenVisible src={heroVideoBase} firstFrame={heroFirstFrame} endFrame={heroEndFrame} width={1280} height={720} label="官網首頁影片大圖桌機版：大嘴鳥飛入停穩後標題進場" />
          </a>
          <a className="phone-mockup" href={caseUrl('21-homepage-hero-video')} onClick={() => trackCaseClick('21-homepage-hero-video', 'featured_card')} aria-label="查看官網首頁影片大圖改版案例（手機版）">
            <HeroVideo whenVisible src={`${heroVideoBase}-mobile`} firstFrame={heroMobileFirstFrame} endFrame={heroMobileEndFrame} width={390} height={844} label="官網首頁影片大圖手機版：大嘴鳥飛入停穩後標題進場" />
          </a>
        </div>
      </div>
      <div className="website-copy">
        <p className="advertising-eyebrow">官網改版實績 · 2026 年 11 月</p>
        <h3 id="website-case-title">官網首頁影片大圖</h3>
        <p className="advertising-description">把九九峰動物樂園官網首頁的空拍圖換成大嘴鳥飛入的短影片，等鳥停穩，標題與優惠卡才淡入。換成影片的同時把載入速度壓下來，影片出狀況時文字照樣出現。</p>
        <dl className="website-stats">
          <div><dt>手機慢速 4G LCP</dt><dd>2.4 <span>秒</span></dd></div>
          <div><dt>桌機 LCP</dt><dd>0.57 <span>秒</span></dd></div>
          <div><dt>版面位移 CLS</dt><dd>0</dd></div>
        </dl>
        <p className="advertising-note">改版當天以未登入、停用快取的 Chrome 實測；手機慢速 4G 修正前為 9.9 秒。畫面中的大嘴鳥為 AI 生成。</p>
        <div className="advertising-actions">
          <a className="portfolio-button" href={caseUrl('21-homepage-hero-video')} onClick={() => trackCaseClick('21-homepage-hero-video', 'featured_card')}>看改版怎麼做 <ArrowRight size={18} aria-hidden="true" /></a>
          <a className="advertising-contact" href="https://www.jojozoopark.com/" target="_blank" rel="noopener">看正式網站 <ArrowUpRight size={18} aria-hidden="true" /></a>
        </div>
      </div>
    </section>
  )
}

// 完整案例庫預設只列前 8 案（依重要程度），其餘按「看全部」才展開；選了分類就列出該分類全部。
const INDEX_PREVIEW = 8

function ProjectIndex() {
  const [filter, setFilter] = useState<ProjectFilter>('all')
  const [expanded, setExpanded] = useState(false)
  const matched = filter === 'all' ? projectsByImportance : projectsByImportance.filter(project => project.category === filter)
  const collapsed = filter === 'all' && !expanded && matched.length > INDEX_PREVIEW
  // 收合的列用 hidden 藏起來而不是不輸出：預渲染的 HTML 要保留每一案的連結，爬蟲才走得到案例頁。
  const visibleCount = collapsed ? INDEX_PREVIEW : matched.length
  const changeFilter = (nextFilter: ProjectFilter) => {
    if (nextFilter !== filter) {
      const resultsCount = nextFilter === 'all' ? projects.length : projects.filter(project => project.category === nextFilter).length
      trackEvent('filter_used', { filter_value: nextFilter, results_count: resultsCount })
    }
    setFilter(nextFilter)
  }
  return (
    <div className="project-index" aria-label="完整案例庫">
      <div className="index-toolbar">
        <div className="index-filters" role="group" aria-label="案例分類">
          {filterOptions.map(option => <button key={option.value} type="button" aria-pressed={filter === option.value} onClick={() => changeFilter(option.value)}>
            {option.label}<span aria-hidden="true">{option.value === 'all' ? projects.length : projects.filter(project => project.category === option.value).length}</span>
          </button>)}
        </div>
        <p className="index-status" role="status">顯示 {visibleCount} / {matched.length} 個案例</p>
      </div>
      <div className="index-list">
        {matched.map((project, i) => <a className="index-row" key={project.slug} hidden={i >= visibleCount} href={caseUrl(project.slug)} onClick={() => trackCaseClick(project.slug, 'index_list')}>
          <h3>{project.title}</h3><span className="index-category">{categoryLabels[project.category]}</span><span className="index-proof">{project.proof}</span><ArrowUpRight size={20} aria-hidden="true" />
        </a>)}
      </div>
      {filter === 'all' && matched.length > INDEX_PREVIEW && <button className="index-more" type="button" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {expanded ? '收合，只看前 8 個' : `看全部 ${matched.length} 個案例`}
      </button>}
    </div>
  )
}

function About() {
  return (
    <section className="portfolio-about" id="about">
      <div className="page-width">
        <div className="about-layout">
          <h2>懂現場，<br />也動手做。</h2>
          <div className="about-text">
            <p>我的起點是行銷企劃。每天在現場看見報名、核銷、對帳、客服與報表的摩擦，於是開始用技術逐一解決。</p>
            <p>行銷這一端我也自己下場：為九九峰動物樂園操作 Meta 與 YouTube 廣告，從素材、受眾、追蹤到成效判讀一手處理，所以做系統時知道流量從哪裡來、該量什麼。</p>
            <p>現在，我專注在商業與技術之間，把模糊需求轉成能落地的 MarTech 與自動化產品。AI 加速執行，問題定義、架構判斷與驗證責任在我。</p>
          </div>
        </div>
        <div className="about-ads">
          <div className="about-ads-head">
            <h3 id="about-ads-title">廣告投放經歷</h3>
            <a className="advertising-contact" href="/reports/meta-ads-2026-09/">查看 9 月完整案例 <ArrowRight size={18} aria-hidden="true" /></a>
          </div>
          <dl aria-labelledby="about-ads-title">
            {adExperience.map(([term, description]) => <div key={term}><dt>{term}</dt><dd>{description}</dd></div>)}
          </dl>
        </div>
        <ol className="portfolio-process" aria-label="我的工作方法" id="method">
          {steps.map(([title, description], index) => <li key={title}><span aria-hidden="true">{index + 1}</span><div><h3>{title}</h3><p>{description}</p></div></li>)}
        </ol>
      </div>
    </section>
  )
}

export default function App() {
  return (
    <div className="portfolio-root">
      <a className="portfolio-skip" href="#main">跳到主要內容</a>
      <Header />
      <main id="main">
        <Hero />
        <section className="portfolio-work page-width" id="work" aria-labelledby="work-title">
          <h2 id="work-title">做過的事，<br className="mobile-break" />比頭銜更有說服力。</h2>
          <AdvertisingCase />
          <WebsiteCase />
          <ProductStrip />
          <ProjectIndex />
        </section>
        <OutputStats />
        <About />
        <section className="portfolio-contact" id="contact">
          <div className="page-width"><h2>有想改善的流程，寄信給我。</h2><a href={contactHref} onClick={() => trackContactClick('contact_section')}>s110905toyo@gmail.com <ArrowUpRight aria-hidden="true" /></a></div>
        </section>
      </main>
      <footer className="portfolio-footer page-width"><a className="wordmark" href="#top">Toyo Chang</a><span>© {new Date().getFullYear()} Toyo Chang</span></footer>
    </div>
  )
}
