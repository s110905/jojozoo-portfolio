import { useMemo, useState } from 'react'
// 由 scripts/export-public-stats.py 手動匯出，只含日期、數字與核可的類別名，不含任何紀錄內容。
import stats from '../public/public-stats.json'

type Stats = {
  daily: Record<string, number>
  totals: { active_days: number; records: number; commits: number; categories: number; first_date: string; last_date: string }
  categories: Record<string, number>
}

const data = stats as Stats
const DAY = 86_400_000
const weekdayLabels = ['一', '', '三', '', '五', '', '日']
// 單一色相由淺到深：0 筆是底色，往上四級。門檻依實際分布（多數日子 1–15 筆、高峰 30–40 筆）切。
const levelOf = (n: number) => (n === 0 ? 0 : n <= 3 ? 1 : n <= 9 ? 2 : n <= 19 ? 3 : 4)
const formatDate = (iso: string) => iso.replaceAll('-', '/')
const utc = (iso: string) => Date.parse(`${iso}T00:00:00Z`)
const isoOf = (t: number) => new Date(t).toISOString().slice(0, 10)

/** 依週排成欄、週一到週日排成列，前後補空格讓第一欄從週一開始。 */
function buildWeeks() {
  const start = utc(data.totals.first_date)
  const end = utc(data.totals.last_date)
  const offset = (new Date(start).getUTCDay() + 6) % 7
  const weeks: ({ date: string; count: number } | null)[][] = []
  for (let t = start - offset * DAY; t <= end; t += 7 * DAY) {
    weeks.push(Array.from({ length: 7 }, (_, i) => {
      const day = t + i * DAY
      if (day < start || day > end) return null
      const date = isoOf(day)
      return { date, count: data.daily[date] ?? 0 }
    }))
  }
  return weeks
}

/** 每欄的月份標籤：只在該月第一個出現的週標出。兩個標籤不到 3 欄時拿掉前一個
 *（通常是只露出一兩週的起始月），避免窄螢幕上文字疊在一起。 */
function monthLabels(weeks: ReturnType<typeof buildWeeks>) {
  const labels: string[] = []
  let last = ''
  let lastIndex = -99
  weeks.forEach((week, i) => {
    labels.push('')
    const first = week.find(Boolean)
    const month = first ? first.date.slice(5, 7) : ''
    if (!month || month === last) return
    last = month
    if (i - lastIndex < 3) labels[lastIndex] = ''
    labels[i] = `${Number(month)} 月`
    lastIndex = i
  })
  return labels
}

export default function OutputStats() {
  const weeks = useMemo(buildWeeks, [])
  const months = useMemo(() => monthLabels(weeks), [weeks])
  const [active, setActive] = useState<{ date: string; count: number } | null>(null)
  const { totals } = data
  const categories = Object.entries(data.categories)
  const maxCategory = Math.max(...categories.map(([, n]) => n))
  const tiles = [
    { value: totals.active_days, label: '有產出的天數' },
    { value: totals.records, label: '份工作整理紀錄' },
    { value: totals.commits, label: '筆程式提交' },
    { value: totals.categories, label: '個工作類別' },
  ]

  return (
    <section className="output-stats" id="output" aria-labelledby="output-title">
      <div className="page-width">
        <div className="output-head">
          <h2 id="output-title">產出節奏</h2>
          <p>
            {formatDate(totals.first_date)}–{formatDate(totals.last_date)} 每天留下的工作整理紀錄與程式提交，只計數量，不含內容。
            統計由我手動匯出後更新，資料截至 {formatDate(totals.last_date)}。
          </p>
        </div>

        <dl className="output-tiles">
          {tiles.map(tile => (
            <div key={tile.label}><dt>{tile.label}</dt><dd>{tile.value.toLocaleString('zh-TW')}</dd></div>
          ))}
        </dl>

        <div className="output-grid">
          <figure className="output-heatmap">
            <figcaption>每日產出數（紀錄＋提交）</figcaption>
            <div className="heatmap-frame" style={{ ['--weeks' as string]: weeks.length }}>
              <div className="heatmap-months" aria-hidden="true">
                {months.map((label, i) => <span key={i}>{label}</span>)}
              </div>
              <div className="heatmap-days" aria-hidden="true">
                {weekdayLabels.map((label, i) => <span key={i}>{label}</span>)}
              </div>
              <div className="heatmap-cells" role="list" onMouseLeave={() => setActive(null)}>
                {weeks.flatMap((week, w) => week.map((cell, d) => cell ? (
                  <span
                    key={cell.date}
                    role="listitem"
                    tabIndex={0}
                    className={`heat-${levelOf(cell.count)}${active?.date === cell.date ? ' is-active' : ''}`}
                    style={{ gridColumn: w + 1, gridRow: d + 1 }}
                    aria-label={`${formatDate(cell.date)}：${cell.count} 筆`}
                    title={`${formatDate(cell.date)}：${cell.count} 筆`}
                    onMouseEnter={() => setActive(cell)}
                    onFocus={() => setActive(cell)}
                    onBlur={() => setActive(null)}
                  />
                ) : <i key={`${w}-${d}`} style={{ gridColumn: w + 1, gridRow: d + 1 }} aria-hidden="true" />))}
              </div>
            </div>
            <div className="heatmap-foot">
              <span className="heatmap-readout" aria-live="polite">
                {active ? `${formatDate(active.date)}：${active.count} 筆` : '滑過或點選格子看當天數量'}
              </span>
              <span className="heatmap-legend" aria-hidden="true">
                少{[0, 1, 2, 3, 4].map(level => <i key={level} className={`heat-${level}`} />)}多
              </span>
            </div>
            <ul className="heatmap-notes">
              <li>2026 年 10 月 3 日起才開始留工作整理紀錄，之前只計程式提交。前期格子較淡，不代表做得比較少。</li>
              <li>4 月 29 日是多個既有專案第一次建立版本控制的日子，當天的提交包含先前累積的成果。</li>
            </ul>
          </figure>

          <figure className="output-categories">
            <figcaption>依工作類別</figcaption>
            <ul>
              {categories.map(([name, count]) => (
                <li key={name}>
                  <span className="category-name">{name}</span>
                  <span className="category-bar" aria-hidden="true"><i style={{ width: `${(count / maxCategory) * 100}%` }} /></span>
                  <span className="category-count">{count}</span>
                </li>
              ))}
            </ul>
          </figure>
        </div>
      </div>
    </section>
  )
}
