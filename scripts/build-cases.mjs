// 把每個案例資料夾的 markdown 產生成站內靜態頁（dist/case/<slug>/），
// 並輸出涵蓋首頁與所有案例頁的 sitemap.xml。
//
// 在 `vite build` 之後執行，因為要沿用它產出的 hashed CSS 檔名。
// 案例頁不含應用程式 bundle 或 inline JS；樣式與 GA 互動都走外部檔案，符合站上的 CSP。

import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises'
import { existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { marked } from 'marked'
import { videoHref, videoPath } from './lib/video-categories.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const DIST = join(ROOT, 'dist')
const SITE = 'https://toyo-chang.pages.dev'
const AUTHOR = '張文豪 Toyo Chang'
const CONTACT_EMAIL = 's110905toyo@gmail.com'
const LINKEDIN = 'https://www.linkedin.com/in/toyo-chang/'
const GITHUB = 'https://github.com/s110905'
const CASE_DIR = /^\d\d-/

// 有 public/videos/<slug>.mp4 的案例會自動長出示範影片區塊。
// 說明文字要老實交代這支是怎麼錄的。
const DEMO_NOTES = {
  '01-summer-camp': '正式上線的報名頁實際畫面。錄製過程只瀏覽頁面，未填寫或送出任何報名資料。',
  '02-payment-system': '請款單審核動線與角色權限控制：同一張單、同一個權限頁，管理員與普通員工看到的可執行動作完全不同。畫面資料為系統內建的預覽用測試資料，員工姓名、廠商與金額皆為虛構。',
  '03-hotel-partner-system': '飯店端建立入場憑證、現場掃碼、依實際人數分次扣額的完整流程。飯店名稱為虛構示範對象，錄影全程使用測試資料，沒有碰到正式資料。',
  '04-children-drawing-contest': '活動頁與作品藝廊的實際操作。所有畫作縮圖與小畫家姓名都已換成示意內容，真實投稿作品未出現在影片中；票數為系統實際數值。',
  '05-ticket-price-calculator': '完整試算流程：選日期、填同行人數與身分優惠，系統自動挑出最省的票種組合。畫面上的票價為對外公告牌價。',
  '07-kuangsan-collaboration': '聯名活動的完整動線：領券、產生 QR 體驗券、現場掃碼核銷。錄影全程使用測試資料，沒有碰到正式票券。',
  '08-pos-autoclicker': '照實際使用的點擊設定畫出的動線圖，位置與間隔都沒有修改。工具本身是貼在螢幕頂端的橫幅式視窗，不適合錄成影片，因此改以動線呈現它每天重放的內容。',
  '09-jojozoocart': '正式上線系統的前台租借流程與後台核銷、逐車使用分析。錄影時擋下所有寫入動作，沒有產生任何紀錄；顧客姓名、電話與金額都已換掉。',
  '10-line-lucky-draw': '抽獎、中獎券、工作人員核銷到後台統計的完整動線。LINE 登入與活動資料都用測試版本，正式活動資料未被讀取或寫入；後台的參加與兌換數字為示範資料。',
  '21-homepage-hero-video': '正式站首頁的實際載入畫面：先顯示影片第一格，大嘴鳥飛入停穩後，標題、優惠卡與導覽列一起淡入。畫面中的大嘴鳥為 AI 生成。',
  // 11-mothersday-lottery 與 06-erp-automation-spider 的影片已依使用者要求下架
  // （2026-09-11），檔案移到 video-raw/removed/。要放回來的話把檔案搬回
  // public/videos/<分類>/ 並在這裡補回說明即可。
  '13-customer-service-automation': '審核表動線：新評論收進表格，AI 產生草稿並標出風險等級與可否自動回覆，人工核准後整點發布並更新狀態；高風險評論被安全檢查擋下。評論、分類、風險與草稿是 2026 年 9 月驗收樣本的實際 AI 輸出，只重現 Google Sheet 的表格外觀；來源不含評論者姓名，高風險評論內容不公開，狀態變化為流程示意。',
  '14-anniversary-find-four': '遊客端完整動線：來源問卷、掃碼集點、等級升級到核銷解鎖。錄影全程使用測試資料，沒有碰到正式活動紀錄。',
  '16-seo-analytics': '專案實際產出的 GA4 分析報告原文，只換上便於閱讀的排版。三種優惠的觸達率差距與資料限制、後續驗收條件都完整保留；數字為流量與人數，不含金額。',
  '15-meta-ads-warroom': '專案實際產出的廣告戰情室，聚焦在判讀方法與上線檢查：總預算不變下怎麼重新分配的實驗、看數字的順序、來園訊號、官網是否正常，以及「這張表能回答什麼、不能回答什麼」的說明。廣告帳戶結構、受眾設定與所有花費、流量絕對值皆未收錄。',
  '12-webar-park-guide': '正式上線的園區地圖：定位、景點資訊與即時距離計算。定位座標為園區內的公開地點。AR 實景導航需要手機相機與羅盤，未涵蓋在這支影片裡。',
}

const BADGE_COLORS = {
  brightgreen: 'mint', green: 'mint', success: 'mint',
  blue: 'blue', orange: 'amber', yellow: 'amber',
  red: 'violet', purple: 'violet', lightgrey: 'muted', grey: 'muted',
}

const esc = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** shields.io 的 badge 網址拆成 { label, value, tone }，避免向外站要圖（CSP 也會擋）。 */
function parseBadge(url) {
  const raw = url.split('/badge/')[1]
  if (!raw) return null
  const parts = raw.replace(/\.svg$/, '').split(/(?<!-)-(?!-)/)
  if (parts.length < 3) return null
  const [label, value, color] = parts.map((p) =>
    decodeURIComponent(p.replace(/--/g, '-')).replace(/_/g, ' '))
  return { label, value, tone: BADGE_COLORS[color.toLowerCase()] ?? 'muted' }
}

// 表情符號拿掉：含膚色、ZWJ 組合與國旗；© ® ™ 也屬於 Extended_Pictographic，要保留。
const EMOJI = /(?![©®™])(?:\p{Regional_Indicator}{2}|\p{Extended_Pictographic}(?:️|\p{Emoji_Modifier})*(?:‍\p{Extended_Pictographic}(?:️|\p{Emoji_Modifier})*)*)[ \t]?/gu
const stripEmoji = (s) => s.replace(EMOJI, '')

/** 只處理一般文字與標題，程式碼區塊、行內程式碼與網址不動。 */
function stripEmojiTokens(tokens) {
  marked.walkTokens(tokens, (t) => {
    if (t.type === 'text' && !t.tokens) t.text = stripEmoji(t.text)
  })
}

const isBadgeLine = (t) =>
  t.type === 'paragraph' && t.raw.trim().split(/\r?\n/).every((l) => /^!\[[^\]]*\]\(https:\/\/img\.shields\.io\//.test(l.trim()))
const isBackLink = (t) => t.type === 'paragraph' && /^\[.*\]\(\.\.\/README\.md\)$/.test(t.raw.trim())

/**
 * 從 markdown 抽出頁首要用的欄位，並回傳剩下的正文 token。
 * 用 marked 的 token 判斷，程式碼區塊裡的 # 或 > 不會被誤認。
 * 副標（h3）與引言只認第一個 h2 之前的；沒有 h2 的文件不抽，避免把正文搬到頁首。
 * 以前不分位置抓，01 夏令營頁尾的引言被抓到頁首。
 */
function extractFrontMatter(md) {
  const badges = []
  let title = ''
  let lead = ''
  let note = ''
  const body = []

  const tokens = marked.lexer(md)
  const firstH2 = tokens.findIndex((t) => t.type === 'heading' && t.depth === 2)
  for (const [i, t] of tokens.entries()) {
    const inHeader = i < firstH2
    if (isBadgeLine(t)) {
      for (const m of t.raw.matchAll(/\((https:\/\/img\.shields\.io\/[^)]+)\)/g)) {
        const badge = parseBadge(m[1])
        if (badge) badges.push(badge)
      }
      continue
    }
    // 回作品集的導覽列由頁面模板自己提供
    if (isBackLink(t)) continue
    if (t.type === 'space') { body.push(t); continue }
    if (!title && t.type === 'heading' && t.depth === 1) { title = stripEmoji(t.text).trim(); continue }
    if (inHeader && title && !lead && t.type === 'heading' && t.depth === 3) { lead = stripEmoji(t.text).trim(); continue }
    if (inHeader && title && !note && t.type === 'blockquote' && t.tokens[0]?.type === 'paragraph') {
      // 只取第一段當頁首引言，其餘段落留在正文
      note = t.tokens[0].text.split(/\r?\n/).map((l) => l.trim()).join(' ').trim()
      const rest = t.tokens.slice(1).filter((x) => x.type !== 'space')
      if (rest.length) body.push({ ...t, tokens: rest })
      continue
    }
    body.push(t)
  }
  body.links = tokens.links
  stripEmojiTokens(body)
  return { title, lead, note, badges, body }
}

// 案例頁頁首只留狀態標籤（取 projects.ts 的中文狀態，跟首頁一致）。
// 2026-12-06 改走行銷取向：技術棧只留在 README，README 的徽章都不上頁首。
function headerChips(_badges, status) {
  return status ? [{ label: '狀態', value: status, tone: 'mint' }] : []
}

/** 狀態跟首頁讀同一份資料：projects.ts 經 SSR 建置後由 dist-ssr 匯出。 */
async function readProjectData() {
  const mod = await import(pathToFileURL(join(ROOT, 'dist-ssr', 'entry-server.js')).href)
  const { projects, importanceOrder } = mod
  return { statuses: Object.fromEntries(projects.map((p) => [p.slug, p.status])), importanceOrder, mod }
}

/** 把 HTML 依 h2 切段，方便隱藏、收合或刪掉空段落。 */
function sections(html) {
  const parts = html.split(/(?=<h2[ >])/)
  const head = parts[0].startsWith('<h2') ? '' : parts.shift()
  return {
    head,
    items: parts.map((part) => {
      const m = part.match(/^<h2[^>]*>([\s\S]*?)<\/h2>/)
      return { title: m ? m[1].replace(/<[^>]+>/g, '').trim() : '', html: part, rest: m ? part.slice(m[0].length) : part }
    }),
  }
}

/**
 * 正文整理。有 case.json 時只留 keep 列出的段落（標題要完全相同），其餘內容已由上方
 * 摘要、對照表與截圖涵蓋；collapse 列出的段落收進 <details>；有預畫流程圖時拿掉
 * mermaid 原始碼。所有處理做完才刪空段落與只剩標題的 h3。
 */
function arrangeProse(html, meta) {
  let { head, items } = sections(html)
  if (meta?.keep) {
    items = items.filter((s) => meta.keep.includes(s.title))
    head = ''
  }
  const out = items
    .map((s) => {
      let part = s.html
      if (meta?.flow) part = part.replace(/<pre><code class="language-mermaid">[\s\S]*?<\/code><\/pre>\s*/g, '')
      // 只比對單一個 h3（內文不得跨到下一個 h3），否則會從第一個 h3 一路吃到最後
      part = part.replace(/<h3[^>]*>(?:(?!<\/?h3)[\s\S])*<\/h3>\s*(?=<h[23][ >]|$)/g, '')
      const m = part.match(/^<h2[^>]*>([\s\S]*?)<\/h2>/)
      return { title: s.title, html: part, inner: m ? m[1] : '', rest: m ? part.slice(m[0].length) : part }
    })
    .filter((s) => s.rest.replace(/<hr\s*\/?>/g, '').trim() !== '')
    .map((s) => meta?.collapse?.includes(s.title)
      ? `<details class="case-details"><summary>${s.inner}</summary>${s.rest}</details>`
      : s.html)
  return head + out.join('')
}

async function readCaseMeta(slug) {
  const file = join(ROOT, slug, 'case.json')
  if (!existsSync(file)) return null
  try {
    return JSON.parse(await readFile(file, 'utf8'))
  } catch (e) {
    return { __error: `JSON 格式錯誤：${e.message}` }
  }
}

const META_KEYS = ['title', 'summary', 'metrics', 'role', 'stage', 'links', 'footnote', 'chapters', 'beforeAfter', 'shots', 'flow', 'keep', 'collapse']
// 數字卡只放實測與估算；功能規格（例如「QR 60 秒失效」）不是成果，寫在對照表或正文。
const METRIC_KINDS = ['measured', 'estimate']

/** 檢查 case.json；有錯就回傳錯誤清單，該頁退回純 README 版面，不讓整站建置失敗。 */
function validateMeta(slug, meta, sectionTitles) {
  if (meta.__error) return [meta.__error]
  const errors = []
  const str = (v) => typeof v === 'string' && v.trim() !== ''
  const imgExists = (src) => existsSync(join(ROOT, 'public', 'images', 'cases', slug, src))
  for (const k of Object.keys(meta)) if (!META_KEYS.includes(k)) errors.push(`不認得的欄位 ${k}`)
  if (!str(meta.summary)) errors.push('缺 summary')
  for (const k of ['title', 'role', 'stage', 'footnote']) if (meta[k] !== undefined && !str(meta[k])) errors.push(`${k} 必須是非空字串`)
  for (const k of ['metrics', 'links', 'chapters', 'beforeAfter', 'shots', 'keep', 'collapse']) {
    if (meta[k] !== undefined && !Array.isArray(meta[k])) { errors.push(`${k} 必須是陣列`); return errors }
  }
  const ids = new Set()
  if ((meta.metrics ?? []).length > 3) errors.push('metrics 最多 3 個')
  for (const [i, m] of (meta.metrics ?? []).entries()) {
    for (const k of ['id', 'value', 'label', 'source']) if (!str(m[k])) errors.push(`metrics[${i}] 缺 ${k}`)
    if (!METRIC_KINDS.includes(m.kind)) errors.push(`metrics[${i}].kind 只能是 ${METRIC_KINDS.join('/')}`)
    if (ids.has(m.id)) errors.push(`metrics id 重複：${m.id}`)
    ids.add(m.id)
  }
  for (const [i, l] of (meta.links ?? []).entries()) if (!str(l.label) || !/^(https:\/\/|\/(?!\/))/.test(l.href ?? '')) errors.push(`links[${i}] 要有 label 與 https 網址或站內路徑`)
  for (const [i, c] of (meta.chapters ?? []).entries()) if (!/^\d+:\d\d$/.test(c.t ?? '') || !str(c.label)) errors.push(`chapters[${i}] 格式應為 { t: "0:12", label }`)
  for (const [i, r] of (meta.beforeAfter ?? []).entries()) for (const k of ['label', 'before', 'after']) if (!str(r[k])) errors.push(`beforeAfter[${i}] 缺 ${k}`)
  for (const [i, sh] of (meta.shots ?? []).entries()) {
    if (!str(sh.caption)) errors.push(`shots[${i}] 缺 caption`)
    if (!str(sh.src) || !imgExists(sh.src)) errors.push(`shots[${i}] 圖檔不存在：${sh.src}`)
  }
  if (meta.flow) {
    if (!str(meta.flow.src) || !imgExists(meta.flow.src)) errors.push(`flow 圖檔不存在：${meta.flow.src}`)
    if (!Number.isFinite(meta.flow.width) || !Number.isFinite(meta.flow.height)) errors.push('flow 要有數字 width、height')
    if (!str(meta.flow.caption)) errors.push('flow 缺 caption')
  }
  for (const t of meta.keep ?? []) if (!sectionTitles.includes(t)) errors.push(`keep 找不到段落「${t}」`)
  for (const t of meta.collapse ?? []) if (meta.keep && !meta.keep.includes(t)) errors.push(`collapse「${t}」不在 keep 裡`)
  return errors
}

/** 全站設定（src/data/showcase.json）引用的案例與數字都要存在，錯了直接讓建置失敗。 */
async function validateShowcase(cases) {
  const file = join(ROOT, 'src', 'data', 'showcase.json')
  if (!existsSync(file)) return
  const cfg = JSON.parse(await readFile(file, 'utf8'))
  const bySlug = Object.fromEntries(cases.map((c) => [c.slug, c]))
  const errors = []
  for (const k of ['featured', 'representative']) {
    for (const slug of cfg[k] ?? []) if (!bySlug[slug]) errors.push(`${k} 找不到案例 ${slug}`)
  }
  for (const ref of cfg.heroMetrics ?? []) {
    const [slug, id] = ref.split('#')
    if (!bySlug[slug]?.meta?.metrics?.some((m) => m.id === id)) errors.push(`heroMetrics 找不到 ${ref}`)
  }
  if (errors.length) throw new Error(`showcase.json：\n  ${errors.join('\n  ')}`)
}

/** 把 README 裡的相對連結改成站內路徑，外部連結補上 target。 */
function rewriteLinks(html, slug) {
  return html
    .replace(/src="\.?\/?([^"]+?)\.png"/g, (_m, name) => `src="/images/cases/${slug}/${name}.webp"`)
    .replace(/<img /g, '<img loading="lazy" decoding="async" ')
    .replace(/href="\.\.\/README\.md"/g, 'href="/#work"')
    .replace(/href="\.\.\/(\d\d-[^"/]+)\/?(?:README\.md)?"/g, (_m, s) => `href="/case/${s}/"`)
    .replace(/href="\.\/([^"]+)\.md"/g, (_m, name) => `href="/case/${slug}/${kebab(name)}/"`)
    .replace(/<a href="(https?:[^"]+)"/g, '<a target="_blank" rel="noreferrer" href="$1"')
    // 表格在手機上要能自己橫向捲，不能把整頁撐寬
    .replace(/<table>/g, '<div class="table-wrap"><table>')
    .replace(/<\/table>/g, '</table></div>')
}

