import { Activity, ArrowRight, ArrowUpRight, TrendingUp } from 'lucide-react'
import type { Watch } from '../dashboard'
import { range, rate } from '../format'

export function WatchCard({ watch, activeService, onSelect }: {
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
