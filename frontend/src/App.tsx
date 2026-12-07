import {
  Activity, ArrowRight, ArrowUpRight, CalendarDays, ChartNoAxesColumnIncreasing,
  ChevronDown, Coins, Database, Layers3, RotateCcw, SlidersHorizontal, TrendingUp,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import { compact, currency, day, fetchDashboard, number, range, rate } from './dashboard'
import type { Daily, Dashboard, Filters, Quality, SourceRow, Watch } from './dashboard'

const initialFilters: Filters = { service: '', start: '', end: '' }

export function App() {
  const [dashboard, setDashboard] = useState<Dashboard | null>(null)
  const [filters, setFilters] = useState(initialFilters)
  const [draft, setDraft] = useState<{ start: string; end: string } | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')
  const serviceSelect = useRef<HTMLSelectElement>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetchDashboard(filters, controller.signal).then(result => {
      setDashboard(result)
      setStatus('ready')
    }).catch((reason: unknown) => {
      if (controller.signal.aborted) return
      setError(reason instanceof Error ? reason.message : 'Could not load usage.')
      setStatus('error')
    })
    return () => controller.abort()
  }, [filters, attempt])

  function chooseService(service: string) {
    if (service === filters.service) return
    setStatus('loading')
    setFilters({ ...filters, service })
  }

  function applyDates(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!draft) return
    setStatus('loading')
    setFilters({ ...filters, ...draft })
    setDraft(null)
  }

  function reset() {
    setStatus('loading')
    setFilters({ ...initialFilters })
    setDraft(null)
  }

  const dates = draft ?? {
    start: filters.start || dashboard?.options.start || '',
    end: filters.end || dashboard?.options.end || '',
  }
  const dateChanged = dashboard &&
    (dates.start !== dashboard.selection.start || dates.end !== dashboard.selection.end)
  const isFiltered = dashboard && (filters.service ||
    dashboard.selection.start !== dashboard.options.start ||
    dashboard.selection.end !== dashboard.options.end || dateChanged)
  const showDashboard = dashboard && status !== 'error'

  return (
    <>
      <header className="topbar">
        <div className="shell flex items-center justify-between gap-4">
          <div className="brand flex items-center gap-2.5">
            <span className="brand-mark"><Activity size={22} strokeWidth={2.5} aria-hidden="true" /></span>
            <span>Service pulse</span>
          </div>
          {dashboard && (
            <span className="snapshot inline-flex items-center gap-2">
              <span className="snapshot-dot" /> October 2026 snapshot
            </span>
          )}
        </div>
      </header>

      <main className="shell dashboard">
        <div className="page-heading flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div>
            <h1>Usage overview</h1>
            <p>Monitor traffic, reliability, and cost across your services.</p>
          </div>
          {dashboard && (
            <span className="date-range inline-flex items-center gap-2">
              <CalendarDays size={16} aria-hidden="true" />
              {range(dashboard.selection.start, dashboard.selection.end, true)}
            </span>
          )}
        </div>

        {dashboard && (
          <form className="filters panel" onSubmit={applyDates} aria-label="Dashboard filters">
            <div className="filter-label"><SlidersHorizontal size={18} aria-hidden="true" /> Filters</div>
            <div className="filter-field service-field">
              <label htmlFor="service-filter">Service</label>
              <span className="select-wrap">
                <select id="service-filter" ref={serviceSelect} value={filters.service} onChange={event => chooseService(event.target.value)}>
                  <option value="">All services</option>
                  {dashboard.options.services.map(service => <option key={service}>{service}</option>)}
                </select>
                <ChevronDown size={16} aria-hidden="true" />
              </span>
            </div>
            <div className="filter-field">
              <label htmlFor="start-date">Start date</label>
              <input id="start-date" type="date" value={dates.start} required min={dashboard.options.start}
                max={dates.end || dashboard.options.end}
                onChange={event => setDraft({ ...dates, start: event.target.value })} />
            </div>
            <div className="filter-field">
              <label htmlFor="end-date">End date</label>
              <input id="end-date" type="date" value={dates.end} required min={dates.start || dashboard.options.start}
                max={dashboard.options.end}
                onChange={event => setDraft({ ...dates, end: event.target.value })} />
            </div>
            <button className="apply-button" type="submit" disabled={!dateChanged || status === 'loading'}>Apply dates</button>
            <button className="reset-button" type="button" onClick={reset} disabled={!isFiltered}>
              <RotateCcw size={15} aria-hidden="true" /> Reset
            </button>
          </form>
        )}

        <div role="status" className="sr-only">
          {status === 'loading' ? 'Loading service usage.' : status === 'ready' ? 'Service usage loaded.' : ''}
        </div>
        {status === 'loading' && !dashboard && <div className="panel message">Loading service usage…</div>}
        {status === 'error' && (
          <div className="panel message" role="alert">
            <strong>Couldn’t load service usage</strong>
            <p>{error}</p>
            <button type="button" className="apply-button" onClick={() => {
              setStatus('loading')
              setAttempt(attempt + 1)
            }}>Try again</button>
          </div>
        )}

        {showDashboard && (
          <div className="dashboard-body" aria-busy={status === 'loading'}>
            {dashboard.totals.records === 0 && (
              <div className="panel message">
                <strong>No usage recorded for this selection</strong>
                <p>Try a wider date range or choose another service.</p>
              </div>
            )}
            <section className="metrics grid gap-4 sm:grid-cols-3" aria-label="Usage metrics">
              <Metric label="Total requests" value={number.format(dashboard.totals.requests)}
                detail={dashboard.services.length + (dashboard.services.length === 1 ? ' service reporting' : ' services reporting')}
                icon={ChartNoAxesColumnIncreasing} tone="traffic" />
              <Metric label="Error rate" value={rate(dashboard.totals.error_rate)}
                detail={number.format(dashboard.totals.errors) + ' failed requests'} icon={Activity} tone="errors" />
              <Metric label="Net cost" value={currency.format(dashboard.totals.cost_usd)}
                detail="Recorded usage · USD" icon={Coins} tone="cost" />
            </section>

            <WatchCard watch={dashboard.watch} activeService={dashboard.selection.service} onSelect={service => {
              chooseService(service)
              serviceSelect.current?.focus()
            }} />

            <div className="detail-grid">
              <ErrorChart key={JSON.stringify(dashboard.selection)} daily={dashboard.daily} />
              <Services data={dashboard} onSelect={service => {
                chooseService(service)
                serviceSelect.current?.focus()
              }} />
            </div>

            <DataQuality quality={dashboard.quality} />
          </div>
        )}
      </main>
    </>
  )
}