const kebab = (name) => name.toLowerCase().replace(/[_\s]+/g, '-')

/** 用 h2 產生目錄；長文件靠它才好讀。 */
function withToc(html) {
  const items = []
  const withIds = html.replace(/<h2>(.*?)<\/h2>/g, (_m, text) => {
    const id = `sec-${items.length + 1}`
    items.push({ id, text })
    return `<h2 id="${id}">${text}</h2>`
  })
  if (items.length < 3) return { html: withIds, toc: '' }
  const links = items.map((i) => `<li><a href="#${i.id}">${i.text}</a></li>`).join('')
  return { html: withIds, toc: `<nav class="case-toc" aria-label="本頁章節"><p>本頁章節</p><ol>${links}</ol></nav>` }
}

function page({ title, description, canonical, ogImage, body, breadcrumb = [] }) {
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: title,
    description,
    url: canonical,
    image: ogImage,
    author: { '@type': 'Person', name: AUTHOR, url: `${SITE}/`, sameAs: [LINKEDIN] },
    inLanguage: 'zh-Hant',
  })

  // 麵包屑結構化資料：搜尋結果會用它把網址列顯示成「首頁 › 案例名稱」。
  const breadcrumbLd = breadcrumb.length
    ? JSON.stringify({
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: breadcrumb.map((item, i) => ({
          '@type': 'ListItem',
          position: i + 1,
          name: item.name,
          item: item.url,
        })),
      })
    : null

  return `<!doctype html>
<html lang="zh-Hant">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="theme-color" content="#ffffff" />
    <title>${esc(title)}｜Toyo Chang</title>
    <meta name="description" content="${esc(description)}" />
    <meta name="author" content="${AUTHOR}" />
    <link rel="canonical" href="${canonical}" />

    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="Toyo Chang｜廣告代操與營運系統" />
    <meta property="og:locale" content="zh_TW" />
    <meta property="og:url" content="${canonical}" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:image" content="${ogImage}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />

    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(title)}" />
    <meta name="twitter:description" content="${esc(description)}" />
    <meta name="twitter:image" content="${ogImage}" />

    <link rel="icon" href="data:image/svg+xml,<svg xmlns=%22http://www.w3.org/2000/svg%22 viewBox=%220 0 100 100%22><text y=%22.9em%22 font-size=%2290%22>⚙</text></svg>" />
    <link rel="stylesheet" href="${CSS_HREF}" />
    <link rel="stylesheet" href="/case.css?v=20261209-nature-c" />

    <script type="application/ld+json">${jsonLd}</script>
${breadcrumbLd ? `    <script type="application/ld+json">${breadcrumbLd}</script>\n` : ''}    <script src="/ga.js" defer></script>
  </head>
  <body>
    <div class="site-shell">
      <a class="skip-link" href="#main">跳到主要內容</a>
      <header class="case-header">
        <a class="brand" href="/" aria-label="Toyo Chang 首頁">
          <span class="brand-mark">TC</span>
          <span class="brand-copy"><strong>Toyo Chang</strong><small>廣告代操與營運系統</small></span>
        </a>
        <a class="case-back" href="/#work">← 回作品集</a>
      </header>
${body}
      <footer class="site-footer">
        <span>© <span data-current-year>${new Date().getFullYear()}</span> Toyo Chang</span>
        <span class="site-footer-links"><a href="${LINKEDIN}" target="_blank" rel="noopener noreferrer">LinkedIn</a><a href="${GITHUB}" target="_blank" rel="noopener noreferrer">GitHub</a><a href="/resume/">履歷</a><a href="/services/">服務</a></span>
      </footer>
    </div>
  </body>
</html>
`
}

