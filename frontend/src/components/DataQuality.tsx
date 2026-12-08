import { ChevronDown, Database } from 'lucide-react'
import type { Quality, SourceRow } from '../dashboard'
import { currency, day, number } from '../format'

function rowDescription(row: SourceRow) {
  return day(row.date) + ' · ' + row.service + ' · ' + row.region +
    ' · ' + number.format(row.requests) + ' requests · ' + number.format(row.errors) +
    ' errors · p95 ' + (row.p95_ms === null ? 'unavailable' : row.p95_ms + ' ms') +
    ' · ' + currency.format(row.cost_usd)
}

export function DataQuality({ quality }: { quality: Quality }) {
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