function Metric({ label, value, detail, icon: Icon, tone }: {
  label: string; value: string; detail: string; icon: typeof Activity; tone: string
}) {
  return (
    <article className="panel metric">
      <div className="flex items-center gap-2.5">
        <span className={'metric-icon ' + tone}><Icon size={19} aria-hidden="true" /></span>
        <h2>{label}</h2>
      </div>
      <div className="metric-number">{value}</div>
      <p>{detail}</p>
    </article>
  )
}

function WatchCard({ watch, activeService, onSelect }: {
  watch: Watch; activeService: string | null; onSelect: (service: string) => void
}) {
  if (watch.status !== 'flagged') {
    const insufficient = watch.status === 'insufficient'
    return (
      <section className="watch watch-quiet" aria-label="Reliability watch">
        <span className="watch-icon"><Activity size={22} aria-hidden="true" /></span>
        <div>
          <h2>{insufficient ? 'More data needed for a weekly comparison' : 'No sharp increase in error rate'}</h2>
          <p>{insufficient
            ? 'The comparison needs a service with traffic and two complete seven-day windows.'
            : 'No comparable service rose by 0.50 percentage points or more across the last two weeks.'}</p>
        </div>
      </section>
    )
  }

  return (
    <section className="watch" aria-label="Reliability watch">
      <span className="watch-icon"><TrendingUp size={24} aria-hidden="true" /></span>
      <div className="watch-copy">
        <h2><span>{watch.service}</span> error rate is rising</h2>
        <p>
          <strong>{rate(watch.previous.rate)}</strong> ({range(watch.previous.start, watch.previous.end)})
          {' → '}
          <strong>{rate(watch.current.rate)}</strong> ({range(watch.current.start, watch.current.end)})
        </p>
      </div>
      <span className="watch-change"><ArrowUpRight size={16} aria-hidden="true" /> +{(watch.increase * 100).toFixed(2)} pp</span>
      {activeService !== watch.service && (
        <button type="button" className="watch-action" onClick={() => onSelect(watch.service)}>
          View service <ArrowRight size={16} aria-hidden="true" />
        </button>
      )}
    </section>
  )
}

function chartScale(peak: number) {
  if (!peak) return 0.01
  const magnitude = 10 ** Math.floor(Math.log10(peak))
  return ([1, 2, 2.5, 5, 10].find(step => step * magnitude >= peak) ?? 10) * magnitude
}