function demoBlock(slug, chapters = []) {
  // 影片依分類放在 public/videos/<分類>/ 底下，網址也走同一套路徑（見 lib/video-categories.mjs）
  if (!existsSync(join(ROOT, 'public', videoPath(slug, 'mp4')))) return ''
  const caption = DEMO_NOTES[slug] ?? '實際上線畫面錄製。'
  const src = (ext) => videoHref(slug, ext)
  // 時間點說明：讓沒時間看完影片的人知道每一段在看什麼。案例頁不放 JS（CSP），所以是純文字不能點跳。
  const chapterList = chapters.length
    ? `\n          <ol class="case-chapters" aria-label="影片段落">${chapters
        .map((c) => `<li><time>${esc(c.t)}</time>${esc(c.label)}</li>`)
        .join('')}</ol>`
    : ''
  return `        <figure class="case-demo">
          <video controls preload="none" playsinline muted width="1280" height="720" poster="${src('jpg')}">
            <source src="${src('webm')}" type="video/webm" />
            <source src="${src('mp4')}" type="video/mp4" />
            <a href="${src('mp4')}">下載示範影片</a>
          </video>${chapterList}
          <figcaption>示範影片（無聲）·&nbsp;${esc(caption)}</figcaption>
        </figure>
`
}

/** 「30 秒看懂」：一句話、最多三個數字、我負責什麼。缺的欄位就不輸出。 */
function summaryBlock(meta) {
  if (!meta?.summary) return ''
  const metrics = (meta.metrics ?? []).slice(0, 3)
  const grid = metrics.length
    ? `<dl class="case-metrics">${metrics
        .map((m) => {
          const note = [m.note, m.kind === 'estimate' ? '估算' : ''].filter(Boolean).join('・')
          return `<div><dt>${esc(m.label)}</dt><dd>${esc(m.value)}</dd>${note ? `<p>${esc(note)}</p>` : ''}</div>`
        })
        .join('')}</dl>`
    : ''
  const role = meta.role ? `<p class="case-role"><strong>我負責</strong>${esc(meta.role)}</p>` : ''
  const stage = meta.stage ? `<p class="case-role"><strong>目前階段</strong>${esc(meta.stage)}</p>` : ''
  const links = (meta.links ?? []).length
    ? `<p class="case-links">${meta.links.map((l) => l.href.startsWith('/')
        // 站內頁面（例如 /reports/ads/）同分頁開，外部網址才開新分頁
        ? `<a href="${esc(l.href)}">${esc(l.label)} <span aria-hidden="true">→</span></a>`
        : `<a target="_blank" rel="noreferrer" href="${esc(l.href)}">${esc(l.label)} <span aria-hidden="true">↗</span></a>`).join('')}</p>`
    : ''
  return `        <section class="case-summary" aria-label="30 秒看懂">
          <p class="case-summary-text">${esc(meta.summary)}</p>
          ${grid}
          ${stage}
          ${role}
          ${links}
        </section>
`
}

