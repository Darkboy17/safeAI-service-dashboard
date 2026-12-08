import { useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import type { Daily } from '../dashboard'
import { day, rate } from '../format'

// Round the chart ceiling up to a readable scale step.
function chartScale(peak: number) {
  if (!peak) return 0.01
  const magnitude = 10 ** Math.floor(Math.log10(peak))
  return ([1, 2, 2.5, 5, 10].find(step => step * magnitude >= peak) ?? 10) * magnitude
}

export function ErrorChart({ daily }: { daily: Daily[] }) {
  const peakIndex = daily.reduce((peak, entry, index) =>
    (entry.totals?.error_rate ?? -1) > (daily[peak]?.totals?.error_rate ?? -1) ? index : peak, -1)
  const top = chartScale(daily[peakIndex]?.totals?.error_rate ?? 0)
  const [selection, setSelection] = useState(Math.max(0, peakIndex))
  const active = daily[selection]
  const bars = useRef<(HTMLButtonElement | null)[]>([])
  const tickIndexes = [...new Set(Array.from({ length: Math.min(5, daily.length) }, (_, index) =>
    Math.round(index * (daily.length - 1) / Math.max(1, Math.min(5, daily.length) - 1))))]

  // The selected bar is the chart's only tab stop. Arrow keys move between bars.
  function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const offsets: Record<string, number> = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: daily.length - 1 }
    if (!Object.hasOwn(offsets, event.key)) return
    event.preventDefault()
    bars.current[Math.max(0, Math.min(daily.length - 1, offsets[event.key]))]?.focus()
  }

  return (
    <section className="panel chart" aria-labelledby="chart-heading">
      <div className="section-heading flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div>
          <h2 id="chart-heading">Daily error rate</h2>
          <p>Failed requests as a share of traffic</p>
        </div>
        {active && <div className="chart-reading" aria-live="polite">
          <span>{day(active.date)}</span>
          <strong>{active.totals ? rate(active.totals.error_rate) : 'No data'}</strong>
        </div>}
      </div>
      <div className="chart-grid">
        <div className="chart-axis" aria-hidden="true">
          {[1, 0.75, 0.5, 0.25, 0].map(fraction => <span key={fraction}>{rate(top * fraction)}</span>)}
        </div>
        <div className="plot">
          <div className="gridlines" aria-hidden="true"><i /><i /><i /><i /><i /></div>
          <div className="bars" role="group" aria-label="Daily rates. Use arrow keys to move between dates.">
            {daily.map((entry, index) => {
              const value = entry.totals?.error_rate ?? null
              const label = day(entry.date) + ', ' + (entry.totals === null ? 'no data' : value === null ? 'rate unavailable' : rate(value))
              return (
                <button key={entry.date} type="button" className={'chart-bar' + (index === selection ? ' is-active' : '')}
                  ref={node => { bars.current[index] = node }} aria-label={label} title={label}
                  tabIndex={index === selection ? 0 : -1}
                  onFocus={() => setSelection(index)} onClick={() => setSelection(index)}
                  onKeyDown={event => move(event, index)}>
                  <span className={value === null ? 'no-data' : index === peakIndex ? 'peak' : ''}
                    style={value === null ? undefined : { height: Math.max(2, value / top * 100) + '%' }} />
                </button>
              )
            })}
          </div>
        </div>
        <div className="chart-dates" aria-hidden="true">
          {tickIndexes.map(index => (
            <span key={index} style={{ left: ((index + 0.5) / daily.length * 100) + '%' }}
              className={index === 0 ? 'first-date' : index === daily.length - 1 ? 'last-date' : ''}>
              {day(daily[index].date)}
            </span>
          ))}
        </div>
      </div>
      <div className="chart-legend flex flex-wrap items-center gap-x-4 gap-y-1">
        {peakIndex >= 0 && <><span><i /> Daily rate</span>
          <span><i className="legend-peak" /> Peak day</span></>}
        {daily.some(entry => entry.totals?.error_rate == null) &&
          <span><i className="legend-gap" /> Unavailable</span>}
      </div>
    </section>
  )
}
