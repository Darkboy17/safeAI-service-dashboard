import { Layers3 } from 'lucide-react'
import type { Dashboard } from '../dashboard'
import { compact, number, rate } from '../format'

export function ServiceBreakdown({ data, onSelect }: { data: Dashboard; onSelect: (service: string) => void }) {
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