function beforeAfterBlock(rows = []) {
  if (!rows.length) return ''
  return `        <section class="case-compare" aria-labelledby="compare-title">
          <h2 id="compare-title">以前 → 現在</h2>
          <div class="case-compare-grid" role="table" aria-label="以前與現在的做法">
            <div class="case-compare-head" role="row"><span role="columnheader"></span><span role="columnheader">以前</span><span role="columnheader">現在</span></div>
${rows
  .map((r) => `            <div class="case-compare-row" role="row"><strong role="rowheader">${esc(r.label)}</strong><span role="cell" data-label="以前">${esc(r.before)}</span><span role="cell" data-label="現在">${esc(r.after)}</span></div>`)
  .join('\n')}
          </div>
        </section>
`
}

function shotsBlock(slug, shots = []) {
  if (!shots.length) return ''
  return `        <section class="case-shots" aria-labelledby="shots-title">
          <h2 id="shots-title">關鍵畫面</h2>
          <div class="case-shots-grid">
${shots
  .map((s, i) => `            <figure><img src="/images/cases/${slug}/${s.src}" alt="${esc(s.caption)}" width="${s.width ?? 1280}" height="${s.height ?? 720}" loading="lazy" decoding="async" /><figcaption><span>${i + 1}</span>${esc(s.caption)}</figcaption></figure>`)
  .join('\n')}
          </div>
        </section>
`
}

