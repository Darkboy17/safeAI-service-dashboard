import { Activity, ChartNoAxesColumnIncreasing, Coins } from 'lucide-react'
import type { Totals } from '../dashboard'
import { currency, number, rate } from '../format'

export function Metrics({ totals, serviceCount }: { totals: Totals; serviceCount: number }) {
  return (
    <section className="metrics grid gap-4 sm:grid-cols-3" aria-label="Usage metrics">
      <Metric label="Total requests" value={number.format(totals.requests)}
        detail={serviceCount + (serviceCount === 1 ? ' service reporting' : ' services reporting')}
        icon={ChartNoAxesColumnIncreasing} tone="traffic" />
      <Metric label="Error rate" value={rate(totals.error_rate)}
        detail={number.format(totals.errors) + ' failed requests'} icon={Activity} tone="errors" />
      <Metric label="Net cost" value={currency.format(totals.cost_usd)}
        detail="Recorded usage · USD" icon={Coins} tone="cost" />
    </section>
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