function ErrorChart({ daily }: { daily: Daily[] }) {
  const peakIndex = daily.reduce((peak, entry, index) =>
    (entry.totals?.error_rate ?? -1) > (daily[peak]?.totals?.error_rate ?? -1) ? index : peak, -1)
  const top = chartScale(daily[peakIndex]?.totals?.error_rate ?? 0)
  const [selection, setSelection] = useState(Math.max(0, peakIndex))
  const active = daily[selection]
  const bars = useRef<(HTMLButtonElement | null)[]>([])
  const tickIndexes = [...new Set(Array.from({ length: Math.min(5, daily.length) }, (_, index) =>
    Math.round(index * (daily.length - 1) / Math.max(1, Math.min(5, daily.length) - 1))))]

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

function Services({ data, onSelect }: { data: Dashboard; onSelect: (service: string) => void }) {
  return (
    <section className="panel service-card" aria-labelledby="service-heading">
      <div className="section-heading flex items-start justify-between gap-3">
        <div>
          <h2 id="service-heading">Service breakdown</h2>
          <p>Ordered by failed requests</p>
        </div>
        <span className="section-icon"><Layers3 size={19} aria-hidden="true" /></span>
      </div>
      {data.services.length === 0 ? <p className="table-empty">No services reported usage.</p> : (
        <table>
          <thead>
            <tr><th scope="col">Service</th><th scope="col">Requests</th><th scope="col">Errors</th><th scope="col">Rate</th></tr>
          </thead>
          <tbody>
            {data.services.map(service => (
              <tr key={service.service}>
                <th scope="row">
                  {data.selection.service ? service.service :
                    <button type="button" className="service-link" onClick={() => onSelect(service.service)}>
                      {service.service}
                    </button>}
                </th>
                <td title={number.format(service.requests)}>{compact.format(service.requests)}</td>
                <td>{number.format(service.errors)}</td>
                <td><span className={data.watch.status === 'flagged' && data.watch.service === service.service ? 'rate-highlight' : ''}>
                  {rate(service.error_rate)}
                </span></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  )
}

function rowDescription(row: SourceRow) {
  return day(row.date) + ' · ' + row.service + ' · ' + row.region +
    ' · ' + number.format(row.requests) + ' requests · ' + number.format(row.errors) +
    ' errors · p95 ' + (row.p95_ms === null ? 'unavailable' : row.p95_ms + ' ms') +
    ' · ' + currency.format(row.cost_usd)
}

function DataQuality({ quality }: { quality: Quality }) {
  return (
    <details className="panel quality">
      <summary>
        <span className="quality-icon"><Database size={19} aria-hidden="true" /></span>
        <span><strong>Data quality</strong><small>{quality.source_records} source rows · {quality.counted_measurements} measurements counted</small></span>
        <ChevronDown className="quality-chevron" size={18} aria-hidden="true" />
      </summary>
      <div className="quality-content">
        {quality.repeated.map(group => (
          <div key={group.counted_row}>
            <h3>Identical records counted once</h3>
            <p>Source rows {group.rows.map(row => row.row).join(' and ')} share one measurement. Row {group.counted_row} contributes to totals.</p>
            <p>{rowDescription(group.rows[0])}</p>
          </div>
        ))}
        {quality.conflicts.map(({ counted_row, excluded_row }) => (
          <div key={excluded_row.row}>
            <h3>Unresolved service label</h3>
            <p>The {day(excluded_row.date)} {excluded_row.service} row may be a mislabeled web-gateway record. It stays out of totals, leaving a gap for web-gateway.</p>
            <ul>
              <li>Counted row {counted_row.row} · {rowDescription(counted_row)}</li>
              <li>Unresolved row {excluded_row.row} · {rowDescription(excluded_row)}</li>
            </ul>
          </div>
        ))}
        <div>
          <h3>Missing latency readings</h3>
          <p>{quality.missing_latency.length} rows have no p95 latency. Their requests, errors, and costs still contribute to totals.</p>
          <ul>{quality.missing_latency.map(row => <li key={row.row}>{day(row.date)} · {row.service} · row {row.row}</li>)}</ul>
        </div>
        <div>
          <h3>Negative cost</h3>
          {quality.negative_costs.map(row => (
            <p key={row.row}>{day(row.date)} · {row.service} · {currency.format(row.cost_usd)}. The signed amount reduces net recorded cost.</p>
          ))}
        </div>
      </div>
    </details>
  )
}
