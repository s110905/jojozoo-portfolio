import { ArrowRight, ArrowUpRight, Menu, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { homeStripProjects, projects, thumbSrc } from './data/projects'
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
const linkedInHref = 'https://www.linkedin.com/in/toyo-chang/'
const contactHref = 'mailto:s110905toyo@gmail.com?subject=%E4%BD%9C%E5%93%81%E9%9B%86%E5%90%88%E4%BD%9C%E8%AB%AE%E8%A9%A2'

// GA4 的 page_view 只回答「有多少人來」，回答不了作品集真正的問題：他們看了哪個案例、
// 從哪個入口進去的。首頁有四個入口（hero 裝置圖、精選大卡、縮圖條、清單列），
// 各自標記後才知道哪一種呈現方式真的有效。
//
// 送出後頁面就要跳走，靠 gtag 預設的 sendBeacon 傳輸；ga.js 沒載入（本機開發、
// 被擋掉）時 window.gtag 是 undefined，optional call 直接跳過。
type EntryPoint = 'hero_mockup' | 'featured_card' | 'thumb_strip' | 'index_list'
type ContactEntryPoint = 'hero_cta' | 'contact_section'
type AnalyticsEvent = 'case_click' | 'contact_click'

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
  ['動手做出來', 'AI 讓開發快好幾倍，規則由我把關。'],
  ['上線顧到好', '上線後盯數字、聽現場，哪裡不順馬上改。'],
]

// 「關於」區塊的廣告經歷。只放平台、檔期、分工與判讀方式；花費、到站與成本等廣告數字
// 全站不公開（2026-12-08 起），帳戶識別資訊也不寫在這裡。
const adExperience = [
  ['平台', 'Meta（Facebook／Instagram）與 Google Ads（YouTube 影片）。'],
  ['檔期', '2026 年 9 月周年慶、10 月國慶與萬聖、11 月雙 11，以及每月常態曝光。'],
  ['負責範圍', '文案、圖片和直式影片素材，找對的人、分好預算，網站追蹤設定，上線前檢查到每天看成效，一手包辦。'],
  ['做法', '廣告先建好不上線，確認設定沒錯才開跑；花多少、帶來多少人、進官網做了什麼，全集中在自己做的戰情室每天看。沒有訂單資料，就不亂報投資報酬率。'],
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
        <a href="#work">作品</a><a href="/cases/">全部案例</a><a href="/resume/">經歷</a><a href="/services/">服務</a><a href="#contact">聯絡 <ArrowUpRight size={17} aria-hidden="true" /></a>
      </nav>
    </header>
  )
}

