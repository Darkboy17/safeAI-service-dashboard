import { Activity, CalendarDays } from 'lucide-react'
import { useRef } from 'react'
import { DashboardFilters } from './components/DashboardFilters'
import { DataQuality } from './components/DataQuality'
import { ErrorChart } from './components/ErrorChart'
import { Metrics } from './components/Metrics'
import { ServiceBreakdown } from './components/ServiceBreakdown'
import { WatchCard } from './components/WatchCard'
import { range } from './format'
import { useDashboard } from './useDashboard'

export function App() {
  const {
    dashboard, filters, dates, status, error, canApplyDates, canReset,
    chooseService, setDraft, applyDates, reset, retry,
  } = useDashboard()
  const serviceSelect = useRef<HTMLSelectElement>(null)

  function selectServiceFromResults(service: string) {
    chooseService(service)
    serviceSelect.current?.focus()
  }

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
          <DashboardFilters
            options={dashboard.options}
            service={filters.service}
            serviceSelect={serviceSelect}
            dates={dates}
            canApplyDates={canApplyDates}
            canReset={canReset}
            onServiceChange={chooseService}
            onDateChange={setDraft}
            onApplyDates={applyDates}
            onReset={reset}
          />
        )}

        <div role="status" className="sr-only">
          {status === 'loading' ? 'Loading service usage.' : status === 'ready' ? 'Service usage loaded.' : ''}
        </div>
        {status === 'loading' && !dashboard && <div className="panel message">Loading service usage…</div>}
        {status === 'error' && (
          <div className="panel message" role="alert">
            <strong>Couldn’t load service usage</strong>
            <p>{error}</p>
            <button type="button" className="apply-button" onClick={retry}>Try again</button>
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
            <Metrics totals={dashboard.totals} serviceCount={dashboard.services.length} />

            <WatchCard watch={dashboard.watch} activeService={dashboard.selection.service} onSelect={selectServiceFromResults} />

            <div className="detail-grid">
              {/* Reset the focused bar when the applied filters change. */}
              <ErrorChart key={JSON.stringify(dashboard.selection)} daily={dashboard.daily} />
              <ServiceBreakdown data={dashboard} onSelect={selectServiceFromResults} />
            </div>

            <DataQuality quality={dashboard.quality} />
          </div>
        )}
      </main>
    </>
  )
}