function flowBlock(slug, flow) {
  if (!flow) return ''
  return `        <figure class="case-flow">
          <img src="/images/cases/${slug}/${flow.src}" alt="${esc(flow.caption)}" width="${flow.width}" height="${flow.height}" loading="lazy" decoding="async" />
          <figcaption>${esc(flow.caption)}</figcaption>
        </figure>
`
}

function caseBody({ index, total, title, lead, note, chips: chipList, content, slug, prev, next, meta }) {
  const chips = chipList.length
    ? `<div class="case-chips">${chipList
        .map((b) => `<span class="chip chip-${b.tone}"><small>${esc(b.label)}</small>${esc(b.value)}</span>`)
        .join('')}</div>`
    : ''
  const nav = [
    prev ? `<a class="case-nav-link" href="/case/${prev.slug}/"><small>上一個案例</small>${esc(prev.title)}</a>` : '<span></span>',
    next ? `<a class="case-nav-link case-nav-next" href="/case/${next.slug}/"><small>下一個案例</small>${esc(next.title)}</a>` : '<span></span>',
  ].join('')
  const contactSubject = encodeURIComponent(`作品集案例諮詢：${title}`)

  return `      <main id="main" class="case-page section">
        <p class="eyebrow">CASE ${String(index).padStart(2, '0')} / ${String(total).padStart(2, '0')}</p>
        <h1>${esc(title)}</h1>
        ${lead && !meta?.summary ? `<p class="case-lead">${esc(lead)}</p>` : ''}
        ${chips}
${meta?.summary ? summaryBlock(meta) : note ? `        <p class="case-note">${marked.parseInline(stripEmoji(note))}</p>\n` : ''}${demoBlock(slug, meta?.chapters)}${beforeAfterBlock(meta?.beforeAfter)}${shotsBlock(slug, meta?.shots)}${flowBlock(slug, meta?.flow)}        <article class="prose">
${content}${meta?.footnote ? `
<p class="case-footnote">${esc(meta.footnote)}</p>` : ''}
        </article>
        <section class="case-contact" aria-labelledby="case-contact-title">
          <p class="eyebrow">下一步</p>
          <h2 id="case-contact-title">你也有類似流程想改善？</h2>
          <p>把目前的做法、卡點或想達成的結果寄給我，我們可以先從問題怎麼拆開始聊。</p>
          <a class="case-contact-link" href="mailto:${CONTACT_EMAIL}?subject=${contactSubject}" data-ga-event="contact_click" data-ga-entry-point="case_cta" data-ga-case-slug="${esc(slug)}">
            寄信聊聊 <span aria-hidden="true">→</span>
          </a>
        </section>
        <nav class="case-nav" aria-label="案例導覽">${nav}</nav>
        <p class="case-home"><a href="/cases/">← 看全部案例</a></p>
      </main>
`
}

// ── 全部案例、服務、履歷三頁 ────────────────────────────────────────────
// 首頁 2026-12-08 起只放 6 個精選案例，其餘收在 /cases/。招募方與客戶各有一個入口：
// /resume/（經歷時間軸、專長、學歷；有 PDF 檔才顯示下載鈕）、/services/（服務項目與聯絡方式）。三頁都是純靜態 HTML，
// 沿用案例頁模板與 CSP（不放 inline script）。

const hubPage = (slug, title, description, body) =>
  page({
    title,
    description,
    canonical: `${SITE}/${slug}/`,
    ogImage: `${SITE}/images/og-cover-v3.jpg`,
    breadcrumb: [
      { name: '首頁', url: `${SITE}/` },
      { name: title, url: `${SITE}/${slug}/` },
    ],
    body,
  })

function casesPage({ projects, importanceOrder, categoryLabels, categoryNotes, categoryOrder }, cases, featured) {
  const titleOf = Object.fromEntries(cases.map((c) => [c.slug, c.title]))
  const rank = (slug) => { const i = importanceOrder.indexOf(slug); return i === -1 ? importanceOrder.length : i }
  const sorted = [...projects].sort((a, b) => rank(a.slug) - rank(b.slug))
  const card = (p) => {
    const thumb = existsSync(join(ROOT, 'public/images/thumbs', `${p.slug}.webp`))
      ? `<img src="/images/thumbs/${p.slug}.webp" alt="" width="480" height="270" loading="lazy" decoding="async" />`
      : '<span class="hub-thumb-empty" aria-hidden="true"></span>'
    const tag = featured.includes(p.slug) ? '<em>精選</em>' : ''
    return `<li><a class="hub-card" href="/case/${p.slug}/">${thumb}<span class="hub-card-meta">${tag}<small>${esc(p.status)}</small></span><strong>${esc(p.title)}</strong><span>${esc(p.proof)}</span></a></li>`
  }
  const groups = categoryOrder
    .map((cat) => {
      const list = sorted.filter((p) => p.category === cat)
      if (!list.length) return ''
      return `        <section class="hub-group" aria-labelledby="cat-${cat}">
          <h2 id="cat-${cat}">${esc(categoryLabels[cat])}<span>${list.length} 案</span></h2>
          <p>${esc(categoryNotes[cat])}</p>
          <ul class="hub-grid">${list.map(card).join('')}</ul>
        </section>
`
    })
    .join('')
  const jump = categoryOrder.map((cat) => `<a href="#cat-${cat}">${esc(categoryLabels[cat])}</a>`).join('')
  // 案例資料夾存在、但 projects.ts 沒登錄的案例也要列出，否則爬蟲走不到
  const missing = cases.filter((c) => !projects.some((p) => p.slug === c.slug))
  const extra = missing.length
    ? `        <section class="hub-group"><h2>其他</h2><ul class="hub-grid">${missing.map((c) => `<li><a class="hub-card" href="/case/${c.slug}/"><strong>${esc(titleOf[c.slug])}</strong></a></li>`).join('')}</ul></section>\n`
    : ''
  return hubPage(
    'cases',
    '全部案例',
    `${projects.length} 個實際上線或交付的案例：營運系統、行銷活動與自動化，依分類列出。`,
    `      <main id="main" class="case-page hub-page section">
        <p class="eyebrow">ALL CASES / ${String(projects.length).padStart(2, '0')}</p>
        <h1>全部案例</h1>
        <p class="case-lead">首頁只放 6 個精選，這裡是全部 ${projects.length} 個。每一案都寫了原本卡在哪、怎麼改、改完的結果。</p>
        <nav class="hub-jump" aria-label="分類">${jump}</nav>
${groups}${extra}        <p class="case-home"><a href="/">← 回首頁</a></p>
      </main>
`,
  )
}

