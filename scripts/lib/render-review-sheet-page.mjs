// 把 Google 評論回覆系統的實際 AI 輸出做成一段可錄影的「審核表」畫面。
//
// 用途是 13-customer-service-automation：它的操作台是 Google Sheet「九九峰 Google 評論客服中控表」，
// 裡面是正式評論與評論者姓名，不能直接開來錄。版面照實際表格（2026-12 截圖對照）重現：
// A–N 欄的順序與欄名、淡藍標題列、兩個中文對照欄的淡綠底、risk_level／status 的下拉晶片顏色。
// 內容用專案自己留下的 AI 輸出原文（99cutezoo-cs/samples/review-ai-results.json，
// 2026 年 9 月驗收樣本）。
//
// 去敏：評論者姓名一律顯示「不公開」，review_id 只留前綴；重大風險評論的內容與草稿不顯示。
// 狀態從產生中、待審核、核准送出到已回覆是流程示意，這批樣本沒有公開發布，頁尾寫明。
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

const RISK = { Low: ['低風險', 'g'], Medium: ['中風險', 'y'], High: ['高風險', 'r'], Critical: ['重大風險', 'rr'] }
const STATUS = { 產生中: 'n', 待審核: 'y', 核准送出: 'b', 已回覆: 'g', 未通過檢查: 'r', 人工優先: 'r' }

const chip = (label, tone, style = '') => `<span class="chip c-${tone}"${style ? ` style="${style}"` : ''}>${esc(label)}<i>▾</i></span>`

/**
 * rows: { time, rating, text, risk, draft, finalReply?, approve?: 'publish'|'blocked' }
 * 時間軸（秒）：逐列進表（產生中）→ 草稿與風險浮現（待審核）→ 改寫 final_reply →
 * 核准送出 → 已回覆／未通過檢查。
 */
