// 把 Google 評論回覆系統的實際 AI 輸出做成一段可錄影的「審核表」畫面。
//
// 用途是 13-customer-service-automation：它的操作台是 Google Sheet，裡面是正式評論與
// 帳號權限，不能直接開來錄。所以拿專案自己留下的 AI 輸出原文
// （99cutezoo-cs/samples/review-ai-results.json，2026 年 9 月驗收樣本）來排版；
// 評論、分類、風險等級、自動回覆判定與草稿都是原文，只有表格外觀是重現的。
//
// 去敏：來源資料本來就不含評論者姓名；Critical／High 的評論內容與草稿不顯示，
// 只顯示星等、分類與「安全檢查阻擋」。狀態欄由待審核變成已回覆是流程示意，
// 這批樣本沒有公開發布，頁尾會寫明。
//
// 動畫全用 CSS，頁面裡沒有 JS，錄影時節奏固定。

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const EMOJI = /[\p{Extended_Pictographic}\u{1F1E6}-\u{1F1FF}\u{1F3FB}-\u{1F3FF}‍️]/gu

/** Google 自帶翻譯的評論只留原文那段。 */
export function originalText(text) {
  const t = text.replace(/\s+/g, ' ').trim()
  const orig = t.match(/\(Original\)\s*(.+)$/)
  const kept = orig ? orig[1] : t.replace(/\s*\(Translated by Google\)[\s\S]*$/, '')
  return kept.replace(EMOJI, '').trim()
}

const STARS = (n) => '★'.repeat(n) + '<span class="off">' + '★'.repeat(5 - n) + '</span>'