function servicesPage() {
  const mail = (subject) => `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}`
  const caseLink = (slug, label) => `<a href="/case/${slug}/">${esc(label)}</a>`
  return hubPage(
    'services',
    '服務項目',
    '廣告代操（Facebook／Instagram・Google Ads）與營運流程系統開發：服務範圍、合作方式與聯絡方式。',
    `      <main id="main" class="case-page hub-page section">
        <p class="eyebrow">SERVICES</p>
        <h1>服務項目</h1>
        <p class="case-lead">我接兩種案子：幫你投廣告，或把卡住的流程做成系統。兩種都可以只做其中一段。</p>

        <section class="hub-service" aria-labelledby="svc-ads">
          <p class="eyebrow">01</p>
          <h2 id="svc-ads">廣告代操｜Facebook／Instagram・Google Ads</h2>
          <dl class="hub-dl">
            <div><dt>做什麼</dt><dd>投放規劃、文案與素材整理、受眾／預算／排程設定，GA4 與 Pixel 追蹤，每天看成效、定期回報。Google Ads 目前承接 YouTube 影片廣告。</dd></div>
            <div><dt>適合誰</dt><dd>有活動或產品要推，想知道錢花到哪裡、客人從哪個入口來。</dd></div>
            <div><dt>合作方式</dt><dd>按月，或依活動檔期。服務費依範圍洽詢，媒體預算與素材製作另外確認。</dd></div>
            <div><dt>做過的案例</dt><dd><a href="/reports/ads/">廣告投放案例（Meta 與 Google Ads）</a>、${caseLink('15-meta-ads-warroom', '廣告成效戰情室')}、${caseLink('20-campaign-measurement', '活動成效量測機制')}</dd></div>
          </dl>
          <a class="case-contact-link" href="${mail('廣告代操洽詢')}" data-ga-event="contact_click" data-ga-entry-point="services_ads_cta">洽詢廣告代操 <span aria-hidden="true">→</span></a>
        </section>

        <section class="hub-service" aria-labelledby="svc-sys">
          <p class="eyebrow">02</p>
          <h2 id="svc-sys">營運流程系統開發</h2>
          <dl class="hub-dl">
            <div><dt>做什麼</dt><dd>報名、售票、核銷、對帳、評論回覆這類每天重複的流程，做成網頁系統或自動排程。上線後可以按月維護。</dd></div>
            <div><dt>適合誰</dt><dd>現在靠表單、試算表和人工核對撐著，量一大就出錯或要加班的團隊。</dd></div>
            <div><dt>合作方式</dt><dd>先把流程、例外情況和驗收條件談清楚，再依範圍報價。</dd></div>
            <div><dt>做過的案例</dt><dd>${caseLink('01-summer-camp', '夏令營線上報名系統')}、${caseLink('13-customer-service-automation', 'Google 評論 AI 回覆系統')}、${caseLink('14-anniversary-find-four', '4 周年尋4大作戰')}、${caseLink('17-linegate-ticketing', 'LINE 電子票券與核銷')}</dd></div>
          </dl>
          <a class="case-contact-link" href="${mail('系統開發洽詢')}" data-ga-event="contact_click" data-ga-entry-point="services_system_cta">洽詢系統開發 <span aria-hidden="true">→</span></a>
        </section>

        <section class="hub-steps" aria-labelledby="svc-flow">
          <h2 id="svc-flow">怎麼開始</h2>
          <ol>
            <li><strong>寄信說現況</strong>現在怎麼做、卡在哪、想在什麼時候前完成。有網址或表單畫面一起附上更好。</li>
            <li><strong>我回覆可行範圍</strong>2 個工作天內回信，說明我會怎麼做、需要你準備什麼。</li>
            <li><strong>確認範圍再開工</strong>範圍、時程、費用談定後才開始，中途要加項目會先講。</li>
          </ol>
          <p class="hub-contact">Email：<a href="mailto:${CONTACT_EMAIL}" data-ga-event="contact_click" data-ga-entry-point="services_email">${CONTACT_EMAIL}</a>　LinkedIn：<a href="${LINKEDIN}" target="_blank" rel="noopener noreferrer">toyo-chang</a></p>
        </section>
        <p class="case-home"><a href="/">← 回首頁</a></p>
      </main>
`,
  )
}