// 首頁只放 6 個精選案例：15、20 在廣告大卡、21 在官網大卡，其餘 3 案（13、14、01）放這排縮圖卡。
// 其他案例收在 /cases/（scripts/build-cases.mjs 產生的靜態頁）。
function FeaturedStrip() {
  return (
    <div className="featured-strip">
      <ul aria-label="其他精選案例">
        {homeStripProjects.map(project => (
          <li key={project.slug}>
            <a href={caseUrl(project.slug)} onClick={() => trackCaseClick(project.slug, 'thumb_strip')}>
              <img src={thumbSrc(project.slug)} alt="" width="480" height="270" loading="lazy" decoding="async" />
              <strong>{project.title}</strong>
              <span>{project.proof}</span>
            </a>
          </li>
        ))}
      </ul>
      <a className="portfolio-button portfolio-button-secondary featured-all" href="/cases/">看全部 {projects.length} 個案例 <ArrowRight size={18} aria-hidden="true" /></a>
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
          <h1 id="intro-title">卡住的流程，<br />我把它變成自己會跑。</h1>
          <p>行銷企劃出身。從投廣告把客人帶進來，<br />到報名、售票、核銷、對帳，一條龍自己做到好。</p>
          <div className="hero-audience" aria-label="依身分選入口">
            <a className="audience-card" href="/resume/"><span>招募方</span><strong>看經歷與履歷 <ArrowRight size={18} aria-hidden="true" /></strong><small>經歷時間軸、專長、學歷</small></a>
            <a className="audience-card" href="/services/"><span>客戶</span><strong>看服務項目 <ArrowRight size={18} aria-hidden="true" /></strong><small>廣告代操、營運系統開發與聯絡方式</small></a>
          </div>
          <p className="hero-mail">想直接談？<a href={contactHref} onClick={() => trackContactClick('hero_cta')}>聊聊你的需求 <ArrowUpRight size={16} aria-hidden="true" /></a></p>
        </div>
        <HeroShowcase />
      </div>
      <div className="expertise-strip">
        <div><h2>廣告與成效</h2><p>錢花在哪、客人從哪來，一眼看清楚。</p></div>
        <div><h2>營運系統</h2><p>報名、售票、核銷、請款，現場每天都在用。</p></div>
        <div><h2>自動化與 AI</h2><p>重複的雜事交給機器，關鍵決定留給人。</p></div>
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
        <p className="advertising-description">為九九峰動物樂園規劃 Facebook／Instagram 活動廣告與 YouTube 影片廣告，從文案、素材、找對的人、分配預算，到算清楚每一塊錢換到什麼，全部一手包辦。</p>
        <p className="advertising-description"><a className="advertising-contact" href="/reports/ads/#services">廣告代操｜月費合作・短期活動檔期 <ArrowRight size={18} aria-hidden="true" /></a></p>
        <div className="advertising-actions">
          <a className="portfolio-button" href="/reports/ads/" onClick={() => trackCaseClick('15-meta-ads-warroom', 'featured_card')}>查看完整投放案例 <ArrowUpRight size={18} aria-hidden="true" /></a>
          <a className="advertising-contact" href="mailto:s110905toyo@gmail.com?subject=%E5%BB%A3%E5%91%8A%E5%90%88%E4%BD%9C%E8%AB%AE%E8%A9%A2">洽談廣告合作 <ArrowRight size={18} aria-hidden="true" /></a>
        </div>
      </div>
      <div className="advertising-results">
        <p className="advertising-period">怎麼投｜2026 年 9 月周年慶起的每一檔</p>
        <ul className="advertising-points advertising-method">
          <li><strong>先暫停建立，讀回再開跑</strong>受眾、預算、連結都確認過才上線，不讓設定錯的廣告先花錢。</li>
          <li><strong>按檔期配預算</strong>平日、週末、活動日分開配；人潮自己會來的日子，用排程停投。</li>
          <li><strong>每天看同一張表</strong>到站、官網互動、購票入口點擊並排看：先看人有沒有進來，再看有沒有往購票走。</li>
        </ul>
        <p className="advertising-note">花費與流量的絕對數字不公開；沒有訂單資料，就不報投資報酬率。</p>
      </div>
      <div className="advertising-measure">
        <div className="advertising-measure-copy">
          <p className="advertising-eyebrow">成效量測機制</p>
          <h4>沒有訂單資料，也看得出人從哪個入口來</h4>
          <p>售票平台不給訂單資料，照樣算得出廣告帶來多少人：從 LINE 登記一路追到現場報到，再加上現場直接問。兩檔活動實測。</p>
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
          <h4>影片廣告看的是多少人看到、看下去，不灌水成效</h4>
          <p>直式影片分 6 秒與 24 秒兩版長期曝光，花費和觀看數字每天集中在戰情室檢查。</p>
        </div>
        <ul className="advertising-points">
          <li><strong>短版、長版各看各的成績</strong>6 秒版看用多少錢讓多少人看到，24 秒版看多少人願意看下去；預算不大，所以放在同一檔一起跑，不拆散。</li>
          <li><strong>先定標準，再決定砍哪個地區</strong>各地區的觀看表現對照實際上官網的城市；第一輪沒有地區差到要排除，範圍先不縮。</li>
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
        <p className="advertising-description">九九峰動物樂園官網首頁原本只有一張空拍照。換成大嘴鳥飛進畫面的短影片，鳥一停穩，標題和優惠跟著登場。畫面變生動了，手機開啟速度還壓在 2.4 秒左右；就算影片出狀況，文字照樣出現。</p>
        <dl className="website-stats">
          <div><dt>手機慢速網路，主畫面出現</dt><dd>2.4 <span>秒</span></dd></div>
          <div><dt>電腦，主畫面出現</dt><dd>0.57 <span>秒</span></dd></div>
          <div><dt>載入時畫面跳動</dt><dd>0</dd></div>
        </dl>
        <p className="advertising-note">改版當天實測；調整前手機要 9.9 秒。畫面中的大嘴鳥為 AI 生成。</p>
        <div className="advertising-actions">
          <a className="portfolio-button" href={caseUrl('21-homepage-hero-video')} onClick={() => trackCaseClick('21-homepage-hero-video', 'featured_card')}>看改版怎麼做 <ArrowRight size={18} aria-hidden="true" /></a>
          <a className="advertising-contact" href="https://www.jojozoopark.com/" target="_blank" rel="noopener">看正式網站 <ArrowUpRight size={18} aria-hidden="true" /></a>
        </div>
      </div>
    </section>
  )
}

// 首頁只放精選案例，完整案例庫在 /cases/。

function About() {
  return (
    <section className="portfolio-about" id="about" aria-labelledby="about-title">
      <div className="page-width">
        <h2 id="about-title" className="visually-hidden">經歷與做事方法</h2>
        <div className="about-ads">
          <div className="about-ads-head">
            <h3 id="about-ads-title">廣告投放經歷</h3>
            <a className="advertising-contact" href="/reports/ads/">查看完整投放案例 <ArrowRight size={18} aria-hidden="true" /></a>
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
          <FeaturedStrip />
        </section>
        <OutputStats />
        <About />
        <section className="portfolio-contact" id="contact">
          <div className="page-width"><h2>哪裡卡住了？寄信給我。</h2><a href={contactHref} onClick={() => trackContactClick('contact_section')}>s110905toyo@gmail.com <ArrowUpRight aria-hidden="true" /></a><p className="contact-alt">招募方也可以先看 <a href="/resume/">完整經歷與履歷</a>，或到 <a href={linkedInHref} target="_blank" rel="noopener noreferrer">LinkedIn</a> 聯絡我。</p></div>
        </section>
      </main>
      <footer className="portfolio-footer page-width"><a className="wordmark" href="#top">Toyo Chang</a><nav className="footer-links" aria-label="其他連結"><a href={linkedInHref} target="_blank" rel="noopener noreferrer">LinkedIn</a><a href="https://github.com/s110905" target="_blank" rel="noopener noreferrer">GitHub</a><a href="/resume/">履歷</a></nav><span>© {new Date().getFullYear()} Toyo Chang</span></footer>
    </div>
  )
}
