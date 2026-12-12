// GA4 埋碼。首頁（Vite SPA）與 scripts/build-cases.mjs 產生的案例靜態頁共用這一支，
// ID 只寫在這裡一處，換 GA4 資源時只要改下面這行。
// CSP 是 script-src 'self'，所以不能用 Google 官方那段 inline snippet，必須走這個外部檔。
// GA4 資源「Toyo Chang Portfolio」(94064420 / 553889304)，串流 15764484246
var GA_ID = 'G-TQ3RS0NCNE'

// 本機 dev / preview 不送資料，避免自己開發的瀏覽把流量灌進正式報表。
var IS_LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)

if (!IS_LOCAL && GA_ID.indexOf('G-X') !== 0) {
  var loader = document.createElement('script')
  loader.async = true
  loader.src = 'https://www.googletagmanager.com/gtag/js?id=' + GA_ID
  document.head.appendChild(loader)

  window.dataLayer = window.dataLayer || []
  window.gtag = function () {
    window.dataLayer.push(arguments)
  }
  window.gtag('js', new Date())

  // 內部流量：在任一裝置開一次 /?internal=1，之後這台裝置的事件都帶 traffic_type=internal，
  // 由 GA4 的「Internal Traffic」資料篩選器排除（手機、換 IP 也有效）。/?internal=0 取消。
  // 網址上的參數在送出 page_view 前移除，避免出現在 page_location。
  var INTERNAL_KEY = 'ga_internal_traffic'
  var isInternal = false
  try {
    var params = new URLSearchParams(location.search)
    var flag = params.get('internal')
    if (flag === '1') localStorage.setItem(INTERNAL_KEY, '1')
    if (flag === '0') localStorage.removeItem(INTERNAL_KEY)
    if (flag !== null) {
      params.delete('internal')
      var query = params.toString()
      history.replaceState(history.state, '', location.pathname + (query ? '?' + query : '') + location.hash)
    }
    isInternal = localStorage.getItem(INTERNAL_KEY) === '1'
  } catch (error) {
    // 無痕或封鎖儲存空間時視為一般訪客
  }
  if (isInternal) window.gtag('set', { traffic_type: 'internal' })

  window.gtag('config', GA_ID)

  // 靜態案例頁沒有 React runtime，以 data-ga-* 宣告事件，集中由這裡送出。
  // 只接受列在下方的非個資參數，避免 DOM 上的其他 data attribute 意外進入 GA4。
  var PAGE_ENTRY_POINTS = ['services_ads_cta', 'services_system_cta', 'services_email', 'resume_cta']
  document.addEventListener('click', function (event) {
    var source = event.target
    if (!source || typeof source.closest !== 'function') return

    var target = source.closest('[data-ga-event]')
    if (!target) return

    var eventName = target.getAttribute('data-ga-event')
    var caseSlug = target.getAttribute('data-ga-case-slug')
    var entryPoint = target.getAttribute('data-ga-entry-point')
    if (eventName !== 'contact_click') return
    // case_cta 一定帶案例 slug；服務頁與履歷頁的入口不屬於單一案例，不帶 slug
    if (entryPoint === 'case_cta') {
      if (!caseSlug || !/^\d{2}-[a-z0-9-]+$/.test(caseSlug)) return
      window.gtag('event', eventName, {
        case_slug: caseSlug,
        entry_point: entryPoint,
        transport_type: 'beacon',
      })
      return
    }
    if (PAGE_ENTRY_POINTS.indexOf(entryPoint) === -1) return
    window.gtag('event', eventName, {
      entry_point: entryPoint,
      transport_type: 'beacon',
    })
  })
}

// 頁尾年份：靜態頁的年份是 build 當下寫進去的，這裡在瀏覽時換成訪客當地的今年，
// 跨年不必重新部署。首頁由 React 在瀏覽器端渲染，本來就是即時年份。放在 GA 判斷外，本機也會跑。
var yearNodes = document.querySelectorAll('[data-current-year]')
for (var i = 0; i < yearNodes.length; i++) yearNodes[i].textContent = String(new Date().getFullYear())