export function renderReviewSheetPage({ title, sheetName, rows, footnote }) {
  // 時間軸（秒）：逐列收進表格 → 草稿與風險浮現 → 前兩列核准並發布 → 高風險列被擋下
  const rowAt = (i) => 0.8 + i * 0.7
  const draftAt = (i) => 2.6 + i * 0.6
  const approveAt = [7.2, 8.4]
  const publishAt = [9.8, 10.6]
  const blockAt = 12.2

  const body = rows.map((r, i) => {
    const blocked = r.risk === 'Critical' || r.risk === 'High'
    const approve = approveAt[i]
    const status = blocked
      ? `<span class="st st-human">人工優先</span><span class="st st-block" style="animation-delay:${blockAt}s">安全檢查阻擋，不發布</span>`
      : approve !== undefined
        ? `<span class="st st-wait swap-out" style="--t:${approve}s">待審核</span><span class="st st-ok swap-in swap-out" style="--t:${approve}s;--t2:${publishAt[i]}s">核准送出</span><span class="st st-done swap-in" style="--t:${publishAt[i]}s">已回覆</span>`
        : '<span class="st st-wait">待審核</span>'
    const replied = approve !== undefined
      ? `<span class="swap-in" style="--t:${publishAt[i]}s">已回寫</span>`
      : ''
    const review = blocked ? '<span class="hidden-text">內容涉及高風險情境，不公開</span>' : esc(r.text)
    const draft = blocked ? '<span class="hidden-text">草稿不公開</span>' : esc(r.draft)
    return `<tr class="row${approve !== undefined ? ' focus' : ''}${blocked ? ' blocked' : ''}" style="--r:${rowAt(i)}s;--hl:${approve ?? 99}s;--bl:${blocked ? blockAt : 99}s">
  <td class="num">${i + 2}</td>
  <td class="stars">${STARS(r.rating)}</td>
  <td class="text">${review}</td>
  <td>${esc(r.category)}</td>
  <td class="fade" style="animation-delay:${draftAt(i)}s"><span class="risk risk-${r.risk.toLowerCase()}">${esc(r.risk)}</span></td>
  <td class="fade" style="animation-delay:${draftAt(i)}s">${r.auto ? '<span class="auto yes">可</span>' : '<span class="auto no">否</span>'}</td>
  <td class="draft"><span class="typing" style="--a:${rowAt(i) + 0.2}s;--d:${draftAt(i)}s">AI 產生中…</span><span class="fade" style="animation-delay:${draftAt(i)}s">${draft}</span></td>
  <td class="status">${status}</td>
  <td class="replied">${replied}</td>
</tr>`
  }).join('\n')

  const steps = [
    ['收錄新評論', 0.8], ['AI 草稿與風險分級', 2.6], ['人工核准', 7.2], ['每小時發布並回寫', 9.8], ['高風險擋下', 12.2],
  ]
  const stepHtml = steps.map(([label, t], i) => `<li style="--t:${t}s"><b>${i + 1}</b>${esc(label)}</li>`).join('')

  return `<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8" />
<title>${esc(title)}</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; background: #f8fafd; color: #1f1f1f; font: 14px/1.55 "Microsoft JhengHei", "Noto Sans TC", system-ui, sans-serif; }
  .top { display: flex; align-items: center; gap: 12px; height: 56px; padding: 0 18px; background: #fff; border-bottom: 1px solid #e3e6ea; }
  .logo { width: 26px; height: 34px; border-radius: 3px; background: #1e8e3e; position: relative; }
  .logo::after { content: ''; position: absolute; inset: 11px 6px 7px; border: 2px solid #fff; border-radius: 1px; }
  .top h1 { margin: 0; font-size: 17px; font-weight: 500; }
  .top small { color: #5f6368; font-size: 12px; }
  .top .mock { margin-left: auto; padding: 4px 10px; border-radius: 12px; background: #e6f4ea; color: #137333; font-size: 12px; }
  .bar { display: flex; align-items: center; gap: 10px; height: 34px; padding: 0 14px; background: #fff; border-bottom: 1px solid #e3e6ea; color: #5f6368; font-size: 12px; }
  .bar i { font-style: italic; font-family: serif; }
  .steps { display: flex; gap: 8px; margin: 0; padding: 10px 14px; list-style: none; background: #fff; border-bottom: 1px solid #e3e6ea; }
  .steps li { display: flex; align-items: center; gap: 6px; padding: 4px 12px 4px 4px; border-radius: 14px; background: #f1f3f4; color: #80868b; font-size: 12px; animation: step .4s var(--t) both; }
  .steps b { display: grid; place-items: center; width: 20px; height: 20px; border-radius: 50%; background: #dadce0; color: #fff; font-size: 11px; }
  @keyframes step { to { background: #e8f0fe; color: #174ea6; } }
  .steps li b { animation: stepb .4s var(--t) both; }
  @keyframes stepb { to { background: #1a73e8; } }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; background: #fff; }
  th, td { border: 1px solid #e2e3e3; padding: 11px 10px; vertical-align: top; text-align: left; }
  thead th { background: #f8f9fa; color: #444; font-weight: 600; font-size: 12px; }
  thead tr.letters th { padding: 2px; color: #80868b; font-weight: 400; text-align: center; font-size: 11px; }
  .num { width: 34px; color: #80868b; background: #f8f9fa; text-align: center; font-size: 11px; }
  .stars { color: #f9ab00; letter-spacing: -1px; white-space: nowrap; }
  .stars .off { color: #dadce0; }
  .text, .draft { font-size: 14.5px; line-height: 1.6; }
  .row { opacity: 0; animation: rowIn .5s var(--r) both; }
  @keyframes rowIn { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
  .row.focus { animation: rowIn .5s var(--r) both, hl 1.2s var(--hl) both; }
  @keyframes hl { 0% { background: #fff; } 30% { background: #e8f0fe; } 100% { background: #f6f9fe; } }
  .row.blocked { animation: rowIn .5s var(--r) both, bl 1s var(--bl) both; }
  @keyframes bl { 0% { background: #fff; } 40% { background: #fce8e6; } 100% { background: #fdf3f2; } }
  .fade { opacity: 0; animation: fadeIn .5s both; }
  td.fade { animation-name: fadeIn; }
  .draft .fade { display: block; }
  @keyframes fadeIn { to { opacity: 1; } }
  .draft { position: relative; }
  .typing { position: absolute; left: 10px; top: 11px; color: #1a73e8; opacity: 0; animation: fadeIn .3s var(--a) both, fadeOut .2s var(--d) forwards; }
  .risk { display: inline-block; padding: 1px 8px; border-radius: 10px; font-size: 11.5px; font-weight: 600; }
  .risk-low { background: #e6f4ea; color: #137333; }
  .risk-medium { background: #fef7e0; color: #b06000; }
  .risk-high { background: #feefe3; color: #c5221f; }
  .risk-critical { background: #fce8e6; color: #a50e0e; }
  .auto { font-weight: 600; }
  .auto.yes { color: #137333; } .auto.no { color: #80868b; }
  .status { position: relative; }
  .st { display: inline-block; padding: 2px 8px; border-radius: 4px; font-size: 12px; white-space: nowrap; }
  .st-wait { background: #f1f3f4; color: #3c4043; }
  .st-ok { background: #e8f0fe; color: #174ea6; }
  .st-done { background: #e6f4ea; color: #137333; font-weight: 600; }
  .st-human { background: #fce8e6; color: #a50e0e; }
  .st-block { display: block; margin-top: 4px; width: fit-content; background: #a50e0e; color: #fff; opacity: 0; animation: fadeIn .4s both; }
  .swap-in { position: absolute; left: 10px; top: 11px; opacity: 0; animation: fadeIn .35s var(--t) forwards; }
  .swap-out { animation: fadeOut .2s var(--t2, var(--t)) forwards; }
  .swap-in.swap-out { animation: fadeIn .35s var(--t) forwards, fadeOut .2s var(--t2) forwards; }
  .replied .swap-in { position: static; display: block; color: #137333; font-size: 12px; }
  @keyframes fadeOut { to { opacity: 0; } }
  .hidden-text { color: #a50e0e; font-style: italic; }
  footer { padding: 10px 16px; color: #5f6368; font-size: 11.5px; }
</style>
</head>
<body>
  <header class="top"><div class="logo"></div><div><h1>${esc(sheetName)}</h1><small>reviews 分頁</small></div><span class="mock">驗收樣本 · 實際 AI 輸出</span></header>
  <div class="bar"><i>fx</i> 客服只在這張表上作業：檢查草稿、必要時改寫，再把 status 改成「核准送出」</div>
  <ol class="steps">${stepHtml}</ol>
  <table>
    <colgroup><col style="width:34px"><col style="width:78px"><col style="width:19%"><col style="width:92px"><col style="width:82px"><col style="width:58px"><col><col style="width:132px"><col style="width:84px"></colgroup>
    <thead>
      <tr class="letters"><th></th><th>A</th><th>B</th><th>C</th><th>D</th><th>E</th><th>F</th><th>G</th><th>H</th></tr>
      <tr><th class="num">1</th><th>rating</th><th>review_text</th><th>category</th><th>risk_level</th><th>可自動</th><th>ai_reply_draft</th><th>status</th><th>replied_at</th></tr>
    </thead>
    <tbody>
${body}
    </tbody>
  </table>
  <footer>${esc(footnote)}</footer>
</body>
</html>
`
}
