import assert from 'node:assert/strict'
import { readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import vm from 'node:vm'

const root = join(import.meta.dirname, '..')
const gaSource = await readFile(join(root, 'public', 'ga.js'), 'utf8')

function loadGa(hostname, { search = '', storage } = {}) {
  let clickListener
  const dataLayer = []
  const window = { dataLayer }
  const document = {
    createElement: () => ({}),
    querySelectorAll: () => [],
    head: { appendChild: () => {} },
    addEventListener: (type, listener) => {
      if (type === 'click') clickListener = listener
    },
  }

  const replaced = []
  const history = { state: null, replaceState: (_state, _title, url) => replaced.push(url) }
  const context = { Date, document, location: { hostname, search, pathname: '/', hash: '' }, window, history, URLSearchParams }
  if (storage) context.localStorage = storage
  vm.runInNewContext(gaSource, context)
  return { clickListener, dataLayer, window, replaced }
}

const local = loadGa('localhost')
assert.equal(local.window.gtag, undefined, 'localhost 不應建立 gtag')
assert.equal(local.clickListener, undefined, 'localhost 不應安裝 GA click listener')

// 內部流量標記：?internal=1 寫入 localStorage，traffic_type 要在 config（page_view）之前設定
function memoryStorage(initial = {}) {
  const data = { ...initial }
  return { data, getItem: k => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v) }, removeItem: k => { delete data[k] } }
}
const commands = layer => layer.map(entry => Array.from(entry))
const setsInternal = layer => commands(layer).some(c => c[0] === 'set' && c[1]?.traffic_type === 'internal')

const optInStorage = memoryStorage()
const optIn = loadGa('toyo-chang.pages.dev', { search: '?internal=1&utm_source=x', storage: optInStorage })
assert.equal(optInStorage.data.ga_internal_traffic, '1', '?internal=1 應寫入內部流量標記')
assert.ok(setsInternal(optIn.dataLayer), '?internal=1 應設定 traffic_type=internal')
const optInCmds = commands(optIn.dataLayer)
assert.ok(optInCmds.findIndex(c => c[0] === 'set') < optInCmds.findIndex(c => c[0] === 'config'), 'traffic_type 要在 config 之前設定')
assert.deepEqual(optIn.replaced, ['/?utm_source=x'], '網址應移除 internal 參數並保留其他參數')

const returning = loadGa('toyo-chang.pages.dev', { storage: memoryStorage({ ga_internal_traffic: '1' }) })
assert.ok(setsInternal(returning.dataLayer), '已標記的裝置再次造訪也應帶 traffic_type')
assert.deepEqual(returning.replaced, [], '沒有 internal 參數時不改網址')

const optOutStorage = memoryStorage({ ga_internal_traffic: '1' })
const optOut = loadGa('toyo-chang.pages.dev', { search: '?internal=0', storage: optOutStorage })
assert.equal(optOutStorage.data.ga_internal_traffic, undefined, '?internal=0 應移除標記')
assert.ok(!setsInternal(optOut.dataLayer), '?internal=0 後不應帶 traffic_type')

const visitor = loadGa('toyo-chang.pages.dev', { storage: memoryStorage() })
assert.ok(!setsInternal(visitor.dataLayer), '一般訪客不應帶 traffic_type')
const blocked = loadGa('toyo-chang.pages.dev', { search: '?internal=1' })
assert.ok(!setsInternal(blocked.dataLayer), '無法使用 localStorage 時視為一般訪客且不報錯')
assert.ok(commands(blocked.dataLayer).some(c => c[0] === 'config'), '無法使用 localStorage 時仍要送 config')

const production = loadGa('toyo-chang.pages.dev')
assert.equal(typeof production.window.gtag, 'function', '正式網域應建立 gtag')
assert.equal(typeof production.clickListener, 'function', '正式網域應安裝 click listener')

const attributes = new Map([
  ['data-ga-event', 'contact_click'],
  ['data-ga-entry-point', 'case_cta'],
  ['data-ga-case-slug', '01-summer-camp'],
])
const trackedLink = { getAttribute: (name) => attributes.get(name) ?? null }
production.clickListener({ target: { closest: () => trackedLink } })

const eventCalls = production.dataLayer.map(entry => Array.from(entry)).filter(entry => entry[0] === 'event')
assert.equal(eventCalls.length, 1, '單次 CTA 點擊只能送出一筆事件')
assert.equal(eventCalls[0][1], 'contact_click')
assert.deepEqual(JSON.parse(JSON.stringify(eventCalls[0][2])), {
  case_slug: '01-summer-camp',
  entry_point: 'case_cta',
  transport_type: 'beacon',
})

production.clickListener({ target: {} })
assert.equal(
  production.dataLayer.map(entry => Array.from(entry)).filter(entry => entry[0] === 'event').length,
  1,
  '非追蹤元素不得送出事件',
)

const invalidAttributes = new Map([
  ['data-ga-event', 'unapproved_event'],
  ['data-ga-entry-point', 'case_cta'],
  ['data-ga-case-slug', '01-summer-camp'],
])
production.clickListener({ target: { closest: () => ({ getAttribute: name => invalidAttributes.get(name) ?? null }) } })
assert.equal(
  production.dataLayer.map(entry => Array.from(entry)).filter(entry => entry[0] === 'event').length,
  1,
  '未列入白名單的事件不得送出',
)

const invalidEntryPointAttributes = new Map([
  ['data-ga-event', 'contact_click'],
  ['data-ga-entry-point', 'unexpected_cta'],
  ['data-ga-case-slug', '01-summer-camp'],
])
production.clickListener({ target: { closest: () => ({ getAttribute: name => invalidEntryPointAttributes.get(name) ?? null }) } })
assert.equal(
  production.dataLayer.map(entry => Array.from(entry)).filter(entry => entry[0] === 'event').length,
  1,
  '非 case_cta 入口不得送出事件',
)