async function resumePage() {
  const file = join(ROOT, 'src', 'data', 'resume.json')
  if (!existsSync(file)) return null
  const r = JSON.parse(await readFile(file, 'utf8'))
  const pdf = existsSync(join(ROOT, 'public', 'resume', 'toyo-chang-resume.pdf'))
  const period = (x) => `${esc(x.start)}–${esc(x.end || '至今')}`
  // 2026-12-09 v1b 排版：頁首名片卡，下面左欄經歷、右欄專長／學歷／證照（桌機 sticky），手機與列印收成一欄。
  const exp = r.experience
    .map(
      (x) => `<li><p class="hub-period">${period(x)}</p><h3>${esc(x.title)}<span>${esc(x.org)}</span></h3>${
        x.points?.length ? `<ul>${x.points.map((p) => `<li>${esc(p)}</li>`).join('')}</ul>` : ''
      }${x.cases?.length ? `<p class="hub-cases">相關案例：${x.cases.map((s) => `<a href="/case/${s.slug}/">${esc(s.label)}</a>`).join('、')}</p>` : ''}</li>`,
    )
    .join('')
  const edu = (r.education ?? [])
    .map((x) => `<li><strong>${esc(x.school)}</strong><span>${esc(x.dept)}</span><small>${period(x)}</small></li>`)
    .join('')
  const certs = (r.skills ?? []).filter(([k]) => k === '證照').flatMap(([, v]) => v.split('、').map((t) => `<li>${esc(t.trim())}</li>`)).join('')
  const skills = (r.skills ?? []).filter(([k]) => k !== '證照')
    .map(([k, v]) => `<div><h3>${esc(k)}</h3><ul class="skill-tags">${v.split('、').map((t) => `<li>${esc(t.trim())}</li>`).join('')}</ul></div>`)
    .join('')
  const photo = existsSync(join(ROOT, 'public', 'images', 'profile.jpg'))
  const portrait = photo
    ? `<img class="resume-portrait" src="/images/profile.jpg" alt="${esc(r.name)}" width="160" height="160" />`
    : `<span class="resume-portrait is-placeholder" aria-hidden="true">T</span>`
  return hubPage(
    'resume',
    '經歷與履歷',
    r.summary,
    `      <main id="main" class="case-page hub-page resume-page rv-page section">
        <header class="rv-card">
          ${portrait}
          <div class="rv-card-body">
            <p class="rv-kicker">履歷 RESUME</p>
            <h1>${esc(r.name)}</h1>
            <p class="resume-headline">${esc(r.headline)}</p>
            <p class="rv-summary">${esc(r.summary)}</p>
            <p class="rv-actions"><a class="rv-mail" href="mailto:${CONTACT_EMAIL}" data-ga-event="contact_click" data-ga-entry-point="resume_cta">寄信聯絡我</a>${pdf ? `<a class="rv-ghost" href="/resume/toyo-chang-resume.pdf" download>下載 PDF</a>` : ''}<a class="rv-ghost" href="${LINKEDIN}" target="_blank" rel="noopener noreferrer">LinkedIn</a><a class="rv-ghost" href="${GITHUB}" target="_blank" rel="noopener noreferrer">GitHub</a></p>
            <p class="resume-print-contact">${CONTACT_EMAIL}　｜　linkedin.com/in/toyo-chang　｜　toyo-chang.pages.dev</p>
          </div>
        </header>
        <div class="rv-body">
          <section class="rv-main" aria-labelledby="exp"><h2 id="exp">工作經歷</h2><ol class="rv-timeline">${exp}</ol></section>
          <aside class="rv-side" aria-label="專長與學歷">
            ${skills ? `<section aria-labelledby="skills"><h2 id="skills">專長</h2>${skills}</section>` : ''}
            ${edu ? `<section aria-labelledby="edu"><h2 id="edu">學歷</h2><ul class="rv-edu">${edu}</ul></section>` : ''}
            ${certs ? `<section aria-labelledby="certs"><h2 id="certs">證照</h2><ul class="rv-certs">${certs}</ul></section>` : ''}
          </aside>
        </div>
        <p class="case-home"><a href="/">← 回首頁</a>　・　<a href="/cases/">看全部案例</a></p>
      </main>
`,
  )
}

async function buildHubPages(mod, cases) {
  const showcase = JSON.parse(await readFile(join(ROOT, 'src', 'data', 'showcase.json'), 'utf8'))
  const pages = [
    ['cases', casesPage(mod, cases, showcase.featured ?? []), lastModified('src/data', 'scripts/build-cases.mjs')],
    ['services', servicesPage(), lastModified('scripts/build-cases.mjs')],
    ['resume', await resumePage(), lastModified('src/data/resume.json', 'public/resume')],
  ]
  const urls = []
  for (const [slug, html, lastmod] of pages) {
    if (!html) {
      console.warn(`/${slug}/ 沒有資料，略過`)
      continue
    }
    await mkdir(join(DIST, slug), { recursive: true })
    await writeFile(join(DIST, slug, 'index.html'), html)
    urls.push({ loc: `${SITE}/${slug}/`, priority: '0.7', lastmod })
    console.log(`${slug}/`.padEnd(40), `${(html.length / 1024).toFixed(0)} KB`)
  }
  return urls
}

let CSS_HREF = '/assets/index.css'

const TODAY = new Date().toISOString().slice(0, 10)

// sitemap 的 lastmod 取「這個頁面的內容來源最後一次 commit 的日期」，而不是建置日期。
// 以前每次部署都把 18 個網址標成今天全部更新過，包括三個月沒動的案例——對 Google
// 來說這種 lastmod 不可信。
//
// 日期來自 scripts/lastmod.json，由 build-lastmod.mjs 在本機查 git 後產生並進版控。
// 不在這裡直接查 git 的原因：Cloudflare Pages 用淺層 clone，那邊查出來所有路徑都是
// 同一個日期（實測過，線上 sitemap 因此只剩一個日期）。查不到的路徑退回建置日期。
let LASTMOD = {}
try {
  LASTMOD = JSON.parse(await readFile(join(ROOT, 'scripts', 'lastmod.json'), 'utf8'))
} catch {
  console.warn('讀不到 scripts/lastmod.json，sitemap 的 lastmod 全部退回建置日期')
}

function lastModified(...paths) {
  const dates = paths.map((p) => LASTMOD[p.split('\\').join('/')]).filter(Boolean)
  return dates.sort().pop() ?? TODAY
}