export function renderReviewSheetPage({ title, sheetName, rows, repliedAt, footnote }) {
  const rowAt = (i) => 0.6 + i * 0.45
  const draftAt = (i) => 2.4 + i * 0.5
  const typeAt = 5.8
  const approveAt = 8.6
  const doneAt = 10.6

  const letters = 'ABCDEFGHIJKLMN'.split('')
  const heads = ['review_time', 'reviewer_name', 'rating', 'review_text', 'review_text_zh', 'risk_level', 'ai_reply_draft', 'final_reply', 'reply_zh', 'status', 'human_note', 'replied_at', 'review_id', 'review_url']

  const body = rows.map((r, i) => {
    const hidden = r.risk === 'Critical' || r.risk === 'High'
    const [riskLabel, riskTone] = RISK[r.risk]
    const text = hidden ? '<span class="hid">內容涉及高風險情境，不公開</span>' : esc(r.text)
    const draft = hidden ? '<span class="hid">草稿不公開</span>' : esc(r.draft)
    const fade = (t, html) => `<span class="in" style="--t:${t}s">${html}</span>`
    const swap = (from, to, html) => `<span class="sw" style="--t:${from}s;--t2:${to ?? 99}s">${html}</span>`

    let status = swap(rowAt(i), draftAt(i), chip('產生中', STATUS.產生中))
    let note = ''
    let replied = ''
    if (!r.approve) status += swap(draftAt(i), null, chip('待審核', STATUS.待審核))
    else {
      status += swap(draftAt(i), approveAt, chip('待審核', STATUS.待審核))
      status += swap(approveAt, doneAt, chip('核准送出', STATUS.核准送出))
      if (r.approve === 'publish') {
        status += swap(doneAt, null, chip('已回覆', STATUS.已回覆))
        replied = fade(doneAt, esc(repliedAt))
      } else {
        status += swap(doneAt, null, chip('未通過檢查', STATUS.未通過檢查))
        note = fade(doneAt, '<span class="err">重大風險，不自動發布</span>')
      }
    }
    const finalReply = r.finalReply ? `<span class="typed" style="--t:${typeAt}s">${esc(r.finalReply)}</span>` : ''
    const flash = r.approve ? ` flash-${r.approve}` : ''

    return `<tr class="row${flash}" style="--r:${rowAt(i)}s;--a:${approveAt}s;--d:${doneAt}s">
  <td class="rn">${i + 2}</td>
  <td class="bot">${esc(r.time)}</td>
  <td class="bot"><span class="hid">不公開</span></td>
  <td class="num">${r.rating}</td>
  <td>${text}</td>
  <td class="zh">${text}</td>
  <td class="bot">${fade(draftAt(i), chip(riskLabel, riskTone))}</td>
  <td>${fade(draftAt(i), draft)}</td>
  <td class="narrow">${finalReply}</td>
  <td class="zh">${fade(draftAt(i), r.finalReply ? `<span class="sw" style="--t:${draftAt(i)}s;--t2:${typeAt + 2.2}s">${draft}</span><span class="in" style="--t:${typeAt + 2.2}s">${esc(r.finalReply)}</span>` : draft)}</td>
  <td class="bot st">${status}</td>
  <td class="narrow">${note}</td>
  <td class="bot">${replied}</td>
  <td class="id">AbFvO…</td>
  <td class="bot"><span class="link">開啟評論</span></td>
</tr>`
  }).join('\n')

  const menu = ['檔案', '編輯', '查看', '插入', '格式', '資料', '工具', '擴充功能', '說明', '客服審核'].map((m) => `<span>${m}</span>`).join('')

  return `<!doctype html>
<html lang="zh-Hant">
<head>
<meta charset="utf-8" />
<title>${esc(title)}</title>
<style>
  * { box-sizing: border-box; }
  html { zoom: .889; }
  body { margin: 0; width: 1440px; height: 810px; overflow: hidden; background: #f9fbfd; color: #1f1f1f; font: 12px/1.45 Arial, "Microsoft JhengHei", sans-serif; }
  .top { display: flex; align-items: center; gap: 12px; height: 62px; padding: 6px 16px 0; }
  .logo { width: 28px; height: 36px; border-radius: 4px; background: #188038; position: relative; }
  .logo::after { content: ''; position: absolute; inset: 12px 6px 7px; border: 2px solid #fff; }
  .top h1 { margin: 0; font: 400 18px/1.3 Arial, "Microsoft JhengHei", sans-serif; }
  .menu { display: flex; gap: 14px; margin-top: 2px; font-size: 13px; color: #444746; }
  .share { margin-left: auto; padding: 8px 18px; border-radius: 18px; background: #c2e7ff; font-size: 14px; }
  .tools { height: 40px; margin: 4px 10px 6px; border-radius: 20px; background: #edf2fa; display: flex; align-items: center; gap: 18px; padding: 0 18px; color: #444746; font-size: 13px; }
  .fx { display: flex; align-items: center; gap: 12px; height: 26px; padding: 0 12px; border-top: 1px solid #e1e3e1; color: #444746; }
  .fx b { width: 70px; font-weight: 400; } .fx i { font-family: serif; color: #80868b; }
  table { border-collapse: collapse; table-layout: fixed; width: 1440px; background: #fff; }
  th, td { border: 1px solid #e1e3e1; padding: 3px 4px; vertical-align: top; overflow: hidden; }
  thead .lt th { height: 20px; padding: 0; background: #f8f9fa; color: #444746; font-weight: 400; text-align: center; font-size: 11px; }
  thead .hd th { background: #c9daf8; text-align: left; font-weight: 700; white-space: nowrap; }
  .rn { background: #f8f9fa; color: #444746; text-align: center; vertical-align: middle; font-size: 11px; }
  td { height: 74px; }
  td.bot { vertical-align: bottom; white-space: nowrap; }
  td.num { text-align: right; }
  td.zh { background: #eef6ee; }
  td.id { color: #444746; font-size: 11px; }
  .hid { color: #80868b; font-style: italic; }
  .link { color: #1155cc; text-decoration: underline; }
  .err { color: #c5221f; }
  .chip { display: inline-flex; align-items: center; gap: 6px; padding: 1px 6px 1px 9px; border-radius: 10px; font-size: 11.5px; white-space: nowrap; }
  .chip i { font-style: normal; font-size: 9px; opacity: .7; }
  .c-g { background: #d4edbc; color: #11734b; } .c-y { background: #ffe5a0; color: #473821; }
  .c-r { background: #ffcfc9; color: #b10202; } .c-rr { background: #b10202; color: #fff; }
  .c-b { background: #bfe1f6; color: #0a53a8; } .c-n { background: #e6e6e6; color: #3d3d3d; }
  .row { opacity: 0; animation: rowIn .45s var(--r) forwards; }
  @keyframes rowIn { from { opacity: 0; } to { opacity: 1; } }
  .flash-publish { animation: rowIn .45s var(--r) forwards, hlB 1.4s var(--a) both, hlG 1.4s var(--d) both; }
  .flash-blocked { animation: rowIn .45s var(--r) forwards, hlB 1.4s var(--a) both, hlR 1.4s var(--d) both; }
  @keyframes hlB { 0%, 100% { background: transparent; } 30% { background: #e8f0fe; } }
  @keyframes hlG { 0%, 100% { background: transparent; } 30% { background: #e6f4ea; } }
  @keyframes hlR { 0% { background: transparent; } 30% { background: #fce8e6; } 100% { background: #fdf1f0; } }
  .in { opacity: 0; animation: show .35s var(--t) forwards; }
  .st { position: relative; }
  .st .sw { position: absolute; left: 4px; bottom: 3px; }
  .sw { opacity: 0; animation: show .3s var(--t) forwards, hide .15s var(--t2) forwards; }
  td.zh > .in > .sw { position: static; }
  td.zh > .in { display: grid; } td.zh > .in > span { grid-area: 1 / 1; }
  @keyframes show { to { opacity: 1; } }
  @keyframes hide { to { opacity: 0; } }
  .typed { display: block; clip-path: inset(0 100% 0 0); animation: type 2s steps(24) var(--t) forwards; }
  @keyframes type { to { clip-path: inset(0 0 0 0); } }
  .tabs { position: absolute; left: 0; right: 0; top: 742px; height: 40px; display: flex; align-items: center; gap: 22px; padding: 0 18px; background: #f9fbfd; border-top: 1px solid #e1e3e1; color: #444746; font-size: 13px; }
  .tabs .on { padding: 6px 14px; border-radius: 16px; background: #e1e9f7; color: #0b57d0; font-weight: 700; }
  .note { position: absolute; left: 0; right: 0; top: 782px; height: 28px; padding: 6px 18px; background: #1f1f1f; color: #e8eaed; font-size: 12px; }
</style>
</head>
<body>
  <header class="top"><div class="logo"></div><div><h1>${esc(sheetName)}</h1><div class="menu">${menu}</div></div><span class="share">共用</span></header>
  <div class="tools"><span>選單</span><span>↶ ↷</span><span>100%</span><span>NT$ %</span><span>預設</span><span>10</span><span><b>B</b> <i>I</i></span></div>
  <div class="fx"><b>A1</b><i>fx</i><span>review_time</span></div>
  <table>
    <colgroup><col style="width:28px"><col style="width:84px"><col style="width:70px"><col style="width:40px"><col style="width:150px"><col style="width:150px"><col style="width:76px"><col style="width:184px"><col style="width:90px"><col style="width:184px"><col style="width:92px"><col style="width:84px"><col style="width:96px"><col style="width:56px"><col style="width:56px"></colgroup>
    <thead>
      <tr class="lt"><th></th>${letters.map((l) => `<th>${l}</th>`).join('')}</tr>
      <tr class="hd"><th class="rn">1</th>${heads.map((h) => `<th>${h}</th>`).join('')}</tr>
    </thead>
    <tbody>
${body}
    </tbody>
  </table>
  <div class="tabs"><span>＋</span><span>☰</span><span class="on">reviews ▾</span><span>每月統計 ▾</span></div>
  <div class="note">${esc(footnote)}</div>
</body>
</html>
`
}