// 服務頁與履歷頁的入口：白名單內才送，且不帶 case_slug
const pageClick = (entryPoint, slug = null) => production.clickListener({ target: { closest: () => ({
  getAttribute: name => ({ 'data-ga-event': 'contact_click', 'data-ga-entry-point': entryPoint, 'data-ga-case-slug': slug })[name] ?? null,
}) } })
const eventsNow = () => production.dataLayer.map(entry => Array.from(entry)).filter(entry => entry[0] === 'event')
for (const entryPoint of ['services_ads_cta', 'services_system_cta', 'services_email', 'resume_cta']) {
  const before = eventsNow().length
  pageClick(entryPoint, '01-summer-camp')
  const added = eventsNow().slice(before)
  assert.equal(added.length, 1, `${entryPoint} 應送出一筆 contact_click`)
  assert.deepEqual(JSON.parse(JSON.stringify(added[0][2])), { entry_point: entryPoint, transport_type: 'beacon' }, `${entryPoint} 不應帶 case_slug`)
}
const pageEventCount = eventsNow().length
pageClick('unexpected_cta')
assert.equal(eventsNow().length, pageEventCount, '非白名單入口不得送出事件')

for (const invalidSlug of [null, 'summer camp', '../summer-camp']) {
  const invalidSlugAttributes = new Map([
    ['data-ga-event', 'contact_click'],
    ['data-ga-entry-point', 'case_cta'],
    ['data-ga-case-slug', invalidSlug],
  ])
  production.clickListener({ target: { closest: () => ({ getAttribute: name => invalidSlugAttributes.get(name) ?? null }) } })
}
assert.equal(
  production.dataLayer.map(entry => Array.from(entry)).filter(entry => entry[0] === 'event').length,
  pageEventCount,
  '缺少或格式錯誤的案例 slug 不得送出事件',
)

const caseRoot = join(root, 'dist', 'case')
const caseDirectories = (await readdir(caseRoot, { withFileTypes: true })).filter(entry => entry.isDirectory())
const sourceCases = (await readdir(root, { withFileTypes: true }))
  .filter(entry => entry.isDirectory() && /^\d\d-/.test(entry.name))
  .map(entry => entry.name).sort()
assert.ok(sourceCases.length > 0, '應有可建置的案例來源')
const homepage = await readFile(join(root, 'dist', 'index.html'), 'utf8')
// 首頁只放精選，其餘從 /cases/ 進入；兩頁合起來要涵蓋每一份案例來源
const casesIndex = await readFile(join(root, 'dist', 'cases', 'index.html'), 'utf8')
const linkedCases = html => [...html.matchAll(/href="\/case\/([^"/]+)\/"/g)].map(match => match[1])
const homepageCases = [...new Set([...linkedCases(homepage), ...linkedCases(casesIndex)])].sort()
assert.deepEqual(sourceCases, homepageCases, '每個首頁或全部案例頁的連結都應有來源，且每份案例來源都應有入口')
assert.match(homepage, /href="\/cases\/"/, '首頁應連到全部案例頁')
assert.deepEqual(caseDirectories.map(entry => entry.name).sort(), sourceCases, '案例產物應完整對應來源目錄')

// 服務頁與履歷頁寫死或從 resume.json 帶入的案例連結，也都要有對應來源
for (const hub of ['services', 'resume']) {
  const html = await readFile(join(root, 'dist', hub, 'index.html'), 'utf8')
  assert.doesNotMatch(html, /\sonclick=/i, `/${hub}/ 不得有 inline onclick`)
  for (const link of html.match(/<a [^>]*href="mailto:[^"]*"[^>]*>/g) ?? []) {
    assert.match(link, /data-ga-event="contact_click"/, `/${hub}/ 的寄信連結都要有 contact_click`)
    const entry = link.match(/data-ga-entry-point="([^"]+)"/)?.[1]
    assert.ok(['services_ads_cta', 'services_system_cta', 'services_email', 'resume_cta'].includes(entry), `/${hub}/ 寄信連結的入口 ${entry} 不在白名單`)
  }
  for (const slug of new Set(linkedCases(html))) assert.ok(sourceCases.includes(slug), `/${hub}/ 連到不存在的案例 ${slug}`)
}

for (const directory of caseDirectories) {
  const html = await readFile(join(caseRoot, directory.name, 'index.html'), 'utf8')
  assert.equal((html.match(/data-ga-event="contact_click"/g) ?? []).length, 1, `${directory.name} 應有且只有一個聯絡 CTA`)
  assert.match(html, /data-ga-entry-point="case_cta"/)
  assert.doesNotMatch(html, /\sonclick=/i, `${directory.name} 不得產生 inline onclick`)
}

// 廣告投放報告頁是 public/ 下的靜態頁，不經過案例模板，另外檢查 GA 與聯絡事件
const reportHtml = await readFile(join(root, 'dist', 'reports', 'ads', 'index.html'), 'utf8')
assert.match(reportHtml, /<script src="\/ga\.js" defer><\/script>/, '報告頁應載入 /ga.js')
assert.equal((reportHtml.match(/data-ga-event="contact_click"/g) ?? []).length, 1, '報告頁應有且只有一個聯絡 CTA')
assert.match(reportHtml, /data-ga-entry-point="case_cta"/)
assert.match(reportHtml, /data-ga-case-slug="\d{2}-[a-z0-9-]+"/)
assert.doesNotMatch(reportHtml, /\sonclick=/i, '報告頁不得有 inline onclick')

console.log('analytics contract: PASS')