async function main() {
  const assets = await readdir(join(DIST, 'assets'))
  CSS_HREF = `/assets/${assets.find((f) => f.endsWith('.css'))}`

  const slugs = (await readdir(ROOT, { withFileTypes: true }))
    .filter((e) => e.isDirectory() && CASE_DIR.test(e.name))
    .map((e) => e.name)
    .sort()

  // 案例頁的編號與上一個／下一個照首頁的 importanceOrder；沒列到的新案例排在最後。
  const { statuses, importanceOrder, mod } = await readProjectData()
  const rank = (slug) => { const i = importanceOrder.indexOf(slug); return i === -1 ? importanceOrder.length : i }
  slugs.sort((a, b) => rank(a) - rank(b) || a.localeCompare(b))

  // 先讀一輪標題，前後導覽才有名字可用
  const cases = []
  for (const slug of slugs) {
    const md = await readFile(join(ROOT, slug, 'README.md'), 'utf8')
    const front = extractFrontMatter(md)
    let meta = await readCaseMeta(slug)
    if (meta) {
      const titles = sections(rewriteLinks(marked.parser(front.body), slug)).items.map((s) => s.title)
      const errors = validateMeta(slug, meta, titles)
      if (errors.length) {
        console.warn(`[case.json] ${slug} 有錯，這頁先用純 README 版面：\n  ${errors.join('\n  ')}`)
        meta = null
      }
    }
    // case.json 的 title 覆寫 README 第一行：README 保留技術名稱，網站顯示白話標題。
    cases.push({ slug, md, meta, ...front, ...(meta?.title ? { title: meta.title } : {}) })
  }
  await validateShowcase(cases)

  // 首頁的內容來自 React 元件與案例資料，所以看 src/ 與 index.html
  const urls = [
    { loc: `${SITE}/`, priority: '1.0', lastmod: lastModified('src', 'index.html') },
  ]

  for (const [i, item] of cases.entries()) {
    const { slug, title, lead, note, badges, body, meta } = item
    // 章節目錄拿掉了：摘要、對照與截圖移到前面後，正文變短，技術細節也收合了。
    const content = arrangeProse(rewriteLinks(marked.parser(body), slug), meta)
    const chips = headerChips(badges, statuses[slug])
    const ogImage = existsSync(join(ROOT, 'public/images/cases', slug, 'og.jpg'))
      ? `${SITE}/images/cases/${slug}/og.jpg`
      : `${SITE}/images/og-cover-v3.jpg`
    const canonical = `${SITE}/case/${slug}/`

    const html = page({
      title,
      description: meta?.summary || lead || note || title,
      canonical,
      ogImage,
      breadcrumb: [
        { name: '首頁', url: `${SITE}/` },
        { name: title, url: canonical },
      ],
      body: caseBody({
        index: i + 1,
        total: cases.length,
        title, lead, note, chips, content, slug, meta,
        prev: cases[i - 1],
        next: cases[i + 1],
      }),
    })

    await mkdir(join(DIST, 'case', slug), { recursive: true })
    await writeFile(join(DIST, 'case', slug, 'index.html'), html)
    urls.push({ loc: canonical, priority: '0.8', lastmod: lastModified(slug) })
    console.log(`case/${slug}/`.padEnd(40), `${(html.length / 1024).toFixed(0)} KB`)

    // 案例資料夾裡的補充文件（例如成效報告）也一起產頁
    const extras = (await readdir(join(ROOT, slug))).filter((f) => f.endsWith('.md') && f !== 'README.md')
    for (const file of extras) {
      const sub = kebab(file.replace(/\.md$/, ''))
      const raw = await readFile(join(ROOT, slug, file), 'utf8')
      const front = extractFrontMatter(raw)
      const subParsed = rewriteLinks(marked.parser(front.body), slug)
      const subToc = withToc(subParsed)
      const subCanonical = `${SITE}/case/${slug}/${sub}/`
      const subHtml = page({
        title: front.title,
        description: front.lead || front.note || front.title,
        canonical: subCanonical,
        ogImage,
        breadcrumb: [
          { name: '首頁', url: `${SITE}/` },
          { name: title, url: canonical },
          { name: front.title, url: subCanonical },
        ],
        body: `      <main id="main" class="case-page section">
        <p class="eyebrow"><a href="/case/${slug}/">${esc(title)}</a> / 補充文件</p>
        <h1>${esc(front.title)}</h1>
        ${front.lead ? `<p class="case-lead">${esc(front.lead)}</p>` : ''}
        ${subToc.toc}
        <article class="prose">
${subToc.html}
        </article>
        <p class="case-home"><a href="/case/${slug}/">← 回 ${esc(title)}</a></p>
      </main>
`,
      })
      await mkdir(join(DIST, 'case', slug, sub), { recursive: true })
      await writeFile(join(DIST, 'case', slug, sub, 'index.html'), subHtml)
      urls.push({ loc: subCanonical, priority: '0.5', lastmod: lastModified(join(slug, file)) })
      console.log(`case/${slug}/${sub}/`.padEnd(40), `${(subHtml.length / 1024).toFixed(0)} KB`)
    }
  }

  // 全部案例、服務、履歷三頁（2026-12-08 首頁只留 6 案後新增）
  for (const extra of await buildHubPages(mod, cases)) urls.push(extra)

  // 廣告投放報告頁是 public/ 下的靜態頁，不經過案例模板，手動列入
  urls.push({ loc: `${SITE}/reports/ads/`, priority: '0.7', lastmod: lastModified('public/reports/ads') })

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url>
    <loc>${u.loc}</loc>
    <lastmod>${u.lastmod}</lastmod>
    <priority>${u.priority}</priority>
  </url>`).join('\n')}
</urlset>
`
  await writeFile(join(DIST, 'sitemap.xml'), sitemap)

  // 自訂 404：Cloudflare Pages 找不到路徑時會送這一頁。放在這裡產生是因為要沿用
  // vite build 產出的 hashed CSS 檔名，跟案例頁走同一套外觀。
  const notFound = page({
    title: '找不到這個頁面',
    description: '你要找的頁面不存在，可能是網址輸錯或該頁已經移動。',
    canonical: `${SITE}/404`,
    ogImage: `${SITE}/images/og-cover-v3.jpg`,
    body: `      <main id="main" class="case-page section">
        <p class="eyebrow">404</p>
        <h1>找不到這個頁面</h1>
        <p class="case-lead">網址可能輸錯了，或這一頁已經移動。從下面兩個入口都能回到正軌。</p>
        <p class="case-home"><a href="/">← 回首頁</a> ・ <a href="/cases/">看全部案例</a></p>
      </main>
`,
  })
  await writeFile(join(DIST, '404.html'), notFound)

  const dates = [...new Set(urls.map((u) => u.lastmod))].sort()
  console.log(`\n${cases.length} 個案例頁，sitemap 收錄 ${urls.length} 個網址`)
  console.log(`lastmod 跨 ${dates.length} 個日期（${dates[0]} ~ ${dates[dates.length - 1]}），404 頁已產生`)
}

main()
